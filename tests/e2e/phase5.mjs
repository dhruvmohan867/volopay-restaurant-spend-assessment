import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

// Run after building dist/ and preview.html. Set CHROME_PATH to the Chrome or Chromium executable if needed.
const chromePath = process.env.CHROME_PATH || (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'google-chrome');
const profile = await mkdtemp(join(tmpdir(), 'rsra-browser-'));
const dist = new URL('../../dist/', import.meta.url);
const files = new Map([['/', ['index.html', 'text/html']]]);
for (const asset of await readdir(new URL('assets/', dist))) {
  files.set('/assets/' + asset, ['assets/' + asset, asset.endsWith('.css') ? 'text/css' : 'text/javascript']);
}
const server = createServer(async (request, response) => {
  const file = files.get(request.url);
  if (!file) { response.writeHead(request.url === '/favicon.ico' ? 204 : 404).end(); return; }
  const [path, type] = file;
  response.writeHead(200, { 'Content-Type': type }).end(await readFile(new URL(path, dist)));
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const httpUrl = 'http://127.0.0.1:' + server.address().port + '/';
const standaloneUrl = new URL('../../preview.html', import.meta.url).href;
const browser = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--disable-background-networking', '--remote-debugging-port=0',
  '--no-first-run', '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore', windowsHide: true });
let spawnError;
browser.on('error', error => { spawnError = error; });

let socket;
try {
  let port;
  for (let attempt = 0; !port && attempt < 100; attempt++) {
    if (spawnError) throw spawnError;
    port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')).split(/\r?\n/)[0];
    if (!port) await delay(100);
  }
  assert.ok(port, 'Chrome should expose a DevTools port');
  const [target] = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await once(socket, 'open');
  const pending = new Map();
  const requests = [];
  const errors = [];
  let serial = 0;
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) pending.get(message.id)?.(message);
    if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
    if (message.method === 'Runtime.exceptionThrown' ||
        message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params);
  });
  const cdp = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++serial;
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error(method + ' timed out')); }, 10000);
    pending.set(id, message => {
      pending.delete(id);
      clearTimeout(timeout);
      if (message.error) reject(new Error(method + ': ' + message.error.message));
      else resolve(message.result);
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const js = async expression => {
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression, returnByValue: true });
    assert.ok(!exceptionDetails, expression + ': ' + JSON.stringify(exceptionDetails));
    return result.value;
  };
  const button = async label => {
    assert.equal(await js(`(() => {
      const button = [...document.querySelectorAll('button')].find(el => el.textContent === ${JSON.stringify(label)} && el.getClientRects().length);
      if (!button) return false;
      button.click();
      return true;
    })()`), true, 'Visible control: ' + label);
  };
  const radio = async (name, i) => assert.equal(await js(`(() => {
    const radio = document.querySelectorAll('input[name="${name}"]')[${i}];
    if (!radio) return false;
    radio.click();
    return true;
  })()`), true, name + ' answer ' + i);
  const typeKey = async (key, virtualKey) => {
    const params = { key, windowsVirtualKeyCode: virtualKey };
    await cdp('Input.dispatchKeyEvent', { ...params, type: 'keyDown', ...(key === 'Enter' && { text: '\r' }) });
    await cdp('Input.dispatchKeyEvent', { ...params, type: 'keyUp' });
  };
  const focusedText = expected => eventually('document.activeElement.textContent', expected);
  async function eventually(expression, expected) {
    for (let attempt = 0; attempt < 30; attempt++) {
      if (await js(expression) === expected) return;
      await delay(20);
    }
    assert.equal(await js(expression), expected);
  }
  const viewport = width => cdp('Emulation.setDeviceMetricsOverride', { width, height: 850, deviceScaleFactor: 1, mobile: width < 600 });
  const load = async (url, width) => {
    await viewport(width);
    await cdp('Page.navigate', { url });
    for (let i = 0; i < 100; i++) {
      if (await js('document.querySelector("h1")?.textContent') === 'Restaurant Spend Readiness Assessment') return;
      await delay(40);
    }
    assert.fail('Intro did not load: ' + url);
  };
  const fits = async () => assert.equal(await js('document.documentElement.scrollWidth <= innerWidth'), true);
  const answer = async (choices, ownership = 0) => {
    await button('Start assessment');
    await radio('stage', 1);
    await radio('ownership', ownership);
    await button('Continue');
    for (let i = 0; i < choices.length; i++) {
      assert.equal(await js('document.querySelector("progress").value'), i + 1);
      if (choices[i] !== null) await radio('Q' + (i + 1), choices[i]);
      await fits();
      await button(choices[i] === null ? 'Skip question' : i === 9 ? 'Finish' : 'Next');
    }
  };
  await cdp('Network.enable');
  await cdp('Runtime.enable');
  await cdp('Page.enable');

  await load(httpUrl, 1280);
  await typeKey('Tab', 9);
  assert.equal(await js('document.activeElement.textContent'), 'Start assessment');
  assert.equal(await js('getComputedStyle(document.activeElement).outlineWidth'), '3px');
  await typeKey('Enter', 13);
  await focusedText('Choose what to assess');
  await typeKey('Tab', 9);
  assert.equal(await js('document.activeElement.type'), 'radio');
  assert.equal(await js('getComputedStyle(document.activeElement.closest("label")).outlineWidth'), '2px');
  await button('Continue');
  assert.match(await js('document.querySelector("[role=alert]").textContent'), /spending control/);
  assert.equal(await js('localStorage.length + sessionStorage.length'), 0);

  await load(standaloneUrl, 320);
  await delay(150);
  requests.length = 0;
  const fixture = [2, 2, 0, 2, 2, 2, 2, 0, 2, 2];
  await answer(fixture);
  assert.match(await js('document.querySelector(".scorebox").innerText'), /16 \/ 20 points \(80%\)/);
  assert.equal(await js('document.querySelectorAll(".group").length'), 5);
  assert.deepEqual(await js('[...document.querySelectorAll(".action h3")].map(x => x.textContent)'), ['Approvals', 'Supplier payments']);
  assert.equal(await js('document.querySelectorAll(".card a").length'), 2);
  assert.equal(await js('[...document.querySelectorAll(".card a")].every(a => a.protocol === "https:" && !a.textContent.startsWith("http") && a.referrerPolicy === "no-referrer")'), true);
  await button('Review one outlet spending workflow with Volopay');
  await focusedText('Simulated Volopay handoff');
  assert.equal(await js('document.querySelectorAll("#handoff-panel input, #handoff-panel form").length'), 0);
  await js('document.querySelector("#handoff-workflow").focus()');
  await typeKey('ArrowDown', 40);
  assert.match(await js('document.querySelector("#handoff-panel [aria-live]").innerText'), /Q8/);
  assert.doesNotMatch(await js('document.querySelector("#handoff-panel [aria-live]").innerText'), /Q3/);
  await fits();
  await button('Done');
  assert.match(await js('document.activeElement.textContent'), /Review one outlet/);

  await button('Edit answers');
  assert.equal(await js('document.querySelector("input[name=Q1]:checked") === document.querySelectorAll("input[name=Q1]")[2]'), true);
  assert.match(await js('document.querySelector("form > .note").textContent'), /comparable company-operated outlet/);
  for (let i = 1; i <= 10; i++) {
    if (i === 5) await radio('Q5', 3);
    await button(i === 10 ? 'Finish' : 'Next');
  }
  assert.match(await js('document.querySelector(".scorebox").innerText'), /14–16 \/ 20 points \(70–80%\)/);
  assert.match(await js('document.querySelector("[aria-labelledby=r-verify]").innerText'), /Q5/);
  await button('View scoring rubric');
  assert.equal(await js('document.querySelectorAll("dt").length'), 30);
  assert.equal(await js('[...document.querySelectorAll(".sources a")].every(a => a.textContent && !a.textContent.startsWith("http"))'), true);
  await button('Back');
  await button('Review one outlet spending workflow with Volopay');

  // Headless Chrome has no system printer dialog. Verify the button calls the native API,
  // then use Chrome's print engine to render and check actual PDF output.
  await js('window.printCalls = 0; window.print = () => { window.printCalls++; };');
  await button('Print checklist');
  assert.equal(await js('window.printCalls'), 1);
  await cdp('Emulation.setEmulatedMedia', { media: 'print' });
  assert.equal(await js('[...document.querySelectorAll("button, #handoff-panel")].every(el => !el.getClientRects().length)'), true);
  assert.match(await js('document.querySelector(".print-title").innerText'), /Finance checklist/);
  assert.equal(await js('[".scorebox", ".action", ".card", "#r-groups", "#r-verify"].every(s => document.querySelector(s).getClientRects().length)'), true);
  const pdf = Buffer.from((await cdp('Page.printToPDF', { preferCSSPageSize: true })).data, 'base64');
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.ok(pdf.length > 5000);
  if (process.env.RSRA_PRINT_PDF) await writeFile(process.env.RSRA_PRINT_PDF, pdf);
  await cdp('Emulation.setEmulatedMedia', { media: 'screen' });
  assert.deepEqual(requests, []);
  console.log('PASS 320px file preview: ten questions, edit and recalculate, descriptive links, handoff and browser print (' + pdf.length + ' PDF bytes)');
  await load(standaloneUrl, 768);
  assert.match(await js('document.querySelector("main").innerText'), /cleared when you reload/);
  await fits();

  await load(httpUrl, 1280);
  await delay(150);
  requests.length = 0;
  await answer(Array(10).fill(2));
  assert.match(await js('document.querySelector(".scorebox").innerText'), /20 \/ 20 points \(100%\)/);
  assert.equal(await js('Boolean(document.querySelector("#r-fit, #r-handoff"))'), false);
  await fits();
  assert.deepEqual(await js('[localStorage.length, sessionStorage.length, document.cookie]'), [0, 0, '']);
  assert.deepEqual(requests, []);
  console.log('PASS 1280px static build: strong score, no pitch, no requests or browser storage writes');

  await load(httpUrl, 390);
  await answer(fixture, 3);
  assert.match(await js('document.querySelector(".scorebox").innerText'), /Overall score withheld/);
  assert.equal(await js('Boolean(document.querySelector("#r-actions, #r-fit, #r-handoff"))'), false);
  assert.equal(await js('document.querySelectorAll(".finding").length'), 10);
  await cdp('Emulation.setEmulatedMedia', { media: 'print' });
  assert.match(await js('document.querySelector(".scorebox").innerText'), /Overall score withheld/);
  await cdp('Emulation.setEmulatedMedia', { media: 'screen' });
  await load(httpUrl, 768);
  await answer([null, 2, 0, 3, 2, 2, null, 2, 2, 2]);
  assert.match(await js('document.querySelector(".scorebox").innerText'), /More than two answers are unknown/);
  assert.equal(await js('document.querySelectorAll(".action").length'), 1);
  assert.equal(await js('Boolean(document.querySelector("#r-handoff"))'), true);
  assert.deepEqual(errors, []);
  console.log('PASS 390px and 768px static build: ownership gate, printed suppression, gap-based handoff with withheld score, no console errors');
} finally {
  socket?.close();
  server.close();
  if (browser.pid) {
    browser.kill();
    if (browser.exitCode === null && browser.signalCode === null) await once(browser, 'exit');
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
}
