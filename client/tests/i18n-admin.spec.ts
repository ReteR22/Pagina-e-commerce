import { test, expect } from '@playwright/test'

test.describe('i18n Admin filters and pagination', () => {
  test('Admin page labels switch with lang toggle', async ({ page }) => {
    // Determine current language from navbar toggle
    await page.goto('http://localhost:5173/')
    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'

    // Go to login and sign in as admin
    // Authenticate via API to ensure ADMIN session
    const resp = await page.request.post('http://localhost:4000/api/auth/login', {
      data: { email: 'admin@admin.com', password: 'loko22' },
    })
    expect(resp.ok()).toBeTruthy()
    const json = await resp.json()
    await page.addInitScript(([token]) => localStorage.setItem('token', token), [json.token])
    await page.goto('http://localhost:5173/admin')

    // Assert H1 title switches with toggle
    const adminH1 = page.getByRole('heading', { level: 1 })
    const isEnglishStart = await getIsEnglish()
    await expect(adminH1).toHaveText(isEnglishStart ? 'Admin Panel' : 'Panel Admin')
    await toggle.click()
    const nowEnglish = await getIsEnglish()
    await expect(adminH1).toHaveText(nowEnglish ? 'Admin Panel' : 'Panel Admin')

    // Assert filters/header labels in products section
    const productsHeader = page.getByRole('heading', { level: 2, name: nowEnglish ? 'Products' : 'Productos' })
    await expect(productsHeader).toBeVisible()
    // Dropdown options: sort
    const sortSelect = page.locator('select').filter({ hasText: nowEnglish ? 'Newest' : 'Más nuevos' }).first()
    await expect(sortSelect).toBeVisible()
    await expect(sortSelect).toContainText(nowEnglish ? 'Newest' : 'Más nuevos')
    await expect(sortSelect).toContainText(nowEnglish ? 'Price ascending' : 'Precio ascendente')
    await expect(sortSelect).toContainText(nowEnglish ? 'Price descending' : 'Precio descendente')

    // Pagination controls
    await expect(page.getByRole('button', { name: nowEnglish ? 'Previous' : 'Anterior' })).toBeVisible()
    await expect(page.getByRole('button', { name: nowEnglish ? 'Next' : 'Siguiente' })).toBeVisible()
    await expect(page.getByText(nowEnglish ? 'Page' : 'Página')).toBeVisible()
  })
})