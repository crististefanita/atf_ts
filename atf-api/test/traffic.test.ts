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
  const own = journal.request('POST','https://shop.example/cart?token=private','{"password":"private","quantity":2}');
  assert.ok(first && own);
  journal.finish(first,200,'application/json','{"name":"old"}');
  journal.finish(own,200,'application/json','{"token":"private","name":"Pliers"}');
  const observations = journal.since(fence);
  assert.equal(observations.length,1);
  assert.match(observations[0]!.requestJson, /redacted/);
  assert.match(observations[0]!.responseJson, /Pliers/);
  assert.doesNotMatch(JSON.stringify(observations), /private/);
});

test('applies the same deadline to response body reading and rejects invalid timeouts', async () => {
  const server = createServer((request,response) => {
    response.writeHead(200, {'content-type':'application/json'});
    if (request.url === '/slow') {
      response.flushHeaders();
      response.write('{"pending":');
    } else response.end('{"value":2,"token":"synthetic-private"}');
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
    await assert.rejects(exchange(base,-1), /positive integer/);
  } finally { server.closeAllConnections(); server.close(); }
});
