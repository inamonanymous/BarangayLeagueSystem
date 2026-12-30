import { test, expect } from '@playwright/test'
import { Login } from '../components/Login.mjs'

test.beforeEach(async ({ page }) => {
  await new Login(page).signIn()
  await page.goto('/users/new')
  await expect(page.getByRole('heading', { name: 'Add user' })).toBeVisible()
})

test('USER-01 positive: create a viewer and reject duplicate', async ({ page }) => {
  await page.getByLabel('Username').fill('browser_viewer')
  await page.getByLabel('Temporary password').fill('viewer-password-123')
  await page.getByLabel('Role').selectOption('Viewer')
  await page.getByRole('button', { name: 'Create user' }).click()
  await expect(page.getByRole('status')).toContainText('browser_viewer was created as Viewer')
  await page.getByLabel('Username').fill('browser_viewer')
  await page.getByLabel('Temporary password').fill('viewer-password-123')
  await page.getByRole('button', { name: 'Create user' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
})

test('USER-02 boundary: short username and password are blocked', async ({ page }) => {
  await page.getByLabel('Username').fill('ab')
  await page.getByLabel('Temporary password').fill('1234567')
  await page.getByRole('button', { name: 'Create user' }).click()
  expect(await page.getByLabel('Username').evaluate((input) => input.validity.tooShort)).toBe(true)
  expect(await page.getByLabel('Temporary password').evaluate((input) => input.validity.tooShort)).toBe(true)
  await expect(page.getByRole('status')).toHaveCount(0)
})

test('USER-03 boundary: minimum username and password lengths are accepted', async ({ page }) => {
  await page.getByLabel('Username').fill('abc')
  await page.getByLabel('Temporary password').fill('12345678')
  await page.getByLabel('Role').selectOption('Viewer')
  await page.getByRole('button', { name: 'Create user' }).click()
  await expect(page.getByRole('status')).toContainText('abc was created as Viewer')
})
