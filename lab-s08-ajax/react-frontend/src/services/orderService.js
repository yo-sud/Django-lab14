import apiClient from './apiClient'
import { unwrapCollection } from './apiClient'

/** Obtener la lista de pedidos del usuario autenticado. */
export async function listOrders() {
  const response = await apiClient.get('/orders/')
  return unwrapCollection(response.data)
}
