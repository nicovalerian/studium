import { test, expect } from '@playwright/test';

test.describe('Landing Page', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('displays hero section with CTA', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: /start studying/i }).first()).toBeVisible();
  });

  test('picking a question marks the lines that answer it', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /how much can you hold at once/i }).click();
    await expect(page.getByText(/nearer four chunks by cowan/i)).toBeVisible();
    await expect(page.locator('[data-marked="true"]')).toHaveCount(2);
  });

  test('a sample card can be turned and marked', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /show answer/i }).click();
    await page.getByRole('button', { name: /got it/i }).click();
    await expect(page.getByText(/card 2 of 4/i)).toBeVisible();
  });

  test('Start studying button links to dashboard', async ({ page }) => {
    await page.goto('/');

    const ctaButton = page.getByRole('link', { name: /start studying/i }).first();
    await expect(ctaButton).toHaveAttribute('href', '/dashboard');
  });
});
