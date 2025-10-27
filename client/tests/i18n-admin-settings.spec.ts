import { test, expect } from '@playwright/test'

test.describe('i18n Admin Settings', () => {
  test('Labels y botón Guardar cambian con idioma y guardado muestra toast', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'
    const isEnglishStart = await getIsEnglish()

    // Login ADMIN
    const resp = await page.request.post('http://localhost:4000/api/auth/login', { data: { email: 'admin@admin.com', password: 'loko22' } })
    expect(resp.ok()).toBeTruthy()
    const json = await resp.json()
    await page.addInitScript(([token]) => localStorage.setItem('token', token), [json.token])

    // Interceptar guardado de settings para respuesta rápida
    await page.route('**/api/admin/settings', route => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({ status: 200, body: '{}' })
      }
      return route.continue()
    })

    await page.goto('http://localhost:5173/admin')

    // Encabezado de ajustes
    await expect(page.getByRole('heading', { name: isEnglishStart ? 'Settings' : 'Ajustes' })).toBeVisible()

    // Labels principales
    await expect(page.getByLabel(isEnglishStart ? 'Primary color' : 'Color primario')).toBeVisible()
    await expect(page.getByLabel(isEnglishStart ? 'Secondary color' : 'Color secundario')).toBeVisible()
    await expect(page.getByLabel('Logo URL')).toBeVisible() // Igual en ambos idiomas
    await expect(page.getByLabel(isEnglishStart ? 'Dark mode by default' : 'Modo oscuro por defecto')).toBeVisible()
    await expect(page.getByText(isEnglishStart ? 'Enabled sections' : 'Secciones habilitadas')).toBeVisible()

    // Botón guardar y toast de éxito
    const saveText = isEnglishStart ? 'Save settings' : 'Guardar ajustes'
    await page.getByRole('button', { name: saveText }).click()
    const savedToast = isEnglishStart ? 'Settings saved' : 'Ajustes guardados'
    await expect(page.getByText(savedToast)).toBeVisible()

    // Cambiar idioma
    await toggle.click()
    const nowEnglish = await getIsEnglish()

    // Revalidar textos en nuevo idioma
    await expect(page.getByRole('heading', { name: nowEnglish ? 'Settings' : 'Ajustes' })).toBeVisible()
    await expect(page.getByLabel(nowEnglish ? 'Primary color' : 'Color primario')).toBeVisible()
    await expect(page.getByLabel(nowEnglish ? 'Secondary color' : 'Color secundario')).toBeVisible()
    await expect(page.getByLabel('Logo URL')).toBeVisible()
    await expect(page.getByLabel(nowEnglish ? 'Dark mode by default' : 'Modo oscuro por defecto')).toBeVisible()
    await expect(page.getByText(nowEnglish ? 'Enabled sections' : 'Secciones habilitadas')).toBeVisible()
    const saveText2 = nowEnglish ? 'Save settings' : 'Guardar ajustes'
    await page.getByRole('button', { name: saveText2 }).click()
    const savedToast2 = nowEnglish ? 'Settings saved' : 'Ajustes guardados'
    await expect(page.getByText(savedToast2)).toBeVisible()
  })
})