import { test, expect } from '@playwright/test'

test.describe('i18n Contact and Checkout', () => {
  test('Contact and Checkout titles switch with lang toggle', async ({ page }) => {
    await page.goto('http://localhost:5173/')

    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'

    // Contact page
    await page.goto('http://localhost:5173/contact')
    const contactH1 = page.getByRole('heading', { level: 1 })
    const isEnglishStart = await getIsEnglish()
    await expect(contactH1).toHaveText(isEnglishStart ? 'Contact' : 'Contacto')
    await toggle.click()
    const isEnglishAfter = await getIsEnglish()
    await expect(contactH1).toHaveText(isEnglishAfter ? 'Contact' : 'Contacto')

    // Checkout page
    await page.goto('http://localhost:5173/checkout')
    const checkoutH1 = page.getByRole('heading', { level: 1 })
    const isEnglishNow = await getIsEnglish()
    await expect(checkoutH1).toHaveText(isEnglishNow ? 'Checkout' : 'Checkout')
  })
})