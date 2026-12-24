const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const url = process.env.BEYOND_PREVIEW || 'http://127.0.0.1:4621/BeyondV2Release/';
const origin = new URL(url).origin;
const scope = new URL('./', url).href;
const legacy = {
  items: [
    { slot: 'morning', text: 'morning', level: 3, due: 30000, auto: false },
    { slot: 'proposal', text: 'proposal', level: -1, due: null, auto: false },
  ],
  settings: { accent: 'en-gb', engine: 'auto', rate: '1', net: false },
  progress: {
    level: 'A1', last: 0, pos: { 0: 4 }, bookmark: true, reader: 60001,
    read: { 60001: 6 }, tedScroll: { 60001: 7 }, finish: { 60001: true },
    custom: [{ title: 'Private migration fixture', lines: [['We are on track.', '进度正常。']] }],
  },
};

async function run(context) {
  const page = context.pages()[0] || await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({ origin, legacy }) => {
    if (location.origin === origin && !localStorage.getItem('englishLab.v5')) {
      localStorage.setItem('englishLab.v5', JSON.stringify(legacy));
    }
  }, { origin, legacy });
  const api = page.waitForResponse(response => response.url() === new URL('api/editions.json', scope).href);
  const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
  assert(response.ok());
  assert.equal(await page.title(), 'Beyond. · 个人英语学习');
  assert((await api).ok());
  assert.equal((await api).fromServiceWorker(), false);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);

  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel=manifest]');
    const response = await fetch(link.href);
    const data = await response.json();
    const icons = await Promise.all(data.icons.map(async icon => {
      const image = new Image();
      image.src = new URL(icon.src, link.href);
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }));
    return { data, icons, URL: link.href, secure: isSecureContext, type: response.headers.get('content-type') };
  });
  assert(manifest.secure);
  assert.match(manifest.type, /json|octet-stream/);
  assert.equal(new URL(manifest.data.scope, manifest.URL).href, scope);
  assert.equal(new URL(manifest.data.start_url, manifest.URL).href, scope);
  assert.equal(manifest.data.display, 'standalone');
  assert.deepEqual(manifest.icons, [[192, 192], [512, 512]]);
  const cdp = await context.newCDPSession(page);
  const installability = await cdp.send('Page.getInstallabilityErrors');
  assert.deepEqual(installability.installabilityErrors, []);

  await page.locator('#home .homeContinue [data-x=book]').click();
  assert((await page.locator('#booknext').innerText()).includes('第 5 /'));
  await page.locator('#libraryTab').click();
  assert.equal(await page.locator('#library .entry').count(), 2);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('englishLab.v5')));
  assert.deepEqual(saved.items.map(item => [item.text, item.level, item.due]),
    legacy.items.map(item => [item.text, item.level, item.due]));
  assert.deepEqual(saved.progress.read, legacy.progress.read);
  assert.deepEqual(saved.progress.finish, legacy.progress.finish);
  assert.deepEqual(saved.progress.custom.map(item => item.title), legacy.progress.custom.map(item => item.title));

  const cached = await page.evaluate(async () => {
    const names = await caches.keys();
    const keys = await Promise.all(names.filter(name => name.startsWith('beyond-shell:'))
      .map(async name => (await (await caches.open(name)).keys()).map(req => req.url)));
    return keys.flat();
  });
  assert(cached.includes(scope));
  assert(cached.every(item => item.startsWith(scope) && !item.includes('/api/')));

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('h1').first().innerText(), 'Beyond words. Beyond borders.');
  await page.locator('#libraryTab').click();
  assert.equal(await page.locator('#library .entry').count(), 2);
  assert.deepEqual(errors, []);
  console.log('HTTPS or trusted origin, app installability, scoped cache, legacy progress and offline reopening passed');
}

(async () => {
  const temp = await fs.realpath(os.tmpdir());
  const profile = await fs.mkdtemp(path.join(temp, 'beyond-pwa-test-'));
  try {
    const context = await chromium.launchPersistentContext(profile, {
      channel: 'chrome', headless: true, viewport: { width: 390, height: 844 },
      isMobile: true, hasTouch: true,
    });
    try { await run(context); } finally { await context.close(); }
  } finally {
    if (path.dirname(await fs.realpath(profile)) === temp) {
      await fs.rm(profile, { recursive: true, force: true });
    }
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
