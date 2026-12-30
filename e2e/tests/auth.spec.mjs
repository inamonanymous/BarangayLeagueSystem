import { test, expect } from '@playwright/test'
import { Login } from '../components/Login.mjs'
import { Navigation } from '../components/Navigation.mjs'

test('AUTH-01 positive: admin login and logout', async ({ page }) => {
  await new Login(page).signIn()
  await expect(page.getByText('Signed in as e2e_admin with role Administrator.')).toBeVisible()
  await page.getByRole('button', { name: 'Logout' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/')
  await expect(page.getByText('No active session yet.')).toBeVisible()
})

test('AUTH-02 negative: incorrect credentials do not authenticate', async ({ page }) => {
  await new Login(page).signIn('e2e_admin', 'wrong-password')
  await expect(page.getByText('Login failed. Please check your credentials.')).toBeVisible()
  await page.goto('/')
  await expect(page.getByText('No active session yet.')).toBeVisible()
})

test('AUTH-03 negative: viewer cannot manage users or players', async ({ page }) => {
  await new Login(page).signIn('e2e_viewer')
  const nav = new Navigation(page)
  await expect(nav.nav.getByText('e2e_viewer')).toBeVisible()
  await expect(nav.nav.getByRole('link', { name: 'Add user' })).toHaveCount(0)
  await page.goto('/users/new')
  await expect(page.getByRole('alert')).toHaveText('Only administrators can add users.')
  await page.goto('/players')
  await expect(page.getByRole('alert')).toContainText('Only Administrators')
})

test('AUTH-04 negative: logged-out user cannot create users via API', async ({ request }) => {
  const response = await request.post('/api/v1/users/', {
    data: { username: 'forbidden', password: 'password-123', role: 'Viewer' },
  })
  expect(response.status()).toBe(401)
})

test('NAV-01 positive: mobile menu opens and navigates to seasons', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await expect(page.getByRole('button', { name: 'Close navigation' })).toHaveAttribute('aria-expanded', 'true')
  await new Navigation(page).open('Seasons')
  await expect(page).toHaveURL(/\/seasons$/)
  await expect(page.getByRole('button', { name: 'Open navigation' })).toHaveAttribute('aria-expanded', 'false')
})
