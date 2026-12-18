import { compare } from '@atf-ts/core';
import { matches, orderExpectation, shopApi } from '@atf-ts/shop-contracts';
import type { OrderExpectation } from '@atf-ts/shop-contracts';
import type { UiActions } from '@atf-ts/ui';
import { controls as by } from './controls.js';
import { route, ShopEvidence } from './evidence.js';
import type { ShopSettings } from './settings.js';

export interface PreparedProduct { id: string; expected: OrderExpectation; fence: number }

export async function observeProductName(ui: Pick<UiActions, 'observe'>): Promise<string> {
  const heading = await ui.observe(by.PRODUCT_NAME);
  if (!heading.visible) return '';
  if (!heading.text.endsWith('ECO')) return heading.text;
  const badge = await ui.observe(by.PRODUCT_NAME + " > [data-test='eco-badge']");
  return badge.visible && badge.text === 'ECO' ? heading.text.replace(/\s+ECO$/, '') : heading.text;
}

export async function inspectFirstProduct(ui: UiActions, base: string): Promise<void> {
  const evidence = new ShopEvidence(ui, false, false);
  await ui.open(base);
  const card = await evidence.ready('CARDS');
  const catalogName = await ui.readText('Observe first catalog product', by.CARD_NAMES);
  await ui.click('Open the selected product', by.CARDS);
  const detail = await ui.await('Product detail appears', by.PRODUCT_NAME, () => observeProductName(ui), value => !!value);
  const purchase = await ui.observe(by.ADD_TO_CART);
  const expectedRoute = new URL(card.href, base).pathname;
  const routeNow = new URL(await ui.currentUrl()).pathname;
  await ui.validate('Product detail preserves catalog identity', [
    matches('Catalog product identity', 'non-empty', catalogName, !!catalogName.trim()),
    compare('Product name on detail page', catalogName, detail),
    matches('Selected product route', expectedRoute, routeNow, routeNow.startsWith('/product/') && routeNow === expectedRoute),
    matches('Product detail offers its purchase action', 'Add to cart', purchase.text, purchase.visible && purchase.text === 'Add to cart')
  ]);
}

export async function prepareProduct(evidence: ShopEvidence, base: string, settings: ShopSettings, api: boolean): Promise<PreparedProduct> {
  const { ui } = evidence;
  await ui.open(base);
  await evidence.ready('CARDS');
  const home = await evidence.controls(['NAVIGATION','BRAND','BANNER']);
  home.push(compare('Navigation display', 'flex', (await ui.observe(by.NAVIGATION)).display));
  home.push(compare('Banner visibility', 'visible', (await ui.observe(by.BANNER)).visibility));
  await evidence.checkpoint('Catalog home structure', home);
  await evidence.ready('CATEGORIES');
  await evidence.ready('BRANDS');
  const filters = await evidence.controls(['SORT','PRICE_RANGE','SEARCH','SEARCH_RESET','SEARCH_SUBMIT','CATEGORIES','BRANDS','ECO']);
  const ranges = (await ui.observe(by.PRICE_RANGE)).count;
  filters.push(matches('Price range controls', 'at least two', ranges, ranges >= 2),
    compare('Sort display', 'block', (await ui.observe(by.SORT)).display),
    compare('Search visibility', 'visible', (await ui.observe(by.SEARCH)).visibility));
  await evidence.checkpoint('Catalog filters', filters);
  const grid = await evidence.controls(['CARDS','CARD_NAMES','CARD_IMAGES','PAGINATION','FOOTER']);
  const count = (await ui.observe(by.CARDS)).count;
  grid.push(compare('Product card names', count, (await ui.observe(by.CARD_NAMES)).count),
    compare('Product card images', count, (await ui.observe(by.CARD_IMAGES)).count),
    compare('Product card display', 'flex', (await ui.observe(by.CARDS)).display),
    compare('Footer display', 'block', (await ui.observe(by.FOOTER)).display));
  await evidence.checkpoint('Catalog product grid', grid);
  const searchFence = await ui.trafficMarker();
  await evidence.fill('SEARCH', settings.product);
  await evidence.click('SEARCH_SUBMIT', 'Submit product search');
  const search = await evidence.network(searchFence, row => ['GET','QUERY'].includes(row.method) &&
    new URL(row.url).pathname === '/products/search', 'catalog search');
  const literal = "concat('" + settings.product.replaceAll("'", "',\"'\",'") + "','')";
  const selector = "xpath=//a[starts-with(@data-test,'product-')][.//*[@data-test='product-name' and normalize-space(.)=" + literal + ']]';
  const selected = await ui.await('Configured product appears', selector, () => ui.observe(selector), state => state.visible);
  const path = new URL(selected.href, base).pathname;
  const id = path.split('/').at(-1) ?? '';
  const detailFence = await ui.trafficMarker();
  await ui.click('Open configured product', selector);
  const name = await ui.await('Product identity settles', by.PRODUCT_NAME, () => observeProductName(ui), value => value === settings.product);
  const rows = await evidence.controls(['PRODUCT_NAME','PRICE','DESCRIPTION','QUANTITY','ADD_TO_CART'], ['QUANTITY','ADD_TO_CART']);
  const actualPath = new URL(await ui.currentUrl()).pathname;
  const routeMatches = path.startsWith('/product/') && !!id && path === actualPath;
  rows.push(compare('Configured product name', settings.product, name),
    matches('Selected product route', path, actualPath, routeMatches));
  const detail = api && routeMatches ? await evidence.network(detailFence, row => route(row, 'GET', '/products/' + id), 'selected product detail') : undefined;
  await evidence.checkpoint('Configured product is ready to buy', rows, detail ? [shopApi.search(search, settings.product, id), shopApi.product(detail, settings.product, id)] : []);
  const expected = orderExpectation((await ui.observe(by.PRICE)).text, settings.quantity);
  await evidence.fill('QUANTITY', String(settings.quantity));
  const fence = await ui.trafficMarker();
  await evidence.click('ADD_TO_CART', 'Add configured product to cart');
  return { id, expected, fence };
}
