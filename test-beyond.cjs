const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const url = process.env.BEYOND_PREVIEW || 'http://127.0.0.1:4620/';
const widths = [1440, 1280, 768, 390, 375];
const captures = process.env.BEYOND_SCREENSHOTS;

async function check(page, width, name) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert(overflow <= 0, name + ' overflows by ' + overflow + 'px at ' + width);
  if (captures) {
    await fs.mkdir(captures, { recursive: true });
    await page.screenshot({ path: path.join(captures, width + '-' + name + '.png'), fullPage: width > 840 });
  }
}

async function run(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: width > 840 ? 950 : 844 }, reducedMotion: 'reduce', acceptDownloads: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const feed = page.waitForResponse(response => response.url().endsWith('/api/editions.json'));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    assert.deepEqual(errors, [], 'Startup error');
    assert((await feed).ok(), 'Preview archive failed');
    assert.equal(await page.title(), 'Beyond. · 个人英语学习');
    assert.equal(await page.locator('.homeReview strong').innerText(), '0');
    assert.equal(await page.locator('nav').evaluate(el => getComputedStyle(el).position), width <= 840 ? 'fixed' : 'static');
    await check(page, width, 'home');

    await page.locator('.homeContinue [data-x=book]').click();
    await page.locator('.wordHero h1').waitFor();
    const initial = await page.locator('.wordHero h1').innerText();
    await page.locator('.wordHero [data-rate="1"]').click();
    assert(await page.locator('#card .playing').count() > 0);
    assert(await page.evaluate(() => !!player && player.src.includes('/audio/')));
    await page.locator('#card [data-stop]').click();
    assert.equal(await page.locator('#card .playing').count(), 0);
    await page.locator('.collocations summary').first().click();
    assert(await page.locator('.collocations[open]').count() > 0);
    await check(page, width, 'word');
    await page.locator('[data-x=confidence][data-v=unknown]').click();
    assert.equal(await page.locator('[data-x=confidence][data-v=unknown]').getAttribute('aria-pressed'), 'true');
    await page.locator('#card [data-act=save]').click();
    assert.equal(await page.locator('#card [data-act=save]').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('ArrowRight');
    assert.notEqual(await page.locator('.wordHero h1').innerText(), initial);
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('.homeReview strong').innerText(), '1');
    assert.equal(await page.locator('.homeNumbers dd').first().innerText(), '0');

    await page.locator('#shelfTab').click();
    assert.equal(await page.locator('#shelf .volume').count(), 6);
    for (const level of ['A2', 'B1', 'B2', 'A1']) await page.locator('[data-x=level][data-v=' + level + ']').click();
    await check(page, width, 'shelf');
    await page.locator('#shelf [data-v="16"]').click();
    assert.equal(await page.locator('#wordlist button').count(), 10);
    await page.locator('#jumpLex').selectOption('10');
    assert.equal(await page.locator('#wordlist button.now').getAttribute('data-v'), '10');
    await page.locator('#shelfTab').click();
    await page.locator('#shelf [data-x=daily]').click();
    await page.locator('#dailyBox [data-scene=travel]').click();
    assert(await page.locator('#scenes .scene').count() > 0);

    await page.locator('#homeTab').click();
    await page.locator('.homeReview [data-act=review]').click();
    assert.equal(await page.locator('.reviewCard h1').innerText(), initial);
    await page.locator('[data-act=reveal]').click();
    await check(page, width, 'review');
    await page.locator('[data-act=again]').click();
    await page.locator('[data-act=reveal]').click();
    await page.locator('[data-act=got]').click();
    assert.match(await page.locator('.reviewSession').innerText(), /已完成 1 词/);
    assert.equal(await page.locator('.reviewSummary strong').innerText(), '0');

    await page.locator('#libraryTab').click();
    await check(page, width, 'notes');
    const download = page.waitForEvent('download');
    await page.locator('#library [data-act=export]').click();
    const backupPath = await (await download).path();
    const backup = JSON.parse(await fs.readFile(backupPath, 'utf8'));
    assert(backup.items.some(item => item.text === initial));
    assert(!JSON.stringify(backup).includes('Ocp-Apim'));
    await page.locator('#importFile').setInputFiles(backupPath);
    await page.locator('#toast').getByText(/跳过 1 条重复/).waitFor();
    assert.equal(await page.locator('#library .entry').count(), 1);

    await page.locator('#readTab').click();
    await page.locator('[data-x=genre][data-v=news]').click();
    await page.locator('.readingList .story').first().click();
    await page.locator('#read .passage').first().waitFor();
    await check(page, width, 'news');
    await page.locator('[data-x=articles]').click();
    await page.locator('[data-x=genre][data-v=ted]').click();
    const article = page.locator('.readingList [data-v="60001"]');
    await article.click();
    assert.equal(await page.locator('.tedSources a').count(), 2);
    await page.locator('[data-x=saveArticle]').click();
    assert.equal(await page.locator('[data-x=saveArticle]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-x=chinese]').click();
    assert.equal(await page.locator('.lines .sub').count(), 0);
    await page.locator('[data-x=chinese]').click();
    const word = await page.locator('#line0 [data-word]').first().getAttribute('data-word');
    await page.locator('#line0 [data-word]').first().click();
    await page.locator('[data-x=origin]').click();
    assert.equal(await page.locator(':focus').getAttribute('data-word'), word);
    await page.locator('#read').evaluate(el => el.querySelector('.return').scrollIntoView());
    await check(page, width, 'ted');
    await page.locator('[data-x=finishRead]').click();
    assert.match(await article.innerText(), /已读完.*|已完成/);

    await page.locator('#exerciseTab').click();
    await check(page, width, 'exercise');
    await page.locator('[data-x=mode][data-v=fill]').click();
    assert(await page.locator('.hole input').count() > 0);
    await page.locator('[data-x=mode][data-v=translate]').click();
    await page.locator('#whole').fill('My test answer');
    await page.locator('#whole').press('Enter');
    await page.waitForFunction(()=>document.getElementById('feedback').textContent.trim());
    await page.locator('[data-x=settings]').click();
    await page.locator('#prefs').waitFor();
    await check(page, width, 'settings');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#prefs').evaluate(el => el.open), false);

    assert.deepEqual(errors, []);
    console.log(width + 'px: dashboard, shelf, word audio and memory, review, backup, news, TED, drills and settings passed');
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const width of widths) await run(browser, width);
    const offline = await browser.newPage({ viewport: { width: 375, height: 844 } });
    await offline.route('**/api/editions.json', route => route.abort('failed'));
    await offline.goto(url, { waitUntil: 'domcontentloaded' });
    await offline.locator('#readTab').click();
    await offline.locator('.feedLabel').getByText(/暂时离线/).waitFor();
    assert(await offline.locator('.readingList .story').count() > 0);
    await offline.close();
    console.log('Archived news remains available after a feed failure');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
