// What a client of the bank does, as plain functions over the HTTP API. Every scenario builds on these.
import http from 'k6/http';
import { check, fail, sleep } from 'k6';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

/** Mailpit catches every email of the local bank: the confirmation link is read from there. */
const MAILPIT_URL = __ENV.MAILPIT_URL || 'http://localhost:8025';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const PASSWORD = 'load-test-password-1';

/** RFC 4122 version 4: unique enough for test e-mails and Idempotency-Key headers. */
export function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** An address of its own for every client, as from a proxy: the bank limits registrations from one IP address. */
function clientAddress() {
  const part = () => Math.floor(Math.random() * 256);
  return `198.18.${part()}.${part()}`;
}

/** Registers a new client, confirms the email, logs in, opens a UAH account and tops it up. Returns what later requests need. */
export function newFundedClient(amount) {
  const email = `load-${uuid()}@bank.test`;

  const registered = http.post(`${BASE_URL}/authentication/register`, JSON.stringify({
    email, password: PASSWORD, firstName: 'Load', lastName: 'Test',
  }), { headers: { ...JSON_HEADERS, 'X-Forwarded-For': clientAddress() }, tags: { name: 'register' } });
  must(registered, 201, 'register');
  confirmEmail(email);

  const login = http.post(`${BASE_URL}/authentication/login`, JSON.stringify({ email, password: PASSWORD }),
    { headers: JSON_HEADERS, tags: { name: 'login' } });
  must(login, 200, 'login');
  const token = login.json('accessToken');

  const opened = http.post(`${BASE_URL}/accounts`, JSON.stringify({ currency: 'UAH' }),
    { headers: auth(token), tags: { name: 'open account' } });
  must(opened, 201, 'open account');

  const client = { token, accountId: opened.json('id'), iban: opened.json('number') };
  if (amount) {
    must(topUp(client, amount), 201, 'top up');
  }
  return client;
}

/** A client may send money only after opening the link from the email, which leaves a moment after registration. */
function confirmEmail(email) {
  const search = `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`;
  for (let attempt = 0; attempt < 40; attempt++) {
    const found = http.get(search, { tags: { name: 'mailpit' } }).json('messages.0.ID');
    if (found) {
      const text = http.get(`${MAILPIT_URL}/api/v1/message/${found}`, { tags: { name: 'mailpit' } }).json('Text');
      const token = /[?&]token=([A-Za-z0-9_-]+)/.exec(text)[1];
      must(http.post(`${BASE_URL}/authentication/email-confirmation/confirm`, JSON.stringify({ token }),
        { headers: JSON_HEADERS, tags: { name: 'confirm email' } }), 204, 'confirm email');
      return;
    }
    sleep(0.25);
  }
  fail(`no confirmation email for ${email} in Mailpit`);
}

export function topUp(client, amount) {
  return http.post(`${BASE_URL}/payments/top-up`, JSON.stringify({ accountId: client.accountId, amount }),
    { headers: { ...auth(client.token), 'Idempotency-Key': uuid() }, tags: { name: 'top up' } });
}

/** The key is a parameter: a scenario may send the same key twice to test idempotency. */
export function transfer(from, toIban, amount, idempotencyKey = uuid()) {
  return http.post(`${BASE_URL}/payments/transfers`, JSON.stringify({
    fromAccountId: from.accountId, toAccountNumber: toIban, amount, description: 'k6',
  }), { headers: { ...auth(from.token), 'Idempotency-Key': idempotencyKey }, tags: { name: 'transfer' } });
}

export function accounts(client) {
  return http.get(`${BASE_URL}/accounts`, { headers: auth(client.token), tags: { name: 'accounts' } });
}

export function account(client) {
  return http.get(`${BASE_URL}/accounts/${client.accountId}`, { headers: auth(client.token), tags: { name: 'account' } });
}

export function statement(client) {
  return http.get(`${BASE_URL}/accounts/${client.accountId}/transactions?size=20`,
    { headers: auth(client.token), tags: { name: 'statement' } });
}

export function exchangeRates() {
  return http.get(`${BASE_URL}/exchange-rates`, { tags: { name: 'exchange rates' } });
}

function auth(token) {
  return { ...JSON_HEADERS, Authorization: `Bearer ${token}` };
}

/** In setup a failure means the test cannot even start: stop with a clear message instead of measuring nonsense. */
function must(response, status, step) {
  if (!check(response, { [`${step}: ${status}`]: (r) => r.status === status })) {
    fail(`${step} answered ${response.status}: ${response.body}`);
  }
}
