import { PrismaClientRepository } from '@/repositories/prisma/client-repository'
import { PrismaBagRepository } from '@/repositories/prisma/bag-repository'
import { ClientNotFoundError } from '@/use-cases/errors/client-not-found-error'
import { BagNotFoundError } from '@/use-cases/errors/bag-not-found-error'
import { PrismaProductRepository } from '@/repositories/prisma/products-repository'
import { PrismaSalesRepository } from '@/repositories/prisma/sales-repository'
import { InsertSalesUseCase } from '@/use-cases/insert-sales-use-case'
import { ProductNotFoundError } from '@/use-cases/errors/product-not-found-error'
import { ProductAlreadySoldError } from '@/use-cases/errors/product-already-sold-error'
import { InsufficientStockError } from '@/use-cases/errors/insufficient-stock-error'
import { EmptyProductListError } from '@/use-cases/errors/empty-product-list-error'
import { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'

export async function insertSalesController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const insertSalesBodySchema = z.object({
    product_list: z.array(z.string()).min(1),
    client_id: z.string(),
    bag_id: z.string(),
  })

  const data = insertSalesBodySchema.parse(request.body)

  try {
    const productRepository = new PrismaProductRepository()
    const salesRepository = new PrismaSalesRepository()
    const clientRepository = new PrismaClientRepository()
    const bagRepository = new PrismaBagRepository()
    const salesUseCase = new InsertSalesUseCase(
      salesRepository,
      productRepository,
      clientRepository,
      bagRepository,
    )

    await salesUseCase.execute({ ...data, user_id: request.user_id })

    return reply.status(201).send()
  } catch (error) {
    if (
      error instanceof ProductNotFoundError ||
      error instanceof ClientNotFoundError ||
      error instanceof BagNotFoundError
    ) {
      return reply.status(404).send({ message: error.message })
    }

    if (
      error instanceof ProductAlreadySoldError ||
      error instanceof InsufficientStockError
    ) {
      return reply.status(409).send({ message: error.message })
    }

    if (error instanceof EmptyProductListError) {
      return reply.status(400).send({ message: error.message })
    }

    throw error
  }
}
