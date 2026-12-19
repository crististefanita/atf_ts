import { compare, suppress, toError } from '@atf-ts/core';
import { invoice, matches, money, shopApi } from '@atf-ts/shop-contracts';
import { controls as by } from './controls.js';
import type { Control } from './controls.js';
import { route } from './evidence.js';
import type { ShopEvidence } from './evidence.js';
import type { PreparedProduct } from './catalog.js';
import type { ShopSettings } from './settings.js';

export class Checkout {
  constructor(private readonly evidence: ShopEvidence, private readonly settings: ShopSettings,
    private readonly product: PreparedProduct, private readonly authenticated: boolean, private readonly api: boolean) {}

  async complete() {
    const cart = await this.cart();
    await this.identity();
    await this.billing();
    await this.payment();
    await this.order(cart);
  }

  private async cart(): Promise<string> {
    const { evidence, settings, product } = this;
    const { ui } = evidence;
    const added = await evidence.network(product.fence, row => row.method === 'POST' && /^\/carts\/[^/]+$/.test(new URL(row.url).pathname),
      'add configured cart item', true);
    const cart = new URL(added.url).pathname.slice('/carts/'.length);
    await evidence.click('CART_LINK', 'Open application cart');
    const line = await evidence.ready('CART_PRODUCT');
    const rows = await evidence.controls(['CART_PRODUCT','CART_QUANTITY','CART_PROCEED'], ['CART_QUANTITY','CART_PROCEED']);
    rows.push(matches('Cart product', settings.product, line.text, line.text.includes(settings.product)),
      compare('Cart quantity', String(settings.quantity), (await ui.observe(by.CART_QUANTITY)).value),
      money('Cart unit price', product.expected.unit, (await ui.observe(by.CART_PRICE)).text),
      money('Cart line total', product.expected.total, (await ui.observe(by.LINE_TOTAL)).text),
      money('Cart total', product.expected.total, (await ui.observe(by.CART_TOTAL)).text));
    const state = this.api ? await evidence.network(product.fence, row => route(row, 'GET', '/carts/' + cart), 'cart state') : undefined;
    await evidence.checkpoint('Cart contains the configured product and quantity', rows, state ?
      [shopApi.cartAddition(added, product.id, settings.quantity), shopApi.cartState(state, product.id, settings.quantity)] : []);
    await evidence.click('CART_PROCEED', 'Proceed from cart');
    return cart;
  }

  private async identity() {
    const { evidence, settings } = this;
    if (this.authenticated) {
      // The address form is already mounted. Let it hydrate before step entry can start a second load.
      await evidence.ui.await('Saved billing address is populated', by.POSTAL_CODE,
        () => evidence.ui.observe(by.POSTAL_CODE), field => field.value.trim().length > 0);
      await evidence.ready('AUTHENTICATED_PROCEED');
      await evidence.checkpoint('Authenticated checkout is ready', await evidence.controls(['AUTHENTICATED_PROCEED'], ['AUTHENTICATED_PROCEED']));
      await evidence.click('AUTHENTICATED_PROCEED', 'Proceed as the authenticated customer');
      return;
    }
    await evidence.ready('GUEST_TAB');
    await evidence.click('GUEST_TAB', 'Choose guest checkout');
    const fields = [['GUEST_EMAIL', settings.guest.email], ['GUEST_FIRST', settings.guest.firstName], ['GUEST_LAST', settings.guest.lastName]] as const;
    for (const [control, value] of fields) await evidence.fill(control, value);
    const occupied = fields.map(([control]) => control);
    const rows = await evidence.controls(['GUEST_TAB', ...occupied, 'GUEST_SUBMIT'], [...occupied, 'GUEST_SUBMIT']);
    for (const [control, value] of fields) {
      const correct = (await evidence.ui.observe(by[control])).value === value;
      rows.push(matches(control.toLowerCase(), 'configured synthetic input (redacted)', correct ? 'matching input (redacted)' : 'different input (redacted)', correct));
    }
    await evidence.checkpoint('Guest identity is complete', rows);
    await evidence.click('GUEST_SUBMIT', 'Submit guest identity once');
    await evidence.ready('GUEST_PROCEED');
    await evidence.click('GUEST_PROCEED', 'Proceed as the configured guest');
  }

  private async billing() {
    const { evidence, settings } = this;
    const { ui } = evidence;
    const address = settings.billing;
    await evidence.ready('COUNTRY');
    const fence = await ui.trafficMarker();
    await ui.select('Select billing country', by.COUNTRY, address.country);
    await evidence.fill('POSTAL_CODE', address.postalCode);
    await evidence.fill('HOUSE_NUMBER', address.houseNumber);
    await evidence.network(fence, row => new URL(row.url).pathname === '/postcode-lookup' && row.status === 200, 'billing address settlement');
    await evidence.addressSettles(['STREET','CITY','STATE']);
    const fields: ReadonlyArray<readonly [Control, string]> = [
      ['POSTAL_CODE', address.postalCode], ['HOUSE_NUMBER', address.houseNumber], ['STREET', address.street], ['CITY', address.city], ['STATE', address.state]
    ];
    for (const [control, value] of fields.slice(2)) await evidence.fill(control, value);
    const all: Control[] = ['COUNTRY', ...fields.map(([name]) => name), 'BILLING_PROCEED'];
    const rows = await evidence.controls(all, all);
    rows.push(compare('Billing country', address.country, (await ui.observe(by.COUNTRY)).selectedText));
    for (const [control, value] of fields) rows.push(compare('Billing ' + control.toLowerCase(), value, (await ui.observe(by[control])).value));
    await evidence.checkpoint('Billing address is complete', rows);
    await evidence.click('BILLING_PROCEED', 'Proceed to demo payment');
  }

  private async payment() {
    const { evidence, settings } = this;
    const { ui } = evidence;
    await evidence.ready('PAYMENT_METHOD');
    await ui.select('Choose configured demo payment', by.PAYMENT_METHOD, settings.payment);
    const rows = await evidence.controls(['PAYMENT_METHOD','PAYMENT_CHECK'], ['PAYMENT_METHOD','PAYMENT_CHECK']);
    rows.push(compare('Payment method', settings.payment, (await ui.observe(by.PAYMENT_METHOD)).selectedText));
    await evidence.checkpoint('Configured payment method is selected', rows);
    const fence = await ui.trafficMarker();
    await evidence.click('PAYMENT_CHECK', 'Check configured demo payment once');
    const expected = 'Payment was successful';
    const confirmation = await ui.await('Payment acceptance is displayed', by.PAYMENT_SUCCESS, () => ui.observe(by.PAYMENT_SUCCESS),
      state => state.visible && state.text.includes(expected), expected);
    const payment = this.api ? await evidence.network(fence, row => route(row, 'POST', '/payment/check'), 'payment check', true) : undefined;
    await evidence.checkpoint('Demo payment is accepted', [matches('Payment check', expected, confirmation.text, confirmation.text.includes(expected))],
      payment ? [shopApi.payment(payment, settings.payment)] : []);
  }

  private async order(cart: string) {
    const { evidence, product } = this;
    const { ui } = evidence;
    const fence = await ui.trafficMarker();
    const isOrder = (row: Parameters<typeof route>[0]) => route(row, 'POST', '/invoices') || route(row, 'POST', '/invoices/guest');
    const expected = 'Thanks for your order! and one complete invoice number';
    await evidence.click('CONFIRM', 'Confirm the demo order once');
    const orderRows = () => ui.trafficSince(fence).then(rows => rows.filter(isOrder));
    const confirmed = (state: { visible: boolean; text: string }) => state.visible && state.text.includes('Thanks for your order!') && !!invoice(state.text);
    let observed = '';
    try {
      const result = await ui.await('Order confirmation is displayed', by.CONFIRMATION, async () => {
        const network = this.api ? await orderRows() : [];
        if (network.length > 1 || network.some(row => row.status < 200 || row.status >= 300))
          throw new Error('Expected exactly one accepted order mutation.');
        const state = await ui.observe(by.CONFIRMATION);
        observed = state.text;
        return { network, state };
      }, value => confirmed(value.state) && (!this.api || value.network.length === 1), expected);
      const current = this.api ? await orderRows() : result.network;
      const rows = [matches('Order confirmation', expected, result.state.text, confirmed(result.state)),
        ...(this.api ? [compare('Observed order mutations', 1, current.length)] : [])];
      await evidence.checkpoint('Order confirmation and invoice', rows, current.map(row => shopApi.order(row, result.state.text, product.expected, cart)));
    } catch (error) {
      const primary = toError(error);
      if (this.api) {
        try {
          const current = await orderRows();
          await evidence.checkpoint('Order attempt did not settle', [
            matches('Order confirmation', expected, observed, false), compare('Observed order mutations', 1, current.length)
          ], current.slice(0, 2).map(row => shopApi.order(row, observed, product.expected, cart)));
        } catch (secondary) { suppress(primary, secondary); }
      }
      throw primary;
    }
  }
}
