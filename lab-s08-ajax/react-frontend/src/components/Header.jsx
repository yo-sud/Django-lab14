import { useContext } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { CartContext } from '../context/CartContext'

export default function Header() {
  const { user, isAuthenticated, logout } = useContext(AuthContext)
  const { itemCount } = useContext(CartContext)
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="app-header">
      <nav className="app-nav">
        <Link to="/" className="nav-brand">Tienda</Link>
        <div className="nav-links">
          <Link to="/">Catálogo</Link>
          <Link to="/cart" className={itemCount > 0 ? 'nav-link--has-badge' : ''}>
            Carrito
            {itemCount > 0 && <span className="cart-badge">{itemCount}</span>}
          </Link>
          <Link to="/orders">Mis pedidos</Link>
        </div>
        <div className="nav-auth">
          {isAuthenticated ? (
            <>
              <span className="nav-user">{user.username}</span>
              <button onClick={handleLogout} className="btn btn-danger">Salir</button>
            </>
          ) : (
            <Link to="/login" className="btn">Entrar</Link>
          )}
        </div>
      </nav>
    </header>
  )
}
