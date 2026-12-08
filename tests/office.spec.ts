// Browser tests of the office interface.

import { test, expect, state, runUntil } from './fixtures';

test('starts up: Arabic, right to left, Cairo font, healthy WebGL', async ({ office: page }) => {
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(font).toContain('Cairo');
  await expect(page.getByTestId('scene-canvas')).toBeVisible();
  await expect(page.getByTestId('webgl-error')).toHaveCount(0);
  const gl = await page.evaluate(() => {
    const c = document.querySelector('[data-testid=scene-canvas]') as HTMLCanvasElement;
    const ctx = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    return { ok: !!ctx && !ctx.isContextLost(), w: c.width, h: c.height };
  });
  expect(gl.ok).toBe(true);
  expect(gl.w).toBeGreaterThan(100);
  const f1 = await state<number>(page, 'o.renderer.frames');
  await page.waitForTimeout(500);
  expect(await state<number>(page, 'o.renderer.frames')).toBeGreaterThan(f1);
  // the department rooms are labelled
  await expect(page.getByText('الأحوال المدنية').first()).toBeVisible();
  await expect(page.getByTestId('badge-demo').first()).toBeVisible();
});

test('clicking a character in the scene opens their window with its tabs', async ({ office: page }) => {
  // zoom in a little so the characters are easy to hit
  const box = (await page.getByTestId('scene').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -300);
  await page.waitForTimeout(1200);
  const p = await state<{ x: number; y: number }>(page, "o.renderer.screenOf('yousef')");
  await page.mouse.click(p.x, p.y);
  await expect(page.getByTestId('agent-window')).toBeVisible();
  await expect(page.getByTestId('agent-window-name')).toHaveText('يوسف');
  for (const tab of ['tasks', 'log', 'results', 'dm', 'role']) {
    await page.getByTestId('agent-window').getByTestId(`tab-${tab}`).click();
  }
  await expect(page.getByTestId('agent-window').getByText('تصديق الوثائق', { exact: true })).toBeVisible();
  await page.getByTestId('agent-window-close').click();
  await expect(page.getByTestId('agent-window')).toHaveCount(0);
});

test('plays the scenario to the report, pressing the real approve button', async ({ office: page }) => {
  await page.getByTestId('suggest-residence').click();
  await page.getByTestId('speed-8').click();
  await page.evaluate(() => (window as any).__office.controller.setSpeed(16));
  await runUntil(page, 'approval');
  await expect(page.getByTestId('approval-card')).toBeVisible();
  await expect(page.getByTestId('approval-card').getByTestId('badge-demo')).toBeVisible();
  // Sara presents it standing in front of the CEO's desk
  const sara = await state<{ x: number; z: number }>(page, "o.world.get('sara').pos");
  expect(Math.hypot(sara.x - 17, sara.z - 4.55)).toBeLessThan(0.3);
  await page.getByTestId('approve').click();
  await runUntil(page, 'finished');
  await expect(page.getByTestId('report')).toBeVisible();
  await expect(page.getByTestId('report').getByTestId('badge-demo')).toBeVisible();
  await expect(page.getByTestId('report-title')).toContainText('ملف إقامة');
  await page.getByTestId('report-close').click();
  const tasks = page.locator('[data-testid^=task-r]');
  await expect(tasks).toHaveCount(6);
  for (const t of await tasks.all()) await expect(t).toHaveAttribute('data-status', 'done');
  await page.getByTestId('tab-comms').click();
  await expect(page.getByTestId('comms')).toContainText('فاطمة');
});

test('pause, resume and speed are exact', async ({ office: page }) => {
  await page.getByTestId('suggest-students').click();
  await page.waitForTimeout(400);
  await page.getByTestId('play').click(); // pause
  const t1 = await state<number>(page, 's.time');
  await page.waitForTimeout(700);
  expect(await state<number>(page, 's.time')).toBe(t1);
  await expect(page.getByTestId('play')).toContainText('متابعة');
  await page.getByTestId('speed-4').click();
  await page.getByTestId('play').click(); // resume
  const r0 = await page.evaluate(() => performance.now());
  const s0 = await state<number>(page, 's.time');
  await page.waitForTimeout(1500);
  const r1 = await page.evaluate(() => performance.now());
  const s1 = await state<number>(page, 's.time');
  const rate = (s1 - s0) / ((r1 - r0) / 1000);
  expect(rate).toBeGreaterThan(3);
  expect(rate).toBeLessThan(4.5);
  await page.keyboard.press('Space');
  expect(await state<string>(page, 's.run')).toBe('paused');
});

test('recording mode: exact frame, hidden panels, captions, fading controls, shortcuts', async ({ office: page }) => {
  await page.getByTestId('suggest-residence').click();
  await page.keyboard.press('r');
  await expect(page.getByTestId('topbar')).toHaveCount(0);
  await expect(page.getByTestId('chat-panel')).toHaveCount(0);
  const ratio = async () => {
    const b = (await page.getByTestId('frame').boundingBox())!;
    return b.width / b.height;
  };
  expect(Math.abs((await ratio()) - 16 / 9)).toBeLessThan(0.01);
  await page.keyboard.press('f');
  await page.waitForTimeout(100);
  expect(Math.abs((await ratio()) - 9 / 16)).toBeLessThan(0.01);
  await expect(page.getByTestId('caption')).toBeVisible();
  await expect(page.getByTestId('recording-controls')).toHaveAttribute('data-visible', 'true');
  await page.waitForTimeout(3600);
  await expect(page.getByTestId('recording-controls')).toHaveAttribute('data-visible', 'false');
  await page.mouse.move(200, 200);
  await page.mouse.move(220, 210);
  await expect(page.getByTestId('recording-controls')).toHaveAttribute('data-visible', 'true');
  // the camera follows whoever starts working
  await page.evaluate(() => (window as any).__office.controller.setSpeed(16));
  await page.waitForFunction(() => (window as any).__office.store.get().tasks.some((t: any) => t.status === 'in_progress'));
  const follow = await state<string>(page, 's.follow');
  expect(['fatima', 'khaled', 'majed', 'huda', 'yousef', 'laila']).toContain(follow);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('topbar')).toBeVisible();
});

test('automatic approval finishes the run without a click', async ({ office: page }) => {
  await page.getByTestId('settings').click();
  await page.getByTestId('auto-approve').check();
  await page.getByTestId('settings').click();
  await page.getByTestId('suggest-students').click();
  await page.evaluate(() => (window as any).__office.controller.setSpeed(16));
  await runUntil(page, 'finished');
  expect(await state<string>(page, 's.approvals.at(-1).status')).toBe('approved');
  await expect(page.getByTestId('report')).toBeVisible();
});

test('a free command plays the nearest scenario with a plain note', async ({ office: page }) => {
  await page.getByTestId('chat-input').fill('أريد حملة إعلانية لطلاب الجامعة على إنستغرام');
  await page.getByTestId('chat-send').click();
  expect(await state<string>(page, 's.scenario')).toBe('students');
  await expect(page.getByTestId('chat-list')).toContainText('سيناريو مُعدّ مسبقًا', { timeout: 20_000 });
  await expect(page.getByTestId('chat-list')).toContainText('أريد حملة إعلانية');
});

test('works on a phone screen', async ({ office: page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await expect(page.getByTestId('chat-panel')).toBeHidden();
  await page.getByTestId('mobile-chat').click();
  await expect(page.getByTestId('mobile-drawer')).toBeVisible();
  await page.getByTestId('mobile-chat').click();
  await expect(page.getByTestId('mobile-drawer')).toHaveCount(0);
});
