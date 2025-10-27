import { test, expect } from '@playwright/test'

test.describe('i18n Admin borrar imagen del servidor', () => {
  test('Toasts de éxito y error cambian con el idioma', async ({ page }) => {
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

    // Lista inicial de imágenes
    const images = [
      { filename: 'img-a.jpg', url: 'https://example.com/img-a.jpg', thumbUrl: 'https://example.com/img-a-thumb.jpg' },
      { filename: 'img-b.jpg', url: 'https://example.com/img-b.jpg', thumbUrl: 'https://example.com/img-b-thumb.jpg' },
    ]
    await page.route(/.*\/api\/uploads\/images(\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'x-total-count': String(images.length) },
        body: JSON.stringify(images),
      })
    })

    // Abrir home y detectar idioma
    await page.goto('http://localhost:5173/')
    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'
    const isEnglishStart = await getIsEnglish()

    // Navegar a /admin y abrir imágenes del servidor
    await page.goto('http://localhost:5173/admin')
    const serverImagesToggle = page.getByTestId('server-images-toggle')
    await expect(serverImagesToggle).toBeVisible()
    await serverImagesToggle.click()
    const loadingText = isEnglishStart ? 'Loading server images...' : 'Cargando imágenes del servidor...'
    await page.getByText(loadingText).waitFor({ state: 'hidden' }).catch(() => {})

    // Suceso: borrar primera imagen OK
    await page.route('**/api/uploads/images/img-a.jpg', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) })
    })
    const firstItem = page.getByTestId('server-image-item').first()
    await expect(firstItem).toBeVisible()
    await firstItem.getByRole('button', { name: isEnglishStart ? 'Delete' : 'Eliminar' }).click()
    await expect(page.getByText(isEnglishStart ? 'Image deleted from server' : 'Imagen borrada del servidor')).toBeVisible()

    // Error: borrar segunda imagen falla
    await page.route('**/api/uploads/images/img-b.jpg', async (route) => {
      // sin message para forzar fallback i18n
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({}) })
    })
    // Re-seleccionar segundo item después de que el primero se haya eliminado del estado
    const remainingItems = page.getByTestId('server-image-item')
    await expect(remainingItems).toHaveCount(1)
    const secondItem = remainingItems.first()
    await secondItem.getByRole('button', { name: isEnglishStart ? 'Delete' : 'Eliminar' }).click()
    await expect(page.getByText(isEnglishStart ? 'Error deleting image' : 'Error al borrar imagen')).toBeVisible()

    // Cambiar idioma y repetir en nuevo idioma
    await toggle.click()
    const nowEnglish = await getIsEnglish()
    // Reabrir toggle si se cerró
    await expect(serverImagesToggle).toBeVisible()
    if ((await serverImagesToggle.textContent())?.includes('Show') || (await serverImagesToggle.textContent())?.includes('Ver')) {
      await serverImagesToggle.click()
    }
    // Refrescar la lista para reponer elementos
    await page.getByRole('button', { name: nowEnglish ? 'Refresh' : 'Actualizar' }).first().click()
    const loadingText2 = nowEnglish ? 'Loading server images...' : 'Cargando imágenes del servidor...'
    await page.getByText(loadingText2).waitFor({ state: 'hidden' }).catch(() => {})

    // Re-mock de DELETE para asegurar respuestas en el nuevo idioma
    await page.unroute('**/api/uploads/images/img-a.jpg').catch(() => {})
    await page.unroute('**/api/uploads/images/img-b.jpg').catch(() => {})
    await page.route('**/api/uploads/images/img-a.jpg', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) })
    })
    await page.route('**/api/uploads/images/img-b.jpg', async (route) => {
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({}) })
    })

    // Ejecutar de nuevo: éxito y error
    // Re-seleccionar primer item (puede haber cambiado el índice tras eliminación anterior)
    const itemsNow = page.getByTestId('server-image-item')
    await expect(itemsNow).toHaveCount(2)
    const firstNow = itemsNow.first()
    await firstNow.getByRole('button', { name: nowEnglish ? 'Delete' : 'Eliminar' }).click()
    await expect(page.getByText(nowEnglish ? 'Image deleted from server' : 'Imagen borrada del servidor')).toBeVisible()
    // Queda un item, borrado debe fallar mostrando el toast de error
    const secondNow = page.getByTestId('server-image-item').first()
    await secondNow.getByRole('button', { name: nowEnglish ? 'Delete' : 'Eliminar' }).click()
    await expect(page.getByText(nowEnglish ? 'Error deleting image' : 'Error al borrar imagen')).toBeVisible()
  })
})