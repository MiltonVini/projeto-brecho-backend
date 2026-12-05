import { describe, it, expect, beforeAll } from 'vitest'
import { randomUUID } from 'node:crypto'
import { sign } from 'jsonwebtoken'
import { env } from '@/env'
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

// campos obrigatorios do corpo de cada POST do contrato; renomear um quebra o frontend
const contractBodies = [
  { url: '/users', fields: ['email', 'name', 'password'] },
  { url: '/authenticate', fields: ['email', 'password'] },
  { url: '/clients', fields: ['email', 'instagram_name', 'name'] },
  { url: '/products', fields: ['cost', 'description', 'price', 'stock_type'] },
  { url: '/bags', fields: ['client_id'] },
  { url: '/bags/products', fields: ['client_id', 'product_list'] },
  { url: '/sales', fields: ['bag_id', 'client_id', 'product_list'] },
]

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

  it('requires the contract body fields on every POST route', async () => {
    const token = sign({}, env.JWT_SECRET, { subject: randomUUID() })

    for (const route of contractBodies) {
      const response = await app.inject({
        method: 'POST',
        url: route.url,
        headers: { authorization: `Bearer ${token}` },
        payload: {},
      })

      const body = response.json()
      const fields = Object.keys(body.issues ?? {})
        .filter((key) => key !== '_errors')
        .sort()

      expect({ url: route.url, status: response.statusCode, fields }).toEqual({
        url: route.url,
        status: 400,
        fields: route.fields,
      })
    }
  })
})
