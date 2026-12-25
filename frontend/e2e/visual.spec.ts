import { expect, test, type Page } from '@playwright/test'

// Screens to capture: a name for the file and the route.
const screens = [
  { name: 'dashboard', path: '/' },
  { name: 'employees', path: '/employees' },
  { name: 'employee-details', path: '/employees/5' },
  { name: 'employee-new', path: '/employees/new' },
  { name: 'employee-edit', path: '/employees/5/edit' },
  { name: 'departments', path: '/departments' },
  { name: 'department-new', path: '/departments/new' },
]

const FIRST_NAMES = ['Ana', 'Ben', 'Chloe', 'Dev', 'Elena', 'Femi', 'Grace', 'Hiro', 'Isla', 'Jonas', 'Kofi', 'Lena', 'Mateo']
const LAST_NAMES = ['Silva', 'Okafor', 'Meyer', 'Patel', 'Rossi', 'Nakamura', 'Haddad', 'Larsen', 'Costa', 'Singh']
const TITLES = ['Software Engineer', 'Product Designer', 'Account Executive', 'HR Partner', 'Financial Analyst', 'Support Lead']
const DEPARTMENTS = [
  { id: 1, name: 'Engineering', description: 'Builds and runs the product', employeeCount: 12 },
  { id: 2, name: 'Sales', description: 'Brings in new customers', employeeCount: 8 },
  { id: 3, name: 'Design', description: 'Research and product design', employeeCount: 5 },
  { id: 4, name: 'Human Resources', description: 'Hiring, onboarding and culture', employeeCount: 4 },
  { id: 5, name: 'Finance', description: null, employeeCount: 3 },
  { id: 6, name: 'Legal', description: 'Contracts and compliance', employeeCount: 0 },
]

function isoDaysAgo(days: number): string {
  const date = new Date(Date.now() - days * 86_400_000)
  return date.toISOString().slice(0, 10)
}

const employees = Array.from({ length: 28 }, (_, index) => {
  const first = FIRST_NAMES[index % FIRST_NAMES.length]
  const last = LAST_NAMES[index % LAST_NAMES.length]
  const department = DEPARTMENTS[index % 5]
  return {
    id: index + 1,
    firstName: first,
    lastName: last,
    email: `${first}.${last}@example.com`.toLowerCase(),
    phone: '+44 20 7946 0' + String(100 + index),
    jobTitle: TITLES[index % TITLES.length],
    department: { id: department.id, name: department.name },
    manager: index === 4 ? { id: 1, firstName: 'Ana', lastName: 'Silva' } : null,
    hireDate: isoDaysAgo(3 + index * 17),
    salary: 52000 + index * 1800,
    status: index % 9 === 8 ? 'INACTIVE' : 'ACTIVE',
  }
})

const months = Array.from({ length: 12 }, (_, i) => {
  const date = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - (11 - i), 1))
  const hires = [2, 1, 3, 0, 2, 4, 1, 2, 3, 2, 1, 3][i]
  return { month: date.toISOString().slice(0, 7), hires, headcount: 4 + [2, 3, 6, 6, 8, 12, 13, 15, 18, 20, 21, 24][i] }
})

// Realistic sample answers for each API the screens call, keyed by path (query strings are ignored).
const fixtures: Record<string, unknown> = {
  '/api/dashboard': {
    employeesPerDepartment: DEPARTMENTS.map((d) => ({ departmentId: d.id, name: d.name, count: d.employeeCount })),
    newHiresThisMonth: 3,
    activeCount: 24,
    inactiveCount: 4,
    headcountPerMonth: months,
  },
  '/api/employees': { items: employees.slice(0, 20), page: 0, size: 20, totalItems: employees.length, totalPages: 2 },
  '/api/employees/5': employees[4],
  '/api/departments': DEPARTMENTS,
  '/api/departments/1': DEPARTMENTS[0],
}

const sizes = [
  { suffix: 'desktop', width: 1440, height: 900 },
  { suffix: 'mobile', width: 375, height: 812 },
]

async function answerApi(page: Page, empty: boolean) {
  // Only the real API: the dev server also serves source files such as /src/api/client.ts.
  await page.route((url) => url.pathname.startsWith('/api/'), async (route) => {
    const path = new URL(route.request().url()).pathname
    const body = fixtures[path]
    if (route.request().method() !== 'GET') return route.fulfill({ status: 204 })
    if (body === undefined) return route.fulfill({ status: 404, json: { status: 404, message: 'No fixture for ' + path } })
    return route.fulfill({ json: empty ? emptyOf(path, body) : body })
  })
}

// The same shape with nothing in it, for the empty-state screenshots.
function emptyOf(path: string, body: unknown): unknown {
  if (Array.isArray(body)) return []
  if (path === '/api/dashboard') {
    return { employeesPerDepartment: [], newHiresThisMonth: 0, activeCount: 0, inactiveCount: 0, headcountPerMonth: [] }
  }
  if (body && typeof body === 'object' && 'items' in body) return { ...body, items: [], totalItems: 0, totalPages: 0 }
  return body
}

for (const screen of screens) {
  for (const size of sizes) {
    test(`${screen.name} ${size.suffix}`, async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height })
      await answerApi(page, false)
      await page.goto(screen.path)
      await page.waitForLoadState('networkidle')
      await expect(page.locator('h1').first()).toBeVisible()
      await page.waitForTimeout(1800) // let chart animations finish
      await page.screenshot({ path: `../.screenshots/${screen.name}-${size.suffix}.png`, fullPage: true })
    })
  }
}

// Empty states for the list-like screens, and the "no matches" state of the employee list.
for (const screen of screens.filter((s) => ['dashboard', 'employees', 'departments'].includes(s.name))) {
  test(`${screen.name} empty`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await answerApi(page, true)
    await page.goto(screen.path)
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: `../.screenshots/${screen.name}-empty-desktop.png`, fullPage: true })
  })
}

test('employees no matches', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await answerApi(page, true)
  await page.goto('/employees?search=zzz')
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('link', { name: 'Clear filters' })).toBeVisible()
  await page.screenshot({ path: '../.screenshots/employees-no-matches-desktop.png', fullPage: true })
})

test('employee row menu', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await answerApi(page, false)
  await page.goto('/employees')
  await page.getByRole('button', { name: /Actions for/ }).first().click()
  await page.screenshot({ path: '../.screenshots/employees-row-menu-desktop.png' })
})
