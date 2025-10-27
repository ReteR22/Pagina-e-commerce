import { test, expect } from '@playwright/test'

// Prueba i18n para Products: chips y etiquetas de filtros
test.describe('i18n Products chips and labels', () => {
  test('filter chips and labels switch with lang toggle', async ({ page }) => {
    // Ir directamente a /products
    await page.goto('/products')

    // Tomar idioma actual por el título
    const h1 = page.locator('h1')
    await expect(h1).toBeVisible()
    const nowEnglish = (await h1.textContent())?.trim() === 'Products'

    // Aplicar filtros para generar chips: search, category, order
    await page.getByRole('textbox').first().fill('pro')

    // Seleccionar una categoría si hay
    const categorySelect = page.locator('select').filter({ hasText: nowEnglish ? 'All categories' : 'Todas las categorías' }).first()
    await expect(categorySelect).toBeVisible()
    // Si hay opciones de categorías, seleccionamos la primera no vacía
    const catOptions = categorySelect.locator('option')
    const catCount = await catOptions.count()
    if (catCount > 1) {
      // índice 1 debería ser la primera categoría real
      await categorySelect.selectOption({ index: 1 })
    }

    // Cambiar sort para crear chip de orden
    const sortSelect = page.locator('select').filter({ hasText: nowEnglish ? 'Newest' : 'Más nuevos' }).first()
    await expect(sortSelect).toBeVisible()
    await sortSelect.selectOption('price_asc')

    // Clic en Buscar para aplicar
    await page.getByRole('button', { name: nowEnglish ? 'Search' : 'Buscar', exact: true }).click()

    // Verificar chips renderizados con textos i18n
    const chipsContainer = page.locator('div.mb-4.flex.flex-wrap.gap-2')
    await expect(chipsContainer).toBeVisible()
    await expect(chipsContainer).toContainText(nowEnglish ? 'Search' : 'Buscar')
    await expect(chipsContainer).toContainText(nowEnglish ? 'Order' : 'Orden')
    // Categoría sólo si seleccionamos alguna
    if (catCount > 1) {
      await expect(chipsContainer).toContainText(nowEnglish ? 'Category' : 'Categoría')
    }

    // Cambiar idioma y verificar textos actualizados
    await page.getByTestId('lang-toggle').click()

    const afterEnglish = !nowEnglish
    await expect(h1).toHaveText(afterEnglish ? 'Products' : 'Productos')

    // Select de orden muestra las etiquetas traducidas
    const sortSelectAfter = page.locator('select').filter({ hasText: afterEnglish ? 'Newest' : 'Más nuevos' }).first()
    await expect(sortSelectAfter).toContainText(afterEnglish ? 'Price ascending' : 'Precio ascendente')
    await expect(sortSelectAfter).toContainText(afterEnglish ? 'Price descending' : 'Precio descendente')

    // Chips muestran las etiquetas traducidas
    await expect(chipsContainer).toContainText(afterEnglish ? 'Search' : 'Buscar')
    await expect(chipsContainer).toContainText(afterEnglish ? 'Order' : 'Orden')
    if (catCount > 1) {
      await expect(chipsContainer).toContainText(afterEnglish ? 'Category' : 'Categoría')
    }

    // Paginación
    await expect(page.getByRole('button', { name: afterEnglish ? 'Previous' : 'Anterior' })).toBeVisible()
    await expect(page.getByRole('button', { name: afterEnglish ? 'Next' : 'Siguiente' })).toBeVisible()
    await expect(page.getByText(afterEnglish ? 'Page' : 'Página')).toBeVisible()
  })
})