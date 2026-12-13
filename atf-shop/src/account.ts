import { compare, suppress, toError } from '@atf-ts/core';
import { matches, shopApi } from '@atf-ts/shop-contracts';
import { controls as by } from './controls.js';
import { route } from './evidence.js';
import type { ShopEvidence } from './evidence.js';
import type { Credentials, ShopSettings } from './settings.js';

export async function registerAccount(evidence: ShopEvidence, base: string, settings: ShopSettings, account: Credentials): Promise<void> {
  const { ui } = evidence;
  await ui.open(new URL('/auth/register', base).href);
  await evidence.ready('REGISTER_FIRST');
  await evidence.fill('REGISTER_FIRST', account.firstName);
  await evidence.fill('REGISTER_LAST', account.lastName);
  await evidence.fill('REGISTER_DOB', '1990-01-15');
  const billing = settings.billing;
  await ui.select('Select registration country', by.REGISTER_COUNTRY, billing.country);
  await evidence.fill('REGISTER_POSTAL', billing.postalCode);
  await evidence.fill('REGISTER_HOUSE', billing.houseNumber);
  await evidence.addressSettles(['REGISTER_STREET','REGISTER_CITY','REGISTER_STATE']);
  await evidence.fill('REGISTER_STREET', billing.street);
  await evidence.fill('REGISTER_CITY', billing.city);
  await evidence.fill('REGISTER_STATE', billing.state);
  await evidence.fill('REGISTER_PHONE', '2025550108');
  await evidence.fill('REGISTER_EMAIL', account.email);
  await evidence.fill('REGISTER_PASSWORD', account.password);
  const marker = await ui.trafficMarker();
  await evidence.click('REGISTER_SUBMIT', 'Submit registration once');
  const registration = await evidence.network(marker, row => route(row, 'POST', '/users/register'), 'new account registration', true);
  const validation = shopApi.registration(registration);
  const fields = ['LOGIN_EMAIL','LOGIN_PASSWORD','LOGIN_SUBMIT'] as const;
  try {
    if (registration.status < 200 || registration.status > 299)
      throw new Error('Original registration request returned HTTP ' + registration.status + '.');
    const signInPath = '/auth/login';
    const path = await ui.await('Registration returns to sign in', 'page URL',
      async () => new URL(await ui.currentUrl()).pathname, current => current.startsWith(signInPath));
    await evidence.checkpoint('Registration returns to sign in', [
      matches('Registration returns to sign in', 'path starts with ' + signInPath, path, path.startsWith(signInPath))
    ]);
    for (const field of fields) await evidence.ready(field);
  } catch (problem) {
    const primary = toError(problem);
    try { await evidence.checkpoint('Registration did not reach sign in', await evidence.controls(fields, fields), [validation]); }
    catch (secondary) { suppress(primary, secondary); }
    throw primary;
  }
  await evidence.checkpoint('A new synthetic account is registered', await evidence.controls(fields, fields), [validation]);
}

export async function signIn(evidence: ShopEvidence, base: string, account: Credentials): Promise<void> {
  const { ui } = evidence;
  await ui.open(new URL('/auth/login', base).href);
  await evidence.ready('LOGIN_EMAIL');
  const fields = ['LOGIN_EMAIL','LOGIN_PASSWORD','LOGIN_SUBMIT'] as const;
  await evidence.checkpoint('Customer sign-in controls are ready', await evidence.controls(fields, fields));
  await evidence.fill('LOGIN_EMAIL', account.email);
  await evidence.fill('LOGIN_PASSWORD', account.password);
  const marker = await ui.trafficMarker();
  await evidence.click('LOGIN_SUBMIT', 'Submit credentials once');
  const login = await evidence.network(marker, row => route(row, 'POST', '/users/login'), 'account login', true);
  const validation = shopApi.login(login);
  let observed = '';
  try {
    if (login.status !== 200) throw new Error('Original login request returned HTTP ' + login.status + '.');
    const heading = await ui.await('Account page is displayed', by.ACCOUNT, () => ui.observe(by.ACCOUNT), state => {
      observed = state.visible ? state.text : '';
      return observed === 'My account';
    });
    await evidence.checkpoint('Customer session is confirmed', [compare('Account heading', 'My account', heading.text)], [validation]);
  } catch (problem) {
    const primary = toError(problem);
    try { await evidence.checkpoint('Customer session did not become ready', [compare('Account heading', 'My account', observed)], [validation]); }
    catch (secondary) { suppress(primary, secondary); }
    throw primary;
  }
}
