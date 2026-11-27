import { Suspense, lazy, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom'
import { ExamList } from './pages/ExamList'
import { ExamCreate } from './pages/ExamCreate'
import CatalogPage from './pages/CatalogPage'
import ProductFormPage from './pages/ProductFormPage'
import { AuthProvider, AuthContext } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import Header from './components/Header'
import LoginPage from './pages/LoginPage'

/* ──────────────────────────────────────────────
   Carga diferida (lazy) de pantallas pesadas
   ────────────────────────────────────────────── */
const CartPage = lazy(() => import('./pages/CartPage'))
const OrdersPage = lazy(() => import('./pages/OrdersPage'))

/* ──────────────────────────────────────────────
   Guard: redirige a /login si no está autenticado
   ────────────────────────────────────────────── */
function AuthGuard() {
  const { isAuthenticated } = useContext(AuthContext)
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />
}

/* ──────────────────────────────────────────────
   Loading skeleton para Suspense
   ────────────────────────────────────────────── */
function LoadingSpinner() {
  return (
    <div className="card">
      <div className="skeleton">
        <div className="skeleton-line" />
        <div className="skeleton-line" />
        <div className="skeleton-line" />
      </div>
      <p>Cargando…</p>
    </div>
  )
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <CatalogPage />,
  },
  {
    path: '/products/new',
    element: <ProductFormPage />,
  },
  {
    path: '/products/:id/edit',
    element: <ProductFormPage />,
  },
  {
    path: '/exams',
    element: <ExamList />,
  },
  {
    path: '/exams/new',
    element: <ExamCreate />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/cart',
    element: (
      <AuthGuard>
        <Suspense fallback={<LoadingSpinner />}>
          <CartPage />
        </Suspense>
      </AuthGuard>
    ),
  },
  {
    path: '/orders',
    element: (
      <AuthGuard>
        <Suspense fallback={<LoadingSpinner />}>
          <OrdersPage />
        </Suspense>
      </AuthGuard>
    ),
  },
])

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Header />
        <main className="app-main">
          <RouterProvider router={router} />
        </main>
      </CartProvider>
    </AuthProvider>
  )
}
