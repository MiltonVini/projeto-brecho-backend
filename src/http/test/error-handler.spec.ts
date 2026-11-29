import { describe, it, expect, beforeEach } from 'vitest'
import fastify, { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { errorHandler } from '../error-handler'

let app: FastifyInstance

describe('errorHandler', () => {
  beforeEach(async () => {
    app = fastify()
    app.setErrorHandler(errorHandler)

    app.get('/unexpected', async () => {
      throw new Error('unexpected failure')
    })

    app.get('/validation', async () => {
      z.object({ client_id: z.string() }).parse({})
    })

    await app.ready()
  })

  it('responds 500 when the route throws an unexpected error', async () => {
    const response = await app.inject({ method: 'GET', url: '/unexpected' })

    expect(response.statusCode).toBe(500)
    expect(response.json()).toEqual({ message: 'Internal server error.' })
  })

  it('responds 400 with the issues when the route throws a ZodError', async () => {
    const response = await app.inject({ method: 'GET', url: '/validation' })

    expect(response.statusCode).toBe(400)
    expect(response.json().message).toBe('Validation error.')
    expect(response.json().issues.client_id).toBeDefined()
  })
})
