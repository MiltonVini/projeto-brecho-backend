import { PrismaProductRepository } from '@/repositories/prisma/products-repository'
import { GetProductsUseCase } from '@/use-cases/get-all-products-use-case'
import { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'

export async function getProducts(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const getProductsParamsSchema = z.object({
    is_sold: z.boolean().optional(),
  })

  const { is_sold } = getProductsParamsSchema.parse(request.params)

  const getProductsQuerySchema = z.object({
    search: z.string().optional(),
  })

  const { search } = getProductsQuerySchema.parse(request.query)

  const data = {
    user_id: request.user_id,
    is_sold,
    search,
  }

  const productRepository = new PrismaProductRepository()
  const getProductsUseCase = new GetProductsUseCase(productRepository)

  const products = await getProductsUseCase.execute(data)

  return reply.status(200).send(products)
}
