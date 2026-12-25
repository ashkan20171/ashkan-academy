import { test, expect } from '@playwright/test'

test('public academy shell loads', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Ashkan Academy/i)
  await expect(page.locator('#app')).toBeVisible()
})

test('API health endpoint is reachable through the frontend proxy', async ({ request }) => {
  const response = await request.get('/api/health')
  expect(response.ok()).toBeTruthy()
  const body = await response.json()
  expect(body.status).toBe('ok')
  expect(body.database).toBe('sqlite')
})

test('OpenAPI document is served and versioned', async ({ request }) => {
  const response = await request.get('/api/openapi.json')
  expect(response.ok()).toBeTruthy()
  const body = await response.json()
  expect(body.openapi).toMatch(/^3\./)
  expect(body.paths).toBeTruthy()
})
