import { PrismaBagRepository } from '@/repositories/prisma/bag-repository'
import { GetBagDetailsUseCase } from '@/use-cases/get-bag-details-use-case'
import { BagNotFoundError } from '@/use-cases/errors/bag-not-found-error'
import { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'

export async function getBagDetailsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const bagRepository = new PrismaBagRepository()
  const getUserBagUseCase = new GetBagDetailsUseCase(bagRepository)

  const getUserBagParamsSchema = z.object({
    bag_id: z.string(),
  })

  const { bag_id } = getUserBagParamsSchema.parse(request.params)

  try {
    const bag = await getUserBagUseCase.execute({
      id: bag_id,
      user_id: request.user_id,
    })

    return reply.status(200).send(bag)
  } catch (error) {
    if (error instanceof BagNotFoundError) {
      return reply.status(404).send({ message: error.message })
    }

    throw error
  }
}
