import { describe, it, expect, beforeEach } from 'vitest'
import fastify, { FastifyInstance } from 'fastify'
import { sign } from 'jsonwebtoken'
import { randomUUID } from 'node:crypto'
import { env } from '@/env'
import { ensureAuthenticated } from '../ensure-authenticated'

let app: FastifyInstance

describe('ensureAuthenticated', () => {
  beforeEach(async () => {
    app = fastify()

    app.register(async (protectedRoutes) => {
      protectedRoutes.addHook('preHandler', ensureAuthenticated)

      protectedRoutes.post('/whoami', async (request) => {
        return { user_id: request.user_id }
      })
    })

    await app.ready()
  })

  it('takes user_id from the token sub ignoring body and query', async () => {
    const tokenUserId = randomUUID()
    const forgedUserId = randomUUID()
    const token = sign({ email: 'a@a.com' }, env.JWT_SECRET, {
      subject: tokenUserId,
    })

    const response = await app.inject({
      method: 'POST',
      url: `/whoami?user_id=${forgedUserId}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { user_id: forgedUserId },
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ user_id: tokenUserId })
  })

  it('responds 401 when the token has no sub', async () => {
    const token = sign({ email: 'a@a.com' }, env.JWT_SECRET)

    const response = await app.inject({
      method: 'POST',
      url: '/whoami',
      headers: { authorization: `Bearer ${token}` },
    })

    expect(response.statusCode).toBe(401)
    expect(response.json()).toEqual({ message: 'Invalid token' })
  })

  it('responds 401 when the authorization header is missing', async () => {
    const response = await app.inject({ method: 'POST', url: '/whoami' })

    expect(response.statusCode).toBe(401)
    expect(response.json()).toEqual({ message: 'Invalid token' })
  })

  it('responds 401 when the token signature is invalid', async () => {
    const token = sign({ email: 'a@a.com' }, 'another-secret', {
      subject: randomUUID(),
    })

    const response = await app.inject({
      method: 'POST',
      url: '/whoami',
      headers: { authorization: `Bearer ${token}` },
    })

    expect(response.statusCode).toBe(401)
    expect(response.json()).toEqual({ message: 'Invalid token' })
  })

  it('responds 401 when the token sub is not a non-empty string', async () => {
    for (const sub of [123, '']) {
      const token = sign({ email: 'a@a.com', sub }, env.JWT_SECRET)

      const response = await app.inject({
        method: 'POST',
        url: '/whoami',
        headers: { authorization: `Bearer ${token}` },
      })

      expect(response.statusCode).toBe(401)
      expect(response.json()).toEqual({ message: 'Invalid token' })
    }
  })
})
