import { test, expect } from '@playwright/test'
import { Login } from '../components/Login.mjs'

test.beforeEach(async ({ page }) => {
  await new Login(page).signIn()
  await page.goto('/seasons')
  await expect(page.getByRole('heading', { name: 'Create season' })).toBeVisible()
})

test('SEASON-01 positive: create a season and visit each workspace section', async ({ page }) => {
  await page.getByLabel('Season name').fill('Browser Season')
  await page.getByLabel('Year', { exact: true }).fill('2031')
  await page.getByRole('button', { name: 'Create season' }).click()
  const row = page.getByRole('row').filter({ hasText: 'Browser Season' })
  await expect(row).toContainText('PLANNING')
  await row.getByRole('link', { name: 'Open season' }).click()
  await expect(page.getByRole('heading', { name: 'Browser Season' })).toBeVisible()
  for (const section of ['Setup', 'Teams & rosters', 'Schedule', 'Results', 'Standings']) {
    await page.getByRole('navigation', { name: 'Season sections' }).getByRole('link', { name: section, exact: true }).click()
    await expect(page.getByRole('navigation', { name: 'Season sections' }).getByRole('link', { name: section, exact: true })).toHaveAttribute('aria-current', 'page')
  }
})

test('SEASON-02 negative: invalid date ordering is rejected', async ({ page }) => {
  await page.getByLabel('Season name').fill('Invalid Dates')
  await page.getByLabel('Year', { exact: true }).fill('2032')
  await page.getByLabel('Registration starts').fill('2032-03-10')
  await page.getByLabel('Registration ends').fill('2032-03-01')
  await page.getByRole('button', { name: 'Create season' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: 'Invalid Dates' })).toHaveCount(0)
})

test('SEASON-03 boundary: zero year is blocked', async ({ page }) => {
  await page.getByLabel('Season name').fill('Zero Year')
  await page.getByLabel('Year', { exact: true }).fill('0')
  await page.getByRole('button', { name: 'Create season' }).click()
  expect(await page.getByLabel('Year', { exact: true }).evaluate((input) => input.validity.rangeUnderflow)).toBe(true)
})

test('SEASON-04 positive: update voter rule and archive a planning season', async ({ page }) => {
  await page.getByLabel('Season name').fill('Archive Season')
  await page.getByLabel('Year', { exact: true }).fill('2033')
  await page.getByRole('button', { name: 'Create season' }).click()
  const row = page.getByRole('row').filter({ hasText: 'Archive Season' })
  await row.getByLabel('Required for adults').click()
  await expect(row.getByLabel('Required for adults')).toBeChecked()
  await row.getByRole('button', { name: 'Archive', exact: true }).click()
  await expect(row).toContainText('ARCHIVED')
  await expect(row).toContainText('Required for adults')
})
