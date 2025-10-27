import { test, expect } from '@playwright/test'

test.describe('i18n Admin uploads & grid actions', () => {
  test('Acciones del grid y hint de upload cambian con idioma', async ({ page }) => {
    // Detectar idioma actual desde el home
    await page.goto('http://localhost:5173/')
    const toggle = page.getByTestId('lang-toggle')
    const getIsEnglish = async () => (await toggle.textContent())?.trim().toUpperCase() === 'EN'
    const isEnglishStart = await getIsEnglish()

    // Autenticación ADMIN
    const resp = await page.request.post('http://localhost:4000/api/auth/login', {
      data: { email: 'admin@admin.com', password: 'loko22' },
    })
    expect(resp.ok()).toBeTruthy()
    const json = await resp.json()
    await page.addInitScript(([token]) => localStorage.setItem('token', token), [json.token])
    // Forzar éxito de clipboard en entorno de prueba para validar el toast i18n
    await page.addInitScript(() => {
      try {
        // @ts-ignore
        navigator.clipboard.writeText = async () => {}
      } catch {}
    })

    // Navegar a Admin
    await page.goto('http://localhost:5173/admin')

    // Agregar una imagen al formulario vía URL (data URL mínima)
    const addUrlPlaceholder = isEnglishStart ? 'Add image URL' : 'Agregar URL de imagen'
    const dataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9URHoLkAAAAASUVORK5CYII='
    await page.locator(`input[placeholder="${addUrlPlaceholder}"]`).fill(dataUrl)
    await page.getByRole('button', { name: isEnglishStart ? 'Add' : 'Agregar' }).click()

    // Verificar ítem en el grid
    const firstItem = page.locator('[data-testid="editor-image-item"]').first()
    await expect(firstItem).toBeVisible()

    // Copiar URL desde el grid y validar toast i18n (usa aria-label de copy_url_image)
    const copyAria = isEnglishStart ? 'Copy image URL' : 'Copiar URL de la imagen'
    await firstItem.getByRole('button', { name: copyAria }).click()
    const copiedToast = isEnglishStart ? 'URL copied to clipboard' : 'URL copiada al portapapeles'
    await expect(page.locator('[aria-live="polite"].sr-only')).toHaveText(copiedToast)

    // Establecer imagen como principal (aceptar diálogo) y validar toast i18n (usa aria-label de set_principal)
    page.once('dialog', (d) => d.accept())
    const setPrincipalAria = isEnglishStart ? 'Set this image as primary' : 'Establecer esta imagen como principal'
    await firstItem.getByRole('button', { name: setPrincipalAria }).click()
    const principalToast = isEnglishStart ? 'Image set as primary' : 'Imagen establecida como principal'
    await expect(page.locator('[aria-live="polite"].sr-only')).toHaveText(principalToast)

    // Hint de upload al servidor
    const uploadHintText = isEnglishStart
      ? 'or upload to the server for public URLs'
      : 'o sube al servidor para URLs públicas'
    await expect(page.getByText(uploadHintText)).toBeVisible()

    // Subir archivo al servidor y validar toast i18n
    const serverFileInput = page.locator('input[type="file"]').last()
    const initialCount = await page.locator('[data-testid="editor-image-item"]').count()
    const buffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAtS9tQ8AAAAASUVORK5CYII=',
      'base64'
    )
    await serverFileInput.setInputFiles({ name: 'tiny.png', mimeType: 'image/png', buffer })
    await expect(page.locator('[data-testid="editor-image-item"]')).toHaveCount(initialCount + 1)

    // Cambiar idioma
    await toggle.click()
    const nowEnglish = await getIsEnglish()

    // Revalidar labels de botones del grid y hint
    await expect(firstItem.getByRole('button', { name: nowEnglish ? 'Copy image URL' : 'Copiar URL de la imagen' })).toBeVisible()
    await expect(firstItem.getByRole('button', { name: nowEnglish ? 'Set this image as primary' : 'Establecer esta imagen como principal' })).toBeVisible()
    const newUploadHintText = nowEnglish
      ? 'or upload to the server for public URLs'
      : 'o sube al servidor para URLs públicas'
    await expect(page.getByText(newUploadHintText)).toBeVisible()

    // Copiar URL nuevamente para ver toast en idioma actual
    const newCopiedToast = nowEnglish ? 'URL copied to clipboard' : 'URL copiada al portapapeles'
    await firstItem.getByRole('button', { name: nowEnglish ? 'Copy image URL' : 'Copiar URL de la imagen' }).click()
    await expect(page.locator('[aria-live="polite"].sr-only')).toHaveText(newCopiedToast)
  })
})