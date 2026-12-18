import { randomUUID } from 'node:crypto';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { httpUrl, readProperties } from '@atf-ts/core';

interface Guest { email: string; firstName: string; lastName: string }
export interface Credentials extends Guest { password: string }
interface Billing { country: string; postalCode: string; houseNumber: string; street: string; city: string; state: string }
export interface ShopSettings { api: string; product: string; quantity: number; payment: string; guest: Guest; billing: Billing; accountFile: string }

export function shopSettings(root: string): ShopSettings {
  const values = readProperties(join(root, 'config', 'practice-shop.properties'));
  const keys = new Set(['api.url','product.name','quantity','payment.method','guest.email','guest.firstName','guest.lastName',
    'billing.country','billing.postalCode','billing.houseNumber','billing.street','billing.city','billing.state','account.file']);
  for (const key of Object.keys(values))
    if (!key.startsWith('shop.') || !keys.has(key.slice(5))) throw new Error('Unknown Shop property: ' + key);
  const required = (key: string) => {
    const value = values['shop.' + key];
    if (!value) throw new Error('Missing Shop property: shop.' + key);
    return value;
  };
  const api = httpUrl(process.env.ATF_SHOP_API_URL ?? required('api.url'), 'shop.api.url');
  const quantity = Number(required('quantity'));
  const payment = required('payment.method');
  if (api.protocol !== 'https:' || api.pathname !== '/' || api.search || api.hash || !Number.isInteger(quantity)
    || quantity < 1 || quantity > 99 || payment !== 'Cash on Delivery')
    throw new Error('Shop requires an HTTPS origin, quantity 1..99 and the configured demo payment method.');
  const configured = process.env.ATF_SHOP_ACCOUNT_FILE ?? required('account.file');
  const accountFile = resolve(root, configured);
  const rel = relative(root, accountFile);
  if (isAbsolute(configured) || rel === '..' || /^\.\.[\\/]/.test(rel) || !accountFile.endsWith('.local.properties'))
    throw new Error('Shop account credentials must use a project-relative .local.properties file.');
  const product = (process.env.ATF_SHOP_PRODUCT_NAME ?? required('product.name')).trim();
  if (!product) throw new Error('Shop product name must contain text.');
  return { api: api.origin, product, quantity, payment, accountFile,
    guest: { email: required('guest.email'), firstName: required('guest.firstName'), lastName: required('guest.lastName') },
    billing: { country: required('billing.country'), postalCode: required('billing.postalCode'), houseNumber: required('billing.houseNumber'),
      street: required('billing.street'), city: required('billing.city'), state: required('billing.state') } };
}

export function syntheticAccount(): Credentials {
  const id = randomUUID().replaceAll('-', '');
  return { email: 'atf-shop-' + id + '@example.test', password: 'Atf!' + id, firstName: 'ATF', lastName: 'Customer' };
}

export function existingAccount(file: string): Credentials {
  let inputs: Record<string, string>;
  try { inputs = readProperties(file); }
  catch { throw new Error('Existing-account fixture is missing. Run the explicit Shop fixture bootstrap first.'); }
  const { email, password, firstName, lastName } = inputs;
  if (!email?.includes('@') || !password || password.length < 8 || !firstName || !lastName)
    throw new Error('Shop credentials are incomplete. Values have been redacted.');
  return { email, password, firstName, lastName };
}
