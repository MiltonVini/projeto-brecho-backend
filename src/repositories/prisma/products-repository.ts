import {
  IProductCreateInput,
  IProductRepository,
  IProductFindInput,
  ProductUpdateInput,
} from '../i-products-repository'
import { prisma } from '@/lib/prisma'

export class PrismaProductRepository implements IProductRepository {
  async create(data: IProductCreateInput) {
    const product = await prisma.product.create({
      data: {
        description: data.description,
        price: data.price,
        cost: data.cost,
        stock: data.stock,
        stock_type: data.stock_type,
        created_at: new Date(),
        user: {
          connect: { id: data.user_id },
        },
      },
    })
    return product
  }

  async update(data: ProductUpdateInput): Promise<void> {
    await prisma.product.update({
      where: { id: data.id, user_id: data.user_id },
      data: {
        description: data.description,
        price: data.price,
        cost: data.cost,
        stock: data.stock,
        stock_type: data.stock_type,
        is_sold: data.is_sold,
        updated_at: data.updated_at,
      },
    })
  }

  async findById(id: string, user_id: string) {
    const product = await prisma.product.findFirst({
      where: {
        id,
        user_id,
      },
    })
    return product
  }

  async findManyByIds(ids: string[], user_id: string) {
    const products = await prisma.product.findMany({
      where: {
        id: { in: ids },
        user_id,
        deleted_at: null,
      },
    })

    return products
  }

  async softDelete(id: string, user_id: string) {
    await prisma.product.update({
      where: { id, user_id },
      data: { deleted_at: new Date() },
    })
  }

  async findAll(data: IProductFindInput) {
    const products = await prisma.product.findMany({
      where: {
        user_id: data.user_id,
        is_sold: data.is_sold,
        deleted_at: null,
        description: data.search
          ? { contains: data.search, mode: 'insensitive' }
          : undefined,
      },
    })
    return products
  }
}
