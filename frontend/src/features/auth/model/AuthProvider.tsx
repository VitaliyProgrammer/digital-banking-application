import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { clearTokens, getRefreshToken, onSessionEnd, saveTokens } from '@/shared/api/tokenStore';
import { forgetShownAmounts } from '@/shared/ui/AnimatedMoney/shownAmounts';
import { authApi, type Credentials } from '../api/authApi';
import { AuthContext, type AuthState } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>(() =>
    getRefreshToken() ? { status: 'restoring' } : { status: 'anonymous' },
  );

  /** Nothing of the previous client may stay on the screen or in the cache for the next one. */
  const becomeAnonymous = useCallback(() => {
    setState({ status: 'anonymous' });
    queryClient.clear();
    forgetShownAmounts();
  }, [queryClient]);

  useEffect(() => onSessionEnd(becomeAnonymous), [becomeAnonymous]);

  useEffect(() => {
    if (state.status !== 'restoring') {
      return;
    }
    authApi
      .currentUser()
      .then((user) => setState({ status: 'authenticated', user }))
      .catch(() => {
        clearTokens();
        becomeAnonymous();
      });
  }, [state.status, becomeAnonymous]);

  const login = useCallback(async (credentials: Credentials) => {
    saveTokens(await authApi.login(credentials));
    const user = await authApi.currentUser();
    setState({ status: 'authenticated', user });
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    clearTokens();
    becomeAnonymous();
    if (refreshToken) {
      // The client is logged out on this device at once; the bank revokes the token in the background.
      await authApi.logout(refreshToken).catch(() => undefined);
    }
  }, [becomeAnonymous]);

  const refreshUser = useCallback(async () => {
    if (!getRefreshToken()) {
      return;
    }
    try {
      const user = await authApi.currentUser();
      setState((current) =>
        current.status === 'authenticated' ? { status: 'authenticated', user } : current,
      );
    } catch {
      // The profile already on the screen stays; an ended session is handled by onSessionEnd.
    }
  }, []);

  const value = useMemo(() => ({ state, login, logout, refreshUser }), [state, login, logout, refreshUser]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
