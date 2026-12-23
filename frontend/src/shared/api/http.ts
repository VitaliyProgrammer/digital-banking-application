import { currentLanguage } from '@/shared/i18n/i18n';
import { ApiError } from './ApiError';
import { endSession, getAccessToken, getRefreshToken, saveTokens, type Tokens } from './tokenStore';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  /** false for the calls made before logging in: login, registration, password reset. */
  authenticated?: boolean;
  /** Extra headers of one call, e.g. the Idempotency-Key of a payment. */
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

let refreshInFlight: Promise<boolean> | null = null;

export interface DownloadedFile {
  content: Blob;
  fileName: string;
}

/** Calls the bank's API and reads the JSON answer. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await call(path, options);
  const text = await response.text();
  // "Accepted" and "no content" have no body.
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Downloads a file, under the name the bank gave it. */
export async function requestFile(path: string): Promise<DownloadedFile> {
  const response = await call(path, {});
  const fileName = /filename="([^"]+)"/.exec(response.headers.get('Content-Disposition') ?? '')?.[1];
  return { content: await response.blob(), fileName: fileName ?? 'document.pdf' };
}

/**
 * An expired access token is refreshed once and the call is repeated,
 * so the 15-minute token lifetime never interrupts the client.
 */
async function call(path: string, options: RequestOptions): Promise<Response> {
  const { authenticated = true } = options;

  if (authenticated && !getAccessToken() && getRefreshToken()) {
    await refreshSession();
  }

  let response = await send(path, options);

  if (response.status === 401 && authenticated && getRefreshToken()) {
    if (await refreshSession()) {
      response = await send(path, options);
    }
  }

  if (response.status === 401 && authenticated) {
    endSession();
  }

  if (!response.ok) {
    throw await ApiError.fromResponse(response);
  }

  return response;
}

async function send(
  path: string,
  { method = 'GET', body, authenticated = true, headers: extraHeaders, signal }: RequestOptions,
) {
  const headers = new Headers({
    ...extraHeaders,
    Accept: 'application/json',
    'Accept-Language': currentLanguage(),
  });
  const accessToken = getAccessToken();

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (authenticated && accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  try {
    return await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw ApiError.network();
  }
}

/**
 * Several calls can fail with 401 at the same moment. They all wait for one refresh: the bank rotates
 * refresh tokens, so a second refresh with the same token would look like theft and end every session.
 */
function refreshSession(): Promise<boolean> {
  refreshInFlight ??= refreshTokens().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

async function refreshTokens(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return false;
  }

  const response = await send('/authentication/refresh', {
    method: 'POST',
    body: { refreshToken },
    authenticated: false,
  });

  if (!response.ok) {
    return false;
  }

  saveTokens((await response.json()) as Tokens);
  return true;
}
