import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { exchange, TrafficJournal } from '../src/index.js';

test('observes network exchanges from the configured origin and redacts private fields', () => {
  const journal = new TrafficJournal();
  journal.capture('https://shop.example');
  const first = journal.request('GET','https://shop.example/products');
  const fence = journal.marker();
  assert.equal(journal.request('GET','https://other.example/products'), undefined);
  const own = journal.request('POST','https://shop.example/cart?token=private','{"password":"private","quantity":2.0}');
  assert.ok(first && own);
  journal.finish(first,200,'application/json','{"name":"old"}');
  journal.finish(own,200,'application/json','{"token":"private","name":"Pliers","quantity":2e0}');
  const observations = journal.since(fence);
  assert.equal(observations.length,1);
  assert.match(observations[0]!.requestJson, /redacted/);
  assert.match(observations[0]!.responseJson, /Pliers/);
  assert.match(observations[0]!.requestJson, /"quantity":2\.0/);
  assert.match(observations[0]!.responseJson, /"quantity":2e0/);
  assert.doesNotMatch(JSON.stringify(observations), /private/);
});

test('applies the same deadline to response body reading and rejects invalid timeouts', async () => {
  const paths: string[] = [];
  const server = createServer((request,response) => {
    paths.push(request.url ?? '');
    response.writeHead(200, {'content-type':'application/json'});
    if (request.url === '/slow') {
      response.flushHeaders();
      response.write('{"pending":');
    } else if (request.url === '/max') response.end(JSON.stringify('a'.repeat(65_534)));
    else if (request.url === '/oversize') response.end(JSON.stringify('a'.repeat(65_535)));
    else response.end('{"value":2,"token":"synthetic-private"}');
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  try {
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const base = 'http://127.0.0.1:' + address.port;
    const ok = await exchange(base,10_000);
    assert.deepEqual(JSON.parse(ok.responseJson),{value:2,token:'[redacted]'});
    let receivedHeaders = false;
    const observeHeaders: typeof fetch = async (input, init) => {
      const response = await fetch(input, init);
      receivedHeaders = true;
      return response;
    };
    await assert.rejects(exchange(base + '/slow',3_000,{},observeHeaders), /abort|timeout/i);
    assert.ok(receivedHeaders, 'The same deadline must abort during response body reading.');
    const maximum = await exchange(base + '/max',10_000);
    assert.equal(Buffer.byteLength(maximum.responseJson),65_536);
    await assert.rejects(exchange(base + '/oversize',10_000), /64 KiB observation budget/);
    for (const timeout of [-1, 0, 1.5, 2_147_483_648])
      await assert.rejects(exchange(base,timeout), /positive integer in milliseconds/);
    await assert.rejects(exchange('http:127.0.0.1:' + address.port,10_000), /API URL requires an absolute HTTP/);
    const reason = new Error('Already cancelled');
    await assert.rejects(exchange(base,10_000,{signal: AbortSignal.abort(reason)}), error => error === reason);
    assert.deepEqual(paths,['/','/slow','/max','/oversize'], 'Each admitted request executes once.');
  } finally { server.closeAllConnections(); server.close(); }
});

test('keeps the size rejection when an owned stream delays cancellation', { timeout: 5_000 }, async () => {
  let cancellations = 0;
  const body = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(new Uint8Array(65_537)); },
    cancel() {
      cancellations++;
      return new Promise<void>(() => undefined);
    }
  });
  const fetcher: typeof fetch = () => Promise.resolve(new Response(body));
  await assert.rejects(exchange('https://example.test',1_000,{},fetcher), /64 KiB observation budget/);
  assert.equal(cancellations,1);
  assert.equal(body.locked,false);
});
