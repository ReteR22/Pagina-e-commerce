import { test, expect } from '@playwright/test'

test.describe('i18n Admin Delete Product/Category', () => {
  test('Borrado de producto y categoría: confirm y toasts EN/ES', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'
    const isEnglishStart = await getIsEnglish()

    // Stub confirm para aceptar borrados
    await page.addInitScript(() => { (window as any).confirm = () => true })

    // Simular backend de auth: login y me
    await page.route('**/api/auth/login', route => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 200, body: JSON.stringify({ token: 'test-token', user: { id: 1, name: 'Admin', role: 'ADMIN' } }) })
      }
      return route.continue()
    })
    await page.route('**/api/auth/me', route => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ status: 200, body: JSON.stringify({ id: 1, name: 'Admin', role: 'ADMIN' }) })
      }
      return route.continue()
    })

    // Mock listar productos y categorías para construir UI
    await page.route('**/api/products*', route => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ status: 200, body: JSON.stringify([{ id: 1, title: 'Prod A', description: '', price: 1, stock: 1, images: [] }]) })
      }
      return route.continue()
    })
    await page.route('**/api/categories*', route => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ status: 200, body: JSON.stringify([{ id: 10, name: 'Cat A', slug: 'cat-a' }]) })
      }
      return route.continue()
    })
    // Mock settings para evitar llamadas reales
    await page.route('**/api/admin/settings', route => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ status: 200, body: JSON.stringify({
          primaryColor: '#0ea5e9', secondaryColor: '#f1f5f9', logoUrl: '', darkModeDefault: false,
          enabledSections: { home: true, products: true, contact: true }
        }) })
      }
      return route.continue()
    })

    // Mock DELETE éxito
    await page.route('**/api/products/1', route => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 200, body: '{}' })
      }
      return route.continue()
    })
    await page.route('**/api/categories/10', route => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 200, body: '{}' })
      }
      return route.continue()
    })

    // Navegar a admin, esperar redirección a login y autenticarse
    await page.goto('http://localhost:5173/admin')
    await expect(page).toHaveURL(/.*\/login/)
    await page.getByLabel(isEnglishStart ? 'Email' : 'Correo').fill('admin@admin.com')
    await page.getByLabel(isEnglishStart ? 'Password' : 'Contraseña').fill('loko22')
    await page.getByRole('button', { name: isEnglishStart ? 'Sign in' : 'Entrar' }).click()
    await expect(page).toHaveURL(/.*\/admin/)
    await page.waitForLoadState('networkidle')
    // Confirmar cabecera de Productos visible
    await expect(page.getByRole('heading', { name: isEnglishStart ? 'Products' : 'Productos' })).toBeVisible()

    // Borrar producto (toast éxito) anclado al item "Prod A"
    const prodRow = page.locator('div.p-3.rounded').filter({ hasText: 'Prod A' }).first()
    await expect(prodRow.getByText('Prod A', { exact: true })).toBeVisible()
    await prodRow.getByRole('button', { name: isEnglishStart ? 'Delete' : 'Eliminar' }).click({ force: true })
    const productDeleted = isEnglishStart ? 'Product deleted' : 'Producto eliminado'
    await expect(page.getByText(productDeleted)).toBeVisible()

    // Borrar categoría (toast éxito) anclado al item "Cat A"
    const catRow = page.locator('div.p-3.rounded').filter({ hasText: 'Cat A' }).first()
    await expect(catRow.getByText('Cat A', { exact: true })).toBeVisible()
    await catRow.getByRole('button', { name: isEnglishStart ? 'Delete' : 'Eliminar' }).click({ force: true })
    const categoryDeleted = isEnglishStart ? 'Category deleted' : 'Categoría eliminada'
    await expect(page.getByText(categoryDeleted)).toBeVisible()

    // Cambiar idioma y comprobar mensajes
    await toggle.click()
    const nowEnglish = await getIsEnglish()

    // Mock DELETE error (desregistrar rutas anteriores primero)
    await page.unroute('**/api/products/1')
    await page.unroute('**/api/categories/10')
    await page.route('**/api/products/1', route => {
      if (route.request().method() === 'DELETE') {
        // Sin 'message' para forzar fallback i18n
        return route.fulfill({ status: 500, body: JSON.stringify({}) })
      }
      return route.continue()
    })
    await page.route('**/api/categories/10', route => {
      if (route.request().method() === 'DELETE') {
        // Sin 'message' para forzar fallback i18n
        return route.fulfill({ status: 500, body: JSON.stringify({}) })
      }
      return route.continue()
    })

    // Recargar para reconstruir los listados y reintentar
    await page.reload()
    await page.waitForLoadState('networkidle')

    // Reintentar borrado producto (toast error) anclado al item "Prod A"
    const prodRow2 = page.locator('div.p-3.rounded').filter({ hasText: 'Prod A' }).first()
    await expect(prodRow2.getByText('Prod A', { exact: true })).toBeVisible()
    await prodRow2.getByRole('button', { name: nowEnglish ? 'Delete' : 'Eliminar' }).click({ force: true })
    const productDeleteErr = nowEnglish ? 'Error deleting product' : 'Error al eliminar producto'
    await expect(page.getByText(productDeleteErr)).toBeVisible()

    // Reintentar borrado categoría (toast error) anclado al item "Cat A"
    const catRow2 = page.locator('div.p-3.rounded').filter({ hasText: 'Cat A' }).first()
    await expect(catRow2.getByText('Cat A', { exact: true })).toBeVisible()
    await catRow2.getByRole('button', { name: nowEnglish ? 'Delete' : 'Eliminar' }).click({ force: true })
    const categoryDeleteErr = nowEnglish ? 'Error deleting category' : 'Error al eliminar categoría'
    await expect(page.getByText(categoryDeleteErr)).toBeVisible()
  })
})