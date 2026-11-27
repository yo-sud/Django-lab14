import apiClient from './apiClient'

/** Iniciar sesión y devolver { user, token }. */
export async function login(username, password) {
  const response = await apiClient.post('/login/', { username, password })
  return response.data
}
