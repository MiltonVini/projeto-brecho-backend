import { PrismaClientRepository } from '@/repositories/prisma/client-repository'
import { PrismaBagRepository } from '@/repositories/prisma/bag-repository'
import { DeleteClientUseCase } from '@/use-cases/delete-client-use-case'
import { ClientNotFoundError } from '@/use-cases/errors/client-not-found-error'
import { ClientHasActiveBagError } from '@/use-cases/errors/client-has-active-bag-error'
import { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'

export async function deleteClient(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const deleteClientParamsSchema = z.object({
    id: z.string(),
  })

  const { id } = deleteClientParamsSchema.parse(request.params)

  try {
    const clientRepository = new PrismaClientRepository()
    const bagRepository = new PrismaBagRepository()
    const deleteClientUseCase = new DeleteClientUseCase(
      clientRepository,
      bagRepository,
    )

    await deleteClientUseCase.execute({ id, user_id: request.user_id })

    return reply.status(204).send()
  } catch (error) {
    if (error instanceof ClientNotFoundError) {
      return reply.status(404).send({ message: error.message })
    }

    if (error instanceof ClientHasActiveBagError) {
      return reply.status(409).send({ message: error.message })
    }

    throw error
  }
}
