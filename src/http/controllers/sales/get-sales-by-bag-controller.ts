import { PrismaSalesRepository } from '@/repositories/prisma/sales-repository'
import { PrismaBagRepository } from '@/repositories/prisma/bag-repository'
import { BagNotFoundError } from '@/use-cases/errors/bag-not-found-error'
import { GetSalesByBagUseCase } from '@/use-cases/get-sales-by-bag-use-case'
import { FastifyReply, FastifyRequest } from 'fastify'
import JSONbig from 'json-bigint'

import { z } from 'zod'

export async function getSalesByBagController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const insertSalesBodySchema = z.object({
    bag_id: z.string(),
  })

  const { bag_id } = insertSalesBodySchema.parse(request.params)

  try {
    const salesRepository = new PrismaSalesRepository()
    const bagRepository = new PrismaBagRepository()
    const getSalesByBagUseCase = new GetSalesByBagUseCase(
      salesRepository,
      bagRepository,
    )

    const sales = await getSalesByBagUseCase.execute({
      bag_id,
      user_id: request.user_id,
    })

    return reply.status(200).send(JSONbig.stringify(sales))
  } catch (error) {
    if (error instanceof BagNotFoundError) {
      return reply.status(404).send({ message: error.message })
    }

    throw error
  }
}
