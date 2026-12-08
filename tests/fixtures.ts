import { test as base, expect, type Page } from '@playwright/test';

/** a page that records console errors; every test ends by checking there were none */
export const test = base.extend<{ office: Page; errors: string[] }>({
  errors: async ({}, use) => {
    await use([]);
  },
  office: async ({ page, errors }, use) => {
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    await page.goto('/');
    await page.waitForFunction(() => (window as any).__office?.renderer?.frames > 5);
    await use(page);
    expect(errors, 'the console must be free of errors').toEqual([]);
  },
});

export { expect };

export async function state<T>(page: Page, fn: string): Promise<T> {
  return page.evaluate(`(() => { const o = window.__office; const s = o.store.get(); return ${fn}; })()`) as Promise<T>;
}

/** run the scenario until an approval is pending, the run ends, or time runs out */
export async function runUntil(page: Page, cond: 'approval' | 'finished', timeout = 90_000): Promise<void> {
  await page.waitForFunction(
    (c) => {
      const s = (window as any).__office.store.get();
      return c === 'approval' ? s.approvals.some((a: any) => a.status === 'pending') : s.run === 'finished';
    },
    cond,
    { timeout, polling: 200 },
  );
}
