import 'fastify'

declare module 'fastify' {
  interface FastifyRequest {
    // tenant da requisicao, preenchido pelo ensureAuthenticated a partir do sub do JWT
    user_id: string
  }
}
