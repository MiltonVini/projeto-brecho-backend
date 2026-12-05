import { PrismaBagRepository } from '@/repositories/prisma/bag-repository'
import { PrismaClientRepository } from '@/repositories/prisma/client-repository'
import { ClientNotFoundError } from '@/use-cases/errors/client-not-found-error'
import { GetActiveClientBagUseCase } from '@/use-cases/get-client-active-bag-use-case'
import { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'

export async function getClientActiveBagController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const getClientActiveBagsParamsSchema = z.object({
    client_id: z.string(),
  })

  const { client_id } = getClientActiveBagsParamsSchema.parse(request.params)

  const bagsRepository = new PrismaBagRepository()
  const clientRepository = new PrismaClientRepository()
  const useCase = new GetActiveClientBagUseCase(
    bagsRepository,
    clientRepository,
  )

  try {
    const bag = await useCase.execute({
      client_id,
      user_id: request.user_id,
    })

    return reply.status(200).send(bag)
  } catch (error) {
    if (error instanceof ClientNotFoundError) {
      return reply.status(404).send({ message: error.message })
    }

    throw error
  }
}
