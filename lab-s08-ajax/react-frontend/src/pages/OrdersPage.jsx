import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { listOrders } from '../services/orderService'

export default function OrdersPage() {
  const { isAuthenticated } = useContext(AuthContext)
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!isAuthenticated) {
      setStatus('auth')
      return
    }

    listOrders()
      .then((data) => {
        setOrders(data)
        setStatus('data')
      })
      .catch(() => {
        setError('No se pudieron cargar los pedidos.')
        setStatus('error')
      })
  }, [isAuthenticated])

  if (status === 'auth') {
    return (
      <div className="card">
        <h1>Mis pedidos</h1>
        <p className="error-msg">Debes iniciar sesión para ver tus pedidos.</p>
        <Link to="/login" className="btn">Iniciar sesión</Link>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="card">
        <h1>Mis pedidos</h1>
        <p className="error-msg">{error}</p>
        <button onClick={() => window.location.reload()}>Reintentar</button>
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="card">
        <h1>Mis pedidos</h1>
        <p className="empty-msg">Aún no tienes pedidos.</p>
        <Link to="/" className="btn">Ir al catálogo</Link>
      </div>
    )
  }

  return (
    <div className="card">
      <h1>Mis pedidos</h1>

      {orders.map((order) => (
        <div key={order.id} className="order-card">
          <div className="order-header">
            <strong>Pedido #{order.id}</strong>
            <span className={`order-status order-status--${order.status}`}>
              {order.status === 'pending' ? 'Pendiente' : order.status}
            </span>
            <span className="order-date">
              {new Date(order.created_at).toLocaleString('es-PE')}
            </span>
          </div>

          <table className="order-items-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Precio unit.</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.product}</td>
                  <td>{item.quantity}</td>
                  <td>S/ {Number(item.unit_price).toFixed(2)}</td>
                  <td>S/ {(Number(item.unit_price) * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="order-total">
            <strong>Total: S/ {Number(order.total).toFixed(2)}</strong>
          </div>
        </div>
      ))}
    </div>
  )
}
