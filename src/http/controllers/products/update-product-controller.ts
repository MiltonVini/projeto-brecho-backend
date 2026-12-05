import { PrismaProductRepository } from '@/repositories/prisma/products-repository'
import { PrismaSalesRepository } from '@/repositories/prisma/sales-repository'
import { UpdateProductUseCase } from '@/use-cases/update-product-use-case'
import { ProductNotFoundError } from '@/use-cases/errors/product-not-found-error'
import { ProductAlreadySoldError } from '@/use-cases/errors/product-already-sold-error'
import { InvalidStockError } from '@/use-cases/errors/invalid-stock-error'
import { FastifyReply, FastifyRequest } from 'fastify'
import { StockType } from '@prisma/client'
import { z } from 'zod'

export async function updateProduct(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const updateProductParamsSchema = z.object({
    id: z.string(),
  })

  const updateProductBodySchema = z.object({
    description: z.string().min(1).max(150).optional(),
    price: z.number().nonnegative().optional(),
    cost: z.number().nonnegative().optional(),
    stock: z.number().int().nonnegative().optional(),
    stock_type: z.nativeEnum(StockType).optional(),
  })

  const { id } = updateProductParamsSchema.parse(request.params)
  const data = updateProductBodySchema.parse(request.body)

  try {
    const productRepository = new PrismaProductRepository()
    const salesRepository = new PrismaSalesRepository()
    const updateProductUseCase = new UpdateProductUseCase(
      productRepository,
      salesRepository,
    )

    const product = await updateProductUseCase.execute({
      id,
      user_id: request.user_id,
      ...data,
    })

    return reply.status(200).send(product)
  } catch (error) {
    if (error instanceof ProductNotFoundError) {
      return reply.status(404).send({ message: error.message })
    }

    if (error instanceof InvalidStockError) {
      return reply.status(400).send({ message: error.message })
    }

    if (error instanceof ProductAlreadySoldError) {
      return reply.status(409).send({ message: error.message })
    }

    throw error
  }
}
