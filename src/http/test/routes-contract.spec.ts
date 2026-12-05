import { describe, it, expect, beforeAll } from 'vitest'
import { app } from '@/app'

// rotas de .claude/rules/api-contract.md; o frontend depende de cada uma
const contractRoutes = [
  { method: 'POST', url: '/users' },
  { method: 'POST', url: '/authenticate' },
  { method: 'GET', url: '/verify-token' },
  { method: 'GET', url: '/clients' },
  { method: 'GET', url: '/clients/:id' },
  { method: 'GET', url: '/clients/:client_id/active-bag' },
  { method: 'POST', url: '/clients' },
  { method: 'GET', url: '/products' },
  { method: 'GET', url: '/products/:id' },
  { method: 'POST', url: '/products' },
  { method: 'GET', url: '/bags' },
  { method: 'GET', url: '/bags/:bag_id' },
  { method: 'POST', url: '/bags' },
  { method: 'POST', url: '/bags/products' },
  { method: 'PATCH', url: '/bags/:bag_id' },
  { method: 'GET', url: '/sales/:bag_id' },
  { method: 'POST', url: '/sales' },
] as const

describe('api contract routes', () => {
  beforeAll(async () => {
    await app.ready()
  })

  it('registers every route of the api contract', () => {
    const missing = contractRoutes.filter(
      (route) => !app.hasRoute({ method: route.method, url: route.url }),
    )

    expect(missing).toEqual([])
  })
})
