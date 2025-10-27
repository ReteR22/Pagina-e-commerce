import { test, expect } from '@playwright/test'

test.describe('i18n basic pages', () => {
  test('Home and Products texts switch with lang toggle', async ({ page }) => {
    await page.goto('http://localhost:5173/')

    const homeH1 = page.getByRole('heading', { level: 1 })
    const initialHomeText = await homeH1.textContent()

    if (initialHomeText?.includes('Baby linens')) {
      // English initially → toggle to Spanish
      await page.getByTestId('lang-toggle').click()
      await expect(homeH1).toHaveText('Blanquería para bebés')
      // Toggle back to English
      await page.getByTestId('lang-toggle').click()
      await expect(homeH1).toHaveText('Baby linens')
    } else {
      // Spanish initially
      await expect(homeH1).toHaveText('Blanquería para bebés')
      // Toggle to English
      await page.getByTestId('lang-toggle').click()
      await expect(homeH1).toHaveText('Baby linens')
    }

    // Go to Products and assert based on current language
    await page.goto('http://localhost:5173/products')
    const productsH1 = page.getByRole('heading', { level: 1 })
    const toggleText = await page.getByTestId('lang-toggle').textContent()
    const isEnglish = toggleText?.trim().toUpperCase() === 'EN'
    await expect(productsH1).toHaveText(isEnglish ? 'Products' : 'Productos')
  })
})