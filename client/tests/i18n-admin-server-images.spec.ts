import { test, expect } from '@playwright/test'

test.describe('i18n Admin server images section', () => {
  test('Toggle, búsqueda y botones cambian con el idioma', async ({ page }) => {
    // Preparar mocks de autenticación y ajustes para evitar backend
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

    // Mock inicial de imágenes (se cargan al abrir el toggle)
    await page.route(/.*\/api\/uploads\/images(\?.*)?$/, async (route) => {
      const list = [
        { filename: 'img-a.jpg', url: 'https://example.com/img-a.jpg', thumbUrl: 'https://example.com/img-a-thumb.jpg' },
        { filename: 'img-b.jpg', url: 'https://example.com/img-b.jpg', thumbUrl: 'https://example.com/img-b-thumb.jpg' },
      ]
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'x-total-count': '2' },
        body: JSON.stringify(list),
      })
    })

    // Abrir home y detectar idioma actual
    await page.goto('http://localhost:5173/')
    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'
    const isEnglishStart = await getIsEnglish()

    // Navegar a /admin
    await page.goto('http://localhost:5173/admin')

    // Abrir sección de imágenes del servidor
    const serverImagesToggle = page.getByTestId('server-images-toggle')
    await expect(serverImagesToggle).toBeVisible()
    await serverImagesToggle.click()

    // Esperar a que pase el estado de carga si aparece
    const loadingText = isEnglishStart ? 'Loading server images...' : 'Cargando imágenes del servidor...'
    const loadingLocator = page.getByText(loadingText)
    await loadingLocator.waitFor({ state: 'hidden' }).catch(() => {})

    // El botón debe cambiar a "Ocultar..." / "Hide..."
    await expect(serverImagesToggle).toHaveText(
      isEnglishStart ? 'Hide server images' : 'Ocultar imágenes del servidor'
    )

    // Toolbar de búsqueda: placeholder y botones
    const searchPlaceholder = isEnglishStart ? 'Search by name' : 'Buscar por nombre'
    const toolbar = page.locator('div.flex.items-center.gap-2.mb-2').first()
    await expect(toolbar).toBeVisible()
    await expect(page.locator(`input[placeholder="${searchPlaceholder}"]`)).toBeVisible()
    await expect(toolbar.getByRole('button', { name: isEnglishStart ? 'Search' : 'Buscar' })).toBeVisible()
    await expect(page.getByRole('button', { name: isEnglishStart ? 'Refresh' : 'Actualizar' }).first()).toBeVisible()

    // Cambiar idioma
    await toggle.click()
    const nowEnglish = await getIsEnglish()

    // Verificaciones en el nuevo idioma
    await expect(serverImagesToggle).toHaveText(
      nowEnglish ? 'Hide server images' : 'Ocultar imágenes del servidor'
    )
    const newSearchPlaceholder = nowEnglish ? 'Search by name' : 'Buscar por nombre'
    const newToolbar = page.locator('div.flex.items-center.gap-2.mb-2').first()
    await expect(newToolbar).toBeVisible()
    await expect(page.locator(`input[placeholder="${newSearchPlaceholder}"]`)).toBeVisible()
    await expect(newToolbar.getByRole('button', { name: nowEnglish ? 'Search' : 'Buscar' })).toBeVisible()
    await expect(page.getByRole('button', { name: nowEnglish ? 'Refresh' : 'Actualizar' }).first()).toBeVisible()

    // Cerrar sección y verificar texto del botón de toggle
    await serverImagesToggle.click()
    await expect(serverImagesToggle).toHaveText(
      nowEnglish ? 'Show server images' : 'Ver imágenes del servidor'
    )
  })
})