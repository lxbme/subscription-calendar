// Run with node --test after installing playwright-core and its Chromium browser.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

test('opening and dismissing the drawer never switches the backdrop in one frame', async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, reducedMotion: 'no-preference' });
  await page.goto(pathToFileURL(resolve(__dirname, '../index.html')).href);
  await page.waitForSelector('main.ready');

  const trace = selector => page.evaluate(async selector => {
    const app = document.querySelector('main');
    const overlay = document.querySelector('.overlay');
    function sample() {
      const layer = getComputedStyle(overlay);
      const backdrop = getComputedStyle(overlay, '::before');
      const visible = layer.display !== 'none' && layer.visibility !== 'hidden';
      const opacity = visible ? Number(backdrop.opacity) : 0;
      return { opacity, height: app.scrollHeight };
    }
    const frames = [sample()];
    document.querySelector(selector).click();
    frames.push(sample());
    while (overlay.getAnimations({ subtree: true }).length) {
      await new Promise(requestAnimationFrame);
      frames.push(sample());
    }
    return frames;
  }, selector);

  for (const opener of ['.bill', '#dates button']) {
    const opening = await trace(opener);
    const closing = await trace('#close');
    for (const [frames, direction] of [[opening, 1], [closing, -1]]) {
      assert.equal(frames[0].opacity, frames[1].opacity, 'no immediate brightness jump');
      assert.ok(frames.some(f => f.opacity > 0 && f.opacity < 1), 'gradual dimming');
      assert.ok(frames.every(f => f.height === opening[0].height), 'no parent resize');
      assert.ok(frames.slice(1).every((f, i) =>
        direction * (f.opacity - frames[i].opacity) >= 0), 'no brightness reversal');
    }
  }
});
