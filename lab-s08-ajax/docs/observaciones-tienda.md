# Observaciones y verificación de la tienda

## Reparto servidor / cliente

| Pieza | Servidor Django/DRF | Cliente React |
|---|---|---|
| Catálogo | `Category`, `Product` y API de catálogo | Catálogo, filtros y detalle |
| Ingreso | `POST /api/login/`, autentica con Django y devuelve usuario y token | Formulario controlado y `AuthContext` persistente |
| Carrito | El servidor vuelve a comprobar precio y existencia al recibir el pedido | `CartContext` compartido entre rutas y guardado en `localStorage` |
| Pedidos | `Order`, `OrderItem`, API protegida con `IsAuthenticated`; devuelve solo pedidos del usuario | Checkout y pantalla «Mis pedidos» con token en `Authorization` |

El carrito vive en `CartContext`, por encima de las pantallas. Así catálogo, detalle y carrito usan un solo estado reactivo; `localStorage` lo conserva al recargar. El total mostrado allí es provisional: el servidor toma el precio vigente al crear el pedido.

Se descuenta el stock al crear el pedido porque en este laboratorio el pedido se confirma en un solo paso. Si el pago ocurriera después, haría falta reservar inventario con vencimiento y liberar existencias al cancelar o expirar. Para pedidos simultáneos, el descuento y la creación de líneas deben ejecutarse dentro de una transacción con bloqueo de filas (`select_for_update`) en PostgreSQL u otra base de datos que lo soporte; SQLite no ofrece bloqueo por fila y no basta para garantizar concurrencia.

## Verificación

En la copia de trabajo se comprobó el flujo con el cliente Django: login `200` con identidad y token; pedido con una unidad disponible `201`, stock final `0`; segundo pedido de esa unidad `409` con existencias insuficientes; listado de pedidos sin token `401`. La prueba de interfaz React requiere instalar dependencias con `npm install` y ejecutar `npm run build` desde `react-frontend`.
