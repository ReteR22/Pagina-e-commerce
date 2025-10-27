import { test, expect } from '@playwright/test'

test.describe('i18n Admin modal (image preview quick help)', () => {
  test('modal help texts switch with lang toggle', async ({ page }) => {
    // Navegar al home para ubicar el toggle de idioma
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

    // Mostrar sección de imágenes del servidor (si existe)
    const imagesToggle = page.getByTestId('server-images-toggle')
    await imagesToggle.click()

    // Intentar abrir el modal desde imágenes del servidor; si no hay, usar fallback con imagesInput
    let opened = false
    const serverThumbs = page.getByTestId('server-image-thumb')
    const serverCount = await serverThumbs.count()
    if (serverCount > 0) {
      await serverThumbs.first().click()
      opened = true
    }

    if (!opened) {
      // Fallback: escribir una URL en el campo imagesInput y abrir preview
      const imagesInput = page.locator('input[name="imagesInput"]')
      await imagesInput.fill('https://via.placeholder.com/300')
      const editorThumb = page.getByTestId('editor-image-thumb').first()
      await expect(editorThumb).toBeVisible()
      await editorThumb.click()
      opened = true
    }

    // Verificar que el modal está abierto
    const modal = page.getByTestId('modal')
    await expect(modal).toBeVisible()

    // Mostrar ayuda rápida del modal
    await page.getByTestId('modal-help-toggle').click()

    const help = page.getByTestId('modal-help-content')
    await expect(help).toBeVisible()

    // Verificar textos según idioma actual y luego alternar
    const isEnglishStart = await getIsEnglish()
    await expect(help).toContainText(isEnglishStart ? 'Quick help' : 'Ayuda rápida')
    await expect(help).toContainText(isEnglishStart ? 'Esc: close the modal' : 'Esc: cerrar el modal')
    await expect(help).toContainText(isEnglishStart ? '← →: navigate between images' : '← →: navegar entre imágenes')

    // Botón de cierre en idioma correcto
    await expect(modal.getByRole('button', { name: isEnglishStart ? 'Close' : 'Cerrar' })).toBeVisible()

    // Cerrar modal para poder alternar idioma
    await modal.getByRole('button', { name: isEnglishStart ? 'Close' : 'Cerrar' }).click()

    // Alternar idioma y reabrir el modal
    await toggle.click()
    const nowEnglish = await getIsEnglish()

    // Reabrir preview
    const reopenedThumb = (await serverThumbs.count()) > 0 ? serverThumbs.first() : page.getByTestId('editor-image-thumb').first()
    await reopenedThumb.click()

    // Mostrar ayuda y verificar textos actualizados
    const helpAfter = page.getByTestId('modal-help-content')
    if ((await helpAfter.count()) === 0) {
      await page.getByTestId('modal-help-toggle').click()
    }
    await expect(helpAfter).toBeVisible()
    await expect(helpAfter).toContainText(nowEnglish ? 'Quick help' : 'Ayuda rápida')
    await expect(helpAfter).toContainText(nowEnglish ? 'Esc: close the modal' : 'Esc: cerrar el modal')
    await expect(helpAfter).toContainText(nowEnglish ? '← →: navigate between images' : '← →: navegar entre imágenes')
    await expect(page.getByTestId('modal').getByRole('button', { name: nowEnglish ? 'Close' : 'Cerrar' })).toBeVisible()
  })
})