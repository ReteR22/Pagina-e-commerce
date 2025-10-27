import { test, expect } from '@playwright/test'

test.describe('i18n Admin product form', () => {
  test('Form labels, placeholders y validaciones cambian con el idioma', async ({ page }) => {
    // Ir al home para obtener el toggle de idioma
    await page.goto('http://localhost:5173/')
    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'

    // Autenticación vía API para sesión de ADMIN
    const resp = await page.request.post('http://localhost:4000/api/auth/login', {
      data: { email: 'admin@admin.com', password: 'loko22' },
    })
    expect(resp.ok()).toBeTruthy()
    const json = await resp.json()
    await page.addInitScript(([token]) => localStorage.setItem('token', token), [json.token])

    // Ir al Admin
    await page.goto('http://localhost:5173/admin')
    const isEnglishStart = await getIsEnglish()

    // Labels del formulario
    const titleLabel = page.locator('label').filter({ hasText: isEnglishStart ? 'Title' : 'Título' }).first()
    await expect(titleLabel).toBeVisible()
    const descriptionLabel = page.locator('label').filter({ hasText: isEnglishStart ? 'Description' : 'Descripción' }).first()
    await expect(descriptionLabel).toBeVisible()
    const priceLabel = page.locator('label').filter({ hasText: isEnglishStart ? 'Price' : 'Precio' }).first()
    await expect(priceLabel).toBeVisible()
    const stockLabel = page.locator('label').filter({ hasText: 'Stock' }).first() // Igual en ambos idiomas
    await expect(stockLabel).toBeVisible()
    const imagesLabel = page.locator('label').filter({ hasText: isEnglishStart ? 'Images (URLs separated by comma)' : 'Imágenes (URLs separadas por coma)' }).first()
    await expect(imagesLabel).toBeVisible()

    // Placeholders
    const titleInput = page.locator('input[name="title"]')
    await expect(titleInput).toHaveAttribute('placeholder', isEnglishStart ? 'Product name' : 'Nombre del producto')
    const descriptionInput = page.locator('textarea[name="description"]')
    await expect(descriptionInput).toHaveAttribute('placeholder', isEnglishStart ? 'Short description' : 'Descripción breve')
    const imagesInput = page.locator('input[name="imagesInput"]')
    await expect(imagesInput).toHaveAttribute('placeholder', 'https://..., https://...') // Igual en ambos idiomas

    // Validación: enviar con título vacío
    const submitBtn = page.locator('button[type="submit"]')
    await submitBtn.click()
    // Error específico de título
    await expect(page.locator('input[name="title"] + div')).toHaveText(isEnglishStart ? 'Required' : 'Requerido')

    // Validación: valores no negativos
    await page.locator('input[name="price"]').fill('-1')
    await page.locator('input[name="stock"]').fill('-1')
    await submitBtn.click()
    // Errores específicos de price y stock
    await expect(page.locator('input[name="price"] + div')).toHaveText(isEnglishStart ? 'Non-negative' : 'No negativo')
    await expect(page.locator('input[name="stock"] + div')).toHaveText(isEnglishStart ? 'Non-negative' : 'No negativo')

    // Cambiar idioma
    await toggle.click()
    const nowEnglish = await getIsEnglish()

    // Re-validar labels en el nuevo idioma
    await expect(page.locator('label').filter({ hasText: nowEnglish ? 'Title' : 'Título' }).first()).toBeVisible()
    await expect(page.locator('label').filter({ hasText: nowEnglish ? 'Description' : 'Descripción' }).first()).toBeVisible()
    await expect(page.locator('label').filter({ hasText: nowEnglish ? 'Price' : 'Precio' }).first()).toBeVisible()
    await expect(page.locator('label').filter({ hasText: 'Stock' }).first()).toBeVisible()
    await expect(page.locator('label').filter({ hasText: nowEnglish ? 'Images (URLs separated by comma)' : 'Imágenes (URLs separadas por coma)' }).first()).toBeVisible()

    // Re-validar placeholders
    await expect(titleInput).toHaveAttribute('placeholder', nowEnglish ? 'Product name' : 'Nombre del producto')
    await expect(descriptionInput).toHaveAttribute('placeholder', nowEnglish ? 'Short description' : 'Descripción breve')
    await expect(imagesInput).toHaveAttribute('placeholder', 'https://..., https://...')

    // Re-lanzar validaciones para ver textos en el nuevo idioma
    await submitBtn.click()
    await expect(page.locator('input[name="title"] + div')).toHaveText(nowEnglish ? 'Required' : 'Requerido')
    await page.locator('input[name="price"]').fill('-1')
    await page.locator('input[name="stock"]').fill('-1')
    await submitBtn.click()
    await expect(page.locator('input[name="price"] + div')).toHaveText(nowEnglish ? 'Non-negative' : 'No negativo')
    await expect(page.locator('input[name="stock"] + div')).toHaveText(nowEnglish ? 'Non-negative' : 'No negativo')
  })
})