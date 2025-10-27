import { test, expect } from '@playwright/test'

test('navbar language toggle changes visible labels', async ({ page }) => {
  await page.goto('/')
  const toggle = page.getByTestId('lang-toggle')
  const current = (await toggle.textContent())?.trim()
  if (current === 'ES') {
    await expect(page.getByRole('link', { name: 'Inicio' })).toBeVisible()
    await toggle.click()
    await expect(page.getByRole('link', { name: 'Home' })).toBeVisible()
  } else {
    await expect(page.getByRole('link', { name: 'Home' })).toBeVisible()
    await toggle.click()
    await expect(page.getByRole('link', { name: 'Inicio' })).toBeVisible()
  }
})