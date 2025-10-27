import { test, expect } from '@playwright/test'

test.describe('i18n Admin confirmación de borrado de producto y categoría', () => {
  test('Mensajes de confirmación cambian con el idioma', async ({ page }) => {
    // Mocks de autenticación y ajustes
    await page.addInitScript(() => localStorage.setItem('token', 'fake-token'))
    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 1, name: 'Admin', email: 'admin@admin.com', role: 'ADMIN' }),
      })
    })
    await page.route('**/api/admin/settings', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          primaryColor: '#0ea5e9',
          secondaryColor: '#f1f5f9',
          logoUrl: '',
          darkModeDefault: false,
          enabledSections: { home: true, products: true, contact: true },
        }),
      })
    })

    // Mocks de listados de productos y categorías
    await page.route(/.*\/api\/products(\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'x-total-count': '1' },
        body: JSON.stringify([
          { id: 1, title: 'Prod A', description: 'Desc', price: 10, stock: 5, images: ['https://example.com/a.jpg'], categories: [{ id: 1, name: 'Cat A' }] },
        ]),
      })
    })
    await page.route('**/api/categories', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 1, name: 'Cat A', slug: 'cat-a' },
        ]),
      })
    })

    // Mocks de DELETE para evitar errores al confirmar
    await page.route('**/api/products/1', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) })
    })
    await page.route('**/api/categories/1', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) })
    })

    // Inyectar captura de confirm()
    await page.addInitScript(() => {
      // @ts-ignore
      window.__lastConfirm = null
      const originalConfirm = window.confirm
      // @ts-ignore
      window.confirm = (msg) => {
        // @ts-ignore
        window.__lastConfirm = String(msg)
        return true
      }
      // por si algún código espera confirm original en otro lugar
      // @ts-ignore
      window.__originalConfirm = originalConfirm
    })

    // Abrir home y detectar idioma
    await page.goto('http://localhost:5173/')
    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'
    const isEnglishStart = await getIsEnglish()

    // Ir a /admin y esperar encabezados
    await page.goto('http://localhost:5173/admin')
    await expect(page.getByRole('heading', { name: isEnglishStart ? 'Products' : 'Productos' })).toBeVisible()
    await expect(page.getByRole('heading', { name: isEnglishStart ? 'Categories' : 'Categorías' })).toBeVisible()

    // Esperar que el producto y la categoría aparezcan usando filas especificas
    const productRow = page.locator('div.p-3.rounded').filter({ hasText: 'Prod A' }).first()
    await expect(productRow.getByText('Prod A', { exact: true })).toBeVisible()
    const categoryRow = page.locator('div.p-3.rounded').filter({ hasText: 'Cat A' }).first()
    await expect(categoryRow.getByText('Cat A', { exact: true })).toBeVisible()

    // Confirm de producto
    await expect(productRow).toBeVisible()
    await productRow.getByRole('button', { name: isEnglishStart ? 'Delete' : 'Eliminar' }).click()
    const prodMsg = await page.evaluate(() => (window as any).__lastConfirm)
    expect(prodMsg).toBe(isEnglishStart ? 'Delete this product?' : '¿Eliminar este producto?')

    // Confirm de categoría
    await expect(categoryRow).toBeVisible()
    await categoryRow.getByRole('button', { name: isEnglishStart ? 'Delete' : 'Eliminar' }).click()
    const catMsg = await page.evaluate(() => (window as any).__lastConfirm)
    expect(catMsg).toBe(
      isEnglishStart
        ? 'Delete this category? Links to products will be removed.'
        : '¿Eliminar esta categoría? Los vínculos con productos se removerán.'
    )

    // Cambiar idioma y repetir
    await toggle.click()
    const nowEnglish = await getIsEnglish()
    // Esperar re-render del idioma
    await expect(page.getByRole('heading', { name: nowEnglish ? 'Products' : 'Productos' })).toBeVisible()
    await expect(page.getByRole('heading', { name: nowEnglish ? 'Categories' : 'Categorías' })).toBeVisible()
    // Recargar para reconstruir listado tras cambio de idioma
    await page.reload()
    await page.waitForLoadState('networkidle')
    // Re-seleccionar filas tras el cambio de idioma
    const productRow2 = page.locator('div.p-3.rounded').filter({ hasText: 'Prod A' }).first()
    const categoryRow2 = page.locator('div.p-3.rounded').filter({ hasText: 'Cat A' }).first()

    await expect(productRow2.getByText('Prod A', { exact: true })).toBeVisible({ timeout: 10000 })
    const productDeleteBtn2 = productRow2.getByRole('button', { name: nowEnglish ? 'Delete' : 'Eliminar' })
    await expect(productDeleteBtn2).toBeVisible()
    await productDeleteBtn2.click()
    const prodMsg2 = await page.evaluate(() => (window as any).__lastConfirm)
    expect(prodMsg2).toBe(nowEnglish ? 'Delete this product?' : '¿Eliminar este producto?')

    await categoryRow2.getByRole('button', { name: nowEnglish ? 'Delete' : 'Eliminar' }).click()
    const catMsg2 = await page.evaluate(() => (window as any).__lastConfirm)
    expect(catMsg2).toBe(
      nowEnglish
        ? 'Delete this category? Links to products will be removed.'
        : '¿Eliminar esta categoría? Los vínculos con productos se removerán.'
    )
  })
})