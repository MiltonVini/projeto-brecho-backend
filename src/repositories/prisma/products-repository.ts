import { Prisma } from '@prisma/client'
import {
  IProductRepository,
  IProductFindInput,
  ProductUpdateInput,
} from '../i-products-repository'
import { prisma } from '@/lib/prisma'

export class PrismaProductRepository implements IProductRepository {
  async create(data: Prisma.ProductCreateInput) {
    const product = await prisma.product.create({
      data: {
        description: data.description,
        price: data.price,
        cost: data.cost,
        stock: data.stock,
        stock_type: data.stock_type,
        created_at: new Date(),
      },
    })
    return product
  }

  async update(data: ProductUpdateInput): Promise<void> {
    await prisma.product.update({
      where: { id: data.id },
      data: {
        description: data.description,
        price: data.price,
        cost: data.cost,
        stock: data.stock,
        stock_type: data.stock_type,
        updated_at: data.updated_at,
      },
    })
  }

  async findById(id: string) {
    const product = await prisma.product.findFirst({
      where: {
        id,
      },
    })
    return product
  }

  async clearSold(id: string) {
    await prisma.product.update({
      where: { id },
      data: { is_sold: false },
    })
  }

  async findManyByIds(ids: string[]) {
    const products = await prisma.product.findMany({
      where: {
        id: { in: ids },
        deleted_at: null,
      },
    })

    return products
  }

  async findProductStockType(id: string) {
    const product = await prisma.product.findFirst({
      where: {
        id,
      },
    })

    return product?.stock_type || null
  }

  async updateToSold(id: string) {
    await prisma.product.update({
      where: {
        id,
      },
      data: {
        is_sold: true,
      },
    })
  }

  async softDelete(id: string) {
    await prisma.product.update({
      where: { id },
      data: { deleted_at: new Date() },
    })
  }

  async findAll(data: IProductFindInput) {
    const products = await prisma.product.findMany({
      where: {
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
