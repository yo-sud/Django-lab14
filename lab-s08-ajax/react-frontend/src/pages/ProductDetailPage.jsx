import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { describeError } from '../services/apiClient'
import { getProduct } from '../services/productService'

export default function ProductDetailPage() {
  const { id } = useParams()
  const [status, setStatus] = useState('loading')
  const [product, setProduct] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    getProduct(id)
      .then((data) => {
        if (!cancelled) {
          setProduct(data)
          setStatus('data')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(describeError(err))
          setStatus('error')
        }
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (status === 'loading') {
    return (
      <div className="card">
        <div className="skeleton">
          <div className="skeleton-line" style={{ height: '200px' }} />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
        </div>
        <p>Cargando producto…</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="card">
        <h1>Producto no encontrado</h1>
        <p className="error-msg">{error}</p>
        <Link to="/" className="btn">Volver al catálogo</Link>
      </div>
    )
  }

  const price = Number(product.price).toFixed(2)

  return (
    <div className="card">
      <Link to="/" className="btn btn-back">← Volver al catálogo</Link>
      <div className="detail-layout">
        <div className="detail-image">
          {product.image ? (
            <img src={product.image_url} alt={product.name} />
          ) : (
            <div className="product-image--empty">Sin imagen</div>
          )}
        </div>
        <div className="detail-info">
          <h1>{product.name}</h1>
          <p className="product-category">
            Categoría: <strong>{product.category?.name}</strong>
          </p>
          <p className="detail-price">S/ {price}</p>
          <p className="detail-stock">
            Disponibilidad: <strong>{product.stock} unidades</strong>
          </p>
          <p className="detail-description">{product.description || 'Sin descripción.'}</p>
        </div>
      </div>
    </div>
  )
}
