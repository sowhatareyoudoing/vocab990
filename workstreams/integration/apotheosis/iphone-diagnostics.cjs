'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const [engine, kit, privateZip, mode='both', fault] = process.argv.slice(2);
const prefix = '/adr029-private-qa/';
const root = path.join(kit, 'adr029-private-qa');
const files = JSON.parse(fs.readFileSync(path.join(root, 'SHA256.json')));
function asset(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const leaf = url.pathname.slice(prefix.length) || 'index.html';
  const name = leaf === 'supply' ? 'supply.html' : leaf;
  if (!url.pathname.startsWith(prefix) || !Object.hasOwn(files, name)) return res.writeHead(404).end();
  const type = {'.html':'text/html; charset=utf-8', '.js':'application/javascript', '.png':'image/png', '.svg':'image/svg+xml'}[path.extname(name)] || 'application/json';
  res.writeHead(200, {'Content-Type':type}).end(fs.readFileSync(path.join(root,name)));
}
(async () => {
  const server = http.createServer(asset);
  await new Promise(ok => server.listen(0,'127.0.0.1',ok));
  let browser;
  try {
    browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({channel:'msedge'});
    const page = await browser.newPage();
    const url = 'http://127.0.0.1:'+server.address().port+prefix;
    await page.goto(url);
    await page.waitForFunction(() => VocabOpening.diagnostics().automatic && ready);
    await page.evaluate(() => introFinish());
    await page.waitForFunction(() => intro === -1 && !introBusy);
    await page.evaluate(() => go('settings'));
    const before = await page.evaluate(() => localStorage.getItem(VocabSafety.KEY));
    const auto = await page.evaluate(() => VocabOpening.diagnostics().automatic);
    assert.equal(auto.completed,false);
    assert.equal(auto.reason,'not-ready');assert.equal(auto.totalFrames,null);assert.equal(auto.droppedFrames,null);
    await page.getByRole('link',{name:'QA 원본 영상 준비'}).click();
    assert.equal(new URL(page.url()).pathname,prefix+'supply.html');
    await page.goto(url+'supply');
    if (privateZip) {
      await page.locator('#archive').setInputFiles(privateZip);
      await page.locator('#mode').selectOption(mode);
      await page.locator('#install').click();
      await page.waitForFunction(() => document.querySelector('#status').dataset.result === 'ok');
    }
    await page.getByRole('link',{name:'앱 열기'}).click();
    await page.waitForFunction(() => ready && !busy && VocabOpening.report()?.phase==='done');
    const automatic = await page.evaluate(() => VocabOpening.diagnostics().automatic);
    await page.evaluate(() => go('settings'));
    await page.waitForFunction(() => ['ready','unavailable'].includes(VocabOpening.report()?.phase));
    if(privateZip){await page.context().setOffline(true);if(fault==='stall')await page.evaluate(()=>{HTMLMediaElement.prototype.play=()=>Promise.resolve()})}
    await page.getByRole('button',{name:'오프닝 다시 보기'}).click();
    await page.waitForFunction(() => VocabOpening.diagnostics().manual && !introBusy);
    const manual = await page.evaluate(() => VocabOpening.diagnostics().manual);
    if(privateZip)await page.context().setOffline(false);
    assert.equal(manual.reason,fault==='stall'?'deadline':privateZip?'ended':'not-ready');
    assert.equal(manual.completed,!!privateZip&&fault!=='stall');
    if(privateZip){const asset=mode==='4k'?'4K':'FHD';assert.equal(manual.video,asset);const t=manual.preparation.find(t=>t.asset===asset);for(const k of ['readMs','verifyMs','decodeMs'])assert.ok(Number.isFinite(t[k]));assert.equal(manual.launchStage,'ready');assert.equal(manual.nativeEnded,fault!=='stall')}
    if(privateZip&&fault!=='stall'){assert.ok(manual.mediaSeconds>=4.89);assert.ok(manual.totalFrames>0);assert.ok(manual.droppedFrames>=0)}
    await page.evaluate(() => {intro=-1;go('settings')});
    const panel = page.locator('#app .iosdiag');
    await panel.locator('summary').click();
    await panel.locator('[data-iosdiag="now"]').click();
    await panel.locator('[data-iosdiag="copy"]').waitFor();
    const report = JSON.parse(await panel.locator('textarea').inputValue());
    assert.deepEqual(report.opening,{automatic,manual});
    assert.equal(report.htmlRelease,'v3.5.1-qa-diag-2');
    await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.copied=t;return Promise.resolve()}}}));
    await panel.locator('[data-iosdiag="copy"]').click();
    assert.deepEqual(JSON.parse(await page.evaluate(() => window.copied)),report);
    await page.reload();
    await page.waitForFunction(() => VocabOpening.diagnostics().manual);
    assert.deepEqual(await page.evaluate(() => VocabOpening.diagnostics().manual),manual);
    assert.equal(await page.evaluate(() => localStorage.getItem(VocabSafety.KEY)),before);
    await page.route('https://outside.invalid/**',async route=>{
      const u=new URL(route.request().url()), name=u.pathname.slice(prefix.length)||'index.html';
      if(!Object.hasOwn(files,name))return route.abort();
      await route.fulfill({path:path.join(root,name)});
    });
    await page.goto('https://outside.invalid'+prefix);
    assert.equal(await page.evaluate(() => VocabOpening.isolatedQA),false);
    assert.equal(await page.evaluate(async ()=>'opening' in await VocabDiagnostics.capture()),false);
    console.log(engine,'PASS',JSON.stringify({automatic,manual}));
  } finally {await browser?.close();server.closeAllConnections();await new Promise(ok=>server.close(ok))}
})().catch(e=>{console.error(e);process.exitCode=1});
