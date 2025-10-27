import { test, expect } from '@playwright/test'

test.describe('i18n Admin categories section', () => {
  test('categories labels switch with lang toggle', async ({ page }) => {
    // Determinar idioma actual por el toggle
    await page.goto('http://localhost:5173/')
    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'

    // Login por API para sesión ADMIN
    const resp = await page.request.post('http://localhost:4000/api/auth/login', {
      data: { email: 'admin@admin.com', password: 'loko22' },
    })
    expect(resp.ok()).toBeTruthy()
    const json = await resp.json()
    await page.addInitScript(([token]) => localStorage.setItem('token', token), [json.token])

    // Ir al Admin
    await page.goto('http://localhost:5173/admin')
    const isEnglishStart = await getIsEnglish()

    // Encabezado de la tarjeta de categorías (h2)
    const catHeader = page.getByRole('heading', { level: 2, name: isEnglishStart ? 'Categories' : 'Categorías' })
    await expect(catHeader).toBeVisible()

    // Formulario de categoría (h3)
    const formHeader = page.getByRole('heading', { level: 3, name: isEnglishStart ? 'Create category' : 'Crear categoría' })
    await expect(formHeader).toBeVisible()

    // Alternar idioma y revalidar
    await toggle.click()
    const nowEnglish = await getIsEnglish()
    await expect(page.getByRole('heading', { level: 2, name: nowEnglish ? 'Categories' : 'Categorías' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: nowEnglish ? 'Create category' : 'Crear categoría' })).toBeVisible()
  })
})