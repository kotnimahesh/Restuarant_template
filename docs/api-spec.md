# API Specification

## Authentication
- POST /auth/register
- POST /auth/login
- POST /auth/refresh

## Menu
- GET /menu/categories
- GET /menu/items
- GET /menu/items/:id

## Cart
- GET /cart
- POST /cart/items
- PUT /cart/items/:id
- DELETE /cart/items/:id

## Checkout
- POST /checkout

## Orders
- GET /orders
- GET /orders/:id
- POST /orders/:id/cancel

## Admin
- GET /admin/dashboard
- GET /admin/orders
- PATCH /admin/orders/:id/status
