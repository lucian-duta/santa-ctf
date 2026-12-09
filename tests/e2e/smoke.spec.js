import { test, expect } from '@playwright/test';

for (const [path, title] of [['/', "Santa's Security Flight"], ['/instructor.html', /Instructor/]]) {
  test(`${path} loads without errors`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
  });
}
