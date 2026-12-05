import { FastifyInstance } from 'fastify'
import { getProducts } from './get-all-products-controllers'
import { getProductDetaisController } from './get-product-details'
import { createProduct } from './create-product'
import { updateProduct } from './update-product-controller'
import { deleteProduct } from './delete-product-controller'

export async function productRoutes(app: FastifyInstance) {
  app.get('/products', getProducts)
  app.get('/products/:id', getProductDetaisController)
  app.post('/products', createProduct)
  app.put('/products/:id', updateProduct)
  app.delete('/products/:id', deleteProduct)
}
