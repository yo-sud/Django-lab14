import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CartContext } from '../context/CartContext'
import { AuthContext } from '../context/AuthContext'
import apiClient from '../services/apiClient'
import { describeError } from '../services/apiClient'

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, subtotal } = useContext(CartContext)
  const { isAuthenticated } = useContext(AuthContext)
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState(null)

  if (items.length === 0) {
    return (
      <div className="card">
        <h1>Carrito de compras</h1>
        <p className="empty-msg">Tu carrito está vacío.</p>
      </div>
    )
  }

  async function handleConfirm() {
    if (!isAuthenticated) {
      setError('Debes iniciar sesión para confirmar el pedido.')
      return
    }

    setConfirming(true)
    setError(null)

    try {
      const itemsData = items.map((item) => ({
        product_id: item.productId,
        quantity: item.quantity,
      }))

      const response = await apiClient.post('/orders/', { items_data: itemsData })

      if (response.status === 201) {
        clearCart()
        navigate('/orders')
      }
    } catch (err) {
      setError(describeError(err) || 'No se pudo confirmar el pedido.')
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className="card">
      <h1>Carrito de compras</h1>
      <p className="note">
        Nota: Este total es provisional hasta que lo confirme el servidor.
      </p>

      {error && <p className="error-msg">{error}</p>}

      <table className="cart-table">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Precio</th>
            <th>Cantidad</th>
            <th>Subtotal</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.productId}>
              <td>{item.productName}</td>
              <td>S/ {Number(item.unitPrice).toFixed(2)}</td>
              <td>
                <input
                  type="number"
                  min={1}
                  value={item.quantity}
                  className="qty-input"
                  onChange={(e) =>
                    updateQuantity(item.productId, Number(e.target.value))
                  }
                />
              </td>
              <td>S/ {(item.unitPrice * item.quantity).toFixed(2)}</td>
              <td>
                <button
                  className="btn-danger"
                  onClick={() => removeItem(item.productId)}
                >
                  Quitar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cart-total">
        <strong>Total provisional: S/ {subtotal.toFixed(2)}</strong>
      </div>

      <div className="cart-actions">
        <button
          className="btn btn-secondary"
          onClick={() => clearCart()}
        >
          Vaciar carrito
        </button>
        <button
          className="btn btn-primary"
          onClick={handleConfirm}
          disabled={confirming || !isAuthenticated}
        >
          {confirming
            ? 'Confirmando…'
            : !isAuthenticated
              ? 'Inicia sesión para confirmar'
              : 'Confirmar pedido'}
        </button>
      </div>
    </div>
  )
}
