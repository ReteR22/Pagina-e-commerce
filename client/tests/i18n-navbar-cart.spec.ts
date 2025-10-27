import { test, expect } from '@playwright/test'

test.describe('i18n Navbar and Cart', () => {
  test('Navbar links and Cart title switch with lang toggle', async ({ page }) => {
    await page.goto('http://localhost:5173/')

    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'

    // Assert navbar labels for current language
    const nav = page.getByRole('navigation')
    const assertNavLabels = async (isEnglish: boolean) => {
      const labels = isEnglish ? ['Products', 'Contact', 'Cart'] : ['Productos', 'Contacto', 'Carrito']
      for (const label of labels) {
        await expect(nav.getByRole('link', { name: label })).toBeVisible()
      }
    }

    const initiallyEnglish = await getIsEnglish()
    await assertNavLabels(initiallyEnglish)

    // Toggle language and reassert navbar labels
    await toggle.click()
    const nowEnglish = await getIsEnglish()
    await assertNavLabels(nowEnglish)

    // Go to Cart and verify H1 according to current language
    await page.goto('http://localhost:5173/cart')
    const cartH1 = page.getByRole('heading', { level: 1 })
    await expect(cartH1).toHaveText(nowEnglish ? 'Cart' : 'Carrito')
  })
})