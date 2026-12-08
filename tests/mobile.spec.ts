// The office on a phone held upright: the view fills the screen, labels do not overlap,
// and touch moves the camera.

import { devices } from '@playwright/test';
import { test, expect, state } from './fixtures';

const { defaultBrowserType: _ignored, ...iphone } = devices['iPhone 13'];
test.use(iphone);

async function settle(page: import('@playwright/test').Page) {
  // the camera eases into place; wait until it stops moving
  let last = '';
  for (let i = 0; i < 40; i++) {
    const v = JSON.stringify(await state(page, 'o.renderer.rig.view'));
    if (v === last) return;
    last = v;
    await page.waitForTimeout(150);
  }
}

test('on an upright phone the office fills the width of the screen', async ({ office: page }) => {
  await settle(page);
  const scene = (await page.getByTestId('scene').boundingBox())!;
  const corners = await state<{ x: number; y: number }[]>(
    page,
    '[[0.8,0,0.6],[33.2,0,0.6],[0.8,0,25.4],[33.2,0,25.4]].map(([x,y,z]) => o.renderer.projectPoint(x,y,z))',
  );
  const xs = corners.map((c) => c.x), ys = corners.map((c) => c.y);
  const width = Math.max(...xs) - Math.min(...xs);
  expect(width / scene.width).toBeGreaterThan(0.9);
  expect(Math.min(...xs)).toBeGreaterThan(scene.x - 2);
  expect(Math.max(...xs)).toBeLessThan(scene.x + scene.width + 2);
  expect(Math.min(...ys)).toBeGreaterThan(scene.y);
  expect(Math.max(...ys)).toBeLessThan(scene.y + scene.height);
  // the hierarchy reads from the top: the CEO's office above the departments
  const ceo = await state<{ y: number }>(page, 'o.renderer.projectPoint(17,0,4)');
  const civil = await state<{ y: number }>(page, 'o.renderer.projectPoint(28,0,20)');
  expect(ceo.y).toBeLessThan(civil.y);
});

test('room labels do not overlap and all of them show', async ({ office: page }) => {
  await settle(page);
  const boxes = [];
  for (const id of ['exec', 'hall', 'civil', 'docs', 'general', 'clients', 'meeting', 'lounge']) {
    const label = page.getByTestId(`zone-${id}`).locator('.inner > span');
    await expect(label, id).toBeVisible();
    boxes.push({ id, b: (await label.boundingBox())! });
  }
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].b, b = boxes[j].b;
      const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
      expect(overlap, `${boxes[i].id} / ${boxes[j].id}`).toBe(false);
    }
});

test('one finger drags the view and two fingers zoom', async ({ office: page }) => {
  await settle(page);
  const cdp = await page.context().newCDPSession(page);
  const scene = (await page.getByTestId('scene').boundingBox())!;
  const cx = scene.x + scene.width / 2, cy = scene.y + scene.height / 2;
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', pts: [number, number][]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1 })) });

  const v0 = await state<{ tx: number; tz: number; zoom: number }>(page, 'o.renderer.rig.view');
  await touch('touchStart', [[cx, cy]]);
  for (let i = 1; i <= 10; i++) await touch('touchMove', [[cx + i * 8, cy + i * 5]]);
  await touch('touchEnd', []);
  await settle(page);
  const v1 = await state<{ tx: number; tz: number; zoom: number }>(page, 'o.renderer.rig.view');
  expect(Math.hypot(v1.tx - v0.tx, v1.tz - v0.tz)).toBeGreaterThan(1);
  expect(v1.zoom).toBeCloseTo(v0.zoom, 1);
  // a one-finger drag does not count as a tap: nobody gets selected
  expect(await state(page, 's.selected ?? null')).toBeNull();

  await touch('touchStart', [[cx - 30, cy], [cx + 30, cy]]);
  for (let i = 1; i <= 10; i++) await touch('touchMove', [[cx - 30 - i * 8, cy], [cx + 30 + i * 8, cy]]);
  await touch('touchEnd', []);
  await settle(page);
  const v2 = await state<{ zoom: number }>(page, 'o.renderer.rig.view');
  expect(v2.zoom).toBeLessThan(v1.zoom * 0.6); // fingers apart = closer

  // the page itself did not zoom or scroll
  expect(await page.evaluate(() => [window.visualViewport?.scale ?? 1, window.scrollY])).toEqual([1, 0]);
});

test('a tap on a character opens their window', async ({ office: page }) => {
  await settle(page);
  const p = await state<{ x: number; y: number }>(page, "o.renderer.screenOf('huda')");
  await page.touchscreen.tap(p.x, p.y);
  await expect(page.getByTestId('agent-window-name')).toHaveText('هدى');
});
