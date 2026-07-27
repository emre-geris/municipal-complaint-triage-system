import { expect, test } from '@playwright/test'

// Critical-path smoke tests against the running stack (frontend + backend with
// seed data, Ollama off). They read seeded demo data and never mutate it.

test('landing page renders the brand', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Şehir Masası')
  await expect(page.getByText('Şehir Masası').first()).toBeVisible()
})

test('unauthenticated staff console redirects to the staff login', async ({ page }) => {
  await page.goto('/personel')
  await expect(page).toHaveURL(/\/personel\/giris$/)
})

test('tracking a seeded reference shows the masked complaint', async ({ page }) => {
  await page.goto('/sorgula')
  await page.locator('#trk-input').fill('SKT-2026-0188')
  await page.getByRole('button', { name: 'Sorgula' }).click()
  // The public surface shows the reference and the PII-masked text (never raw).
  // The reference renders in both the result pill and the detail card, so scope
  // to the first match.
  await expect(page.getByText('ŞKT-2026-0188').first()).toBeVisible()
  await expect(page.getByText(/ana su borusu patladı/i).first()).toBeVisible()
})

test('tracking an unknown reference shows a not-found message', async ({ page }) => {
  await page.goto('/sorgula')
  await page.locator('#trk-input').fill('2026-9999')
  await page.getByRole('button', { name: 'Sorgula' }).click()
  await expect(page.getByText(/bulunamadı/i)).toBeVisible()
})

test('citizen can log in with the demo account', async ({ page }) => {
  await page.goto('/giris')
  await page.locator('input[name="identifier"]').fill('vatandas@demo.tr')
  await page.locator('input[name="password"]').fill('SehirMasasi1!')
  // "Giriş Yap" also substring-matches the e-Devlet button; target the submit.
  await page.getByRole('button', { name: 'Giriş Yap', exact: true }).click()
  // Successful login lands on the complaint form (the default post-login route)
  await expect(page).toHaveURL(/\/sikayet-bildir$/)
})
