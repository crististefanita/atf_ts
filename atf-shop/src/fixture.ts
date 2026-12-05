import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { exchange } from '@atf-ts/api';
import { existingAccount, syntheticAccount } from './settings.js';
import type { ShopSettings } from './settings.js';

/** Provisions the independent existing-account input separately from the Shop suite. */
export async function provisionExistingAccount(settings: ShopSettings): Promise<'created' | 'verified'> {
  const present = existsSync(settings.accountFile);
  const account = present ? existingAccount(settings.accountFile) : syntheticAccount();
  const post = (route: string, body: unknown) => exchange(new URL(route, settings.api).href, 30_000, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
  });

  if (!present) {
    const { billing } = settings;
    const registration = await post('/users/register', {
      email: account.email, password: account.password, first_name: account.firstName, last_name: account.lastName,
      dob: '1990-01-15', phone: '2025550108', address: {
        street: billing.street, city: billing.city, state: billing.state, country: 'US', postal_code: billing.postalCode
      }
    });
    if (registration.status < 200 || registration.status > 299)
      throw new Error('Shop fixture registration was rejected with HTTP ' + registration.status + '.');
    await mkdir(dirname(settings.accountFile), { recursive: true });
    const properties = Object.entries(account).map(([key, value]) => key + '=' + value).join('\n') + '\n';
    await writeFile(settings.accountFile, properties, { flag: 'wx', mode: 0o600 });
  }

  const login = await post('/users/login', { email: account.email, password: account.password });
  const payload = login.data as { access_token?: string } | undefined;
  if (login.status !== 200 || !payload?.access_token)
    throw new Error('Existing-account verification failed with HTTP ' + login.status + '. Preserve the local fixture and investigate the demo.');
  return present ? 'verified' : 'created';
}
