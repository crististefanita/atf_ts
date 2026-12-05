import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { compare, loadConfiguration } from '@atf-ts/core';
import { ReportRun } from '@atf-ts/reporting';
import { executeBrowserCase } from '../src/index.js';

const page = '<!doctype html><meta charset="utf-8"><title>Local UI component</title>'
  + '<div style="display:none" class="duplicate">Hidden first match</div><div class="duplicate">Visible second match</div>'
  + '<input id="field"><input id="date" type="date"><select id="select"><option>Initial</option><option>Second</option></select>'
  + '<button id="submit">Observe</button><output id="result">Waiting</output>'
  + '<script>document.querySelector("#submit").onclick=async () => { const response=await fetch("/observe",{method:"POST",'
  + 'headers:{"content-type":"application/json"},body:JSON.stringify({name:document.querySelector("#field").value})});'
  + 'const body=await response.json();document.querySelector("#result").textContent=body.name;};</script>';

test('one shared UI case captures original JSON and auditable comparisons in Extent', async () => {
  const server = createServer((request,response) => {
    if (request.url === '/observe' && request.method === 'POST') {
      request.setEncoding('utf8');
      let body = '';
      request.on('data', chunk => { body += chunk; });
      request.on('end', () => {
        response.writeHead(200, {'content-type':'application/json'});
        response.end(JSON.stringify({name:JSON.parse(body).name,token:'never-retain-this-token'}));
      });
    } else {
      response.writeHead(200, {'content-type':'text/html'});
      response.end(page);
    }
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  try {
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = 'http://127.0.0.1:' + address.port + '/';
    const config = loadConfiguration();
    const report = await ReportRun.open(config,'Shared provider component');
    try {
      const result = await executeBrowserCase(config,report,{
        testClass:'SharedProviderComponent',testPackage:'atf.component',method:'observesActualBrowserExchange',
        title:'Browser, checks and original Extent rendering',
        async run(ui) {
          await ui.captureTraffic(url);
          await ui.open(url);
          const twin = await ui.observe('.duplicate');
          assert.equal(twin.count,2);
          assert.equal(twin.visible,false);
          await ui.fill('Type the product','#field','Combination Pliers');
          await ui.fill('Set an ISO date','#date','1990-01-15');
          await ui.select('Choose a visible option','#select','Second');
          const mark = await ui.trafficMarker();
          await ui.click('Observe the application response','#submit');
          const state = await ui.await('Product is displayed','#result',() => ui.observe('#result'),row => row.text === 'Combination Pliers');
          const result = await ui.await('Original HTTP response appears','/observe',async () => (await ui.trafficSince(mark))
            .find(row => new URL(row.url).pathname === '/observe'),row => Boolean(row));
          assert.ok(result);
          await ui.validate('Product and provider evidence',[
            compare('Product identity','Combination Pliers',state.text),
            compare('ISO date','1990-01-15',(await ui.observe('#date')).value),
            compare('Selected option','Second',(await ui.observe('#select')).selectedText)
          ],[{exchange:result, comparisons:[compare('HTTP status',200,result.status),
            compare('Observed response product','Combination Pliers',JSON.parse(result.responseJson).name)]}]);
          assert.match(result.responseJson,/redacted/);
          assert.doesNotMatch(result.responseJson,/never-retain/);
        }
      });
      assert.equal(result,'PASS');
      await report.flush();
      const audited = await report.audit();
      assert.equal(audited.inspected,true);
      assert.match(JSON.stringify(audited.comparisons),/Product identity/);
      const html = await readFile(report.path,'utf8');
      assert.match(html,/Product and provider evidence/);
      assert.doesNotMatch(html,/never-retain-this-token/);
      process.stdout.write('Extent ' + config.engine + ': ' + report.path + '\n');
    } finally { await report.close(); }
  } finally {server.closeAllConnections();server.close();}
});
