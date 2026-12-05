import { PrismaBagRepository } from '@/repositories/prisma/bag-repository'
import { UpdateDeliveredBag } from '@/use-cases/update-delivered-bag-use-case'
import { BagNotFoundError } from '@/use-cases/errors/bag-not-found-error'
import { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'

export async function updateDeliveredBagController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const updateDeliveredBagParamsSchema = z.object({
    bag_id: z.string(),
  })

  const { bag_id } = updateDeliveredBagParamsSchema.parse(request.params)

  try {
    const bagRepository = new PrismaBagRepository()
    const updateToDeliveredUseCase = new UpdateDeliveredBag(bagRepository)

    const updatedBag = await updateToDeliveredUseCase.execute({
      id: bag_id,
      user_id: request.user_id,
    })

    return reply.status(200).send(updatedBag)
  } catch (error) {
    if (error instanceof BagNotFoundError) {
      return reply.status(404).send({ message: error.message })
    }

    throw error
  }
}
