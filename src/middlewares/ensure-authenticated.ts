import { FastifyReply, FastifyRequest, HookHandlerDoneFunction } from 'fastify'
import { verify } from 'jsonwebtoken'
import { env } from '@/env'

export function ensureAuthenticated(
  request: FastifyRequest,
  reply: FastifyReply,
  done: HookHandlerDoneFunction,
) {
  const authToken = request.headers.authorization

  if (!authToken) {
    return reply.status(401).send({
      message: 'Invalid token',
    })
  }

  const token = authToken.split(' ')[1]

  try {
    const payload = verify(token, env.JWT_SECRET)

    // o sub e o tenant da requisicao; sem ele nao ha loja para escopar os dados
    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'string' ||
      payload.sub === ''
    ) {
      return reply.status(401).send({
        message: 'Invalid token',
      })
    }

    request.user_id = payload.sub
    done()
  } catch (error) {
    return reply.status(401).send({
      message: 'Invalid token',
    })
  }
}
