import { test, expect } from '@playwright/test'
import { Login } from '../components/Login.mjs'

test('ERR-01 negative: season validation, server and network messages are preserved', async ({ page }) => {
  await new Login(page).signIn()
  await page.goto('/seasons')
  await page.getByLabel('Season name').fill('Error Test Season')
  await page.getByLabel('Year', { exact: true }).fill('2030')

  let failure = 'validation'
  await page.route('**/api/v1/seasons/', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    if (failure === 'network') return route.abort()
    const body = failure === 'validation'
      ? { message: 'General error', errors: { name: ['Specific validation error'] } }
      : { message: 'Server message', errors: { name: [] } }
    return route.fulfill({ status: 400, json: body })
  })

  await page.getByRole('button', { name: 'Create season' }).click()
  await expect(page.getByRole('alert')).toHaveText('Specific validation error')
  failure = 'server'
  await page.getByRole('button', { name: 'Create season' }).click()
  await expect(page.getByRole('alert')).toHaveText('Server message')
  failure = 'network'
  await page.getByRole('button', { name: 'Create season' }).click()
  await expect(page.getByRole('alert')).toHaveText('Could not complete the request.')
})

test('ERR-02 negative: legacy configuration error remains visible', async ({ page }) => {
  await new Login(page).signIn()
  await page.route('**/api/v1/seasons/999/configuration', (route) => route.fulfill({
    status: 200,
    json: { data: { sports: [{ name: 123, divisions: [] }] } },
  }))
  await page.goto('/seasons/999/configuration')
  await expect(page.getByRole('alert')).toContainText('The backend is using an older season configuration.', { timeout: 15000 })
})

test('ERR-03 negative: user creation keeps its server message preference', async ({ page }) => {
  await new Login(page).signIn()
  await page.goto('/users/new')
  await page.route('**/api/v1/users/', (route) => route.fulfill({
    status: 400,
    json: { message: 'User request rejected', errors: { username: ['Field error'] } },
  }))
  await page.getByLabel('Username').fill('error_user')
  await page.getByLabel('Temporary password').fill('password-123')
  await page.getByRole('button', { name: 'Create user' }).click()
  await expect(page.getByRole('alert')).toHaveText('User request rejected')
})
