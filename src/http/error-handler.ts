import { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import { env } from '@/env'

export function errorHandler(
  error: FastifyError,
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  if (error instanceof ZodError) {
    return reply.status(400).send({
      message: 'Validation error.',
      issues: error.format(),
    })
  }

  if (env.NODE_ENV !== 'production') {
    console.error(error)
  }

  // SPEC_DEVIATION: STAB-01 pede apenas 500 para erro nao previsto
  // Reason: sem preservar o status 4xx do Fastify, um JSON malformado
  // (que ele lanca como 400) passaria a responder 500
  if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
    return reply.status(error.statusCode).send({ message: error.message })
  }

  // erro nao previsto: registra tambem em producao, senao o 500 some sem
  // rastro nos logs do Render
  // TODO: enviar para uma ferramenta externa (Sentry/DataDog/NewRelic)
  if (env.NODE_ENV === 'production') {
    console.error(error)
  }

  return reply.status(500).send({ message: 'Internal server error.' })
}
