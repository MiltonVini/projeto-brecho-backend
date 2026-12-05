import { PrismaClientRepository } from '@/repositories/prisma/client-repository'
import { ClientNotFoundError } from '@/use-cases/errors/client-not-found-error'
import { PrismaBagProductsRepository } from '@/repositories/prisma/bag-products-repository'
import { PrismaBagRepository } from '@/repositories/prisma/bag-repository'
import { PrismaProductRepository } from '@/repositories/prisma/products-repository'
import { InsertProductsInBagUseCase } from '@/use-cases/insert-products-bag'
import { ClientHasNoActiveBagError } from '@/use-cases/errors/client-has-no-active-bag-error'
import { ProductNotSold } from '@/use-cases/errors/product-not-sold-error'
import { ProductNotFoundError } from '@/use-cases/errors/product-not-found-error'
import { EmptyProductListError } from '@/use-cases/errors/empty-product-list-error'
import { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'

export async function insertProductsInBag(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const insertProductsBagBodySchema = z.object({
    client_id: z.string(),
    product_list: z.array(z.string()).min(1),
  })

  const data = insertProductsBagBodySchema.parse(request.body)

  try {
    const bagRepository = new PrismaBagRepository()
    const bagProductsRepository = new PrismaBagProductsRepository()
    const productRepository = new PrismaProductRepository()
    const clientRepository = new PrismaClientRepository()
    const inserProductsBagUseCase = new InsertProductsInBagUseCase(
      bagRepository,
      bagProductsRepository,
      productRepository,
      clientRepository,
    )

    await inserProductsBagUseCase.execute({
      ...data,
      user_id: request.user_id,
    })

    return reply.status(201).send()
  } catch (error) {
    if (error instanceof EmptyProductListError) {
      return reply.status(400).send({ message: error.message })
    }

    if (
      error instanceof ProductNotFoundError ||
      error instanceof ClientNotFoundError
    ) {
      return reply.status(404).send({
        message: error.message,
      })
    }

    if (
      error instanceof ClientHasNoActiveBagError ||
      error instanceof ProductNotSold
    ) {
      return reply.status(409).send({
        message: error.message,
      })
    }

    throw error
  }
}
