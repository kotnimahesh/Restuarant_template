# Beulah Restaurant Platform — NestJS Backend Architecture

## 1) Folder Structure

```text
apps/
  api/
    src/
      app.module.ts
      main.ts
      common/
        constants/
        decorators/
        filters/
        guards/
        interceptors/
        middleware/
        pipes/
        types/
        utils/
      config/
        env.validation.ts
        logger.config.ts
      infrastructure/
        prisma/
          prisma.service.ts
          prisma.module.ts
        redis/
        mail/
        storage/
        websocket/
      domain/
        auth/
          entities/
          value-objects/
          events/
        users/
        restaurants/
        menu/
        inventory/
        orders/
        payments/
        coupons/
        notifications/
        audit/
      application/
        auth/
          dto/
          use-cases/
          services/
        users/
        restaurants/
        menu/
        inventory/
        orders/
        payments/
        coupons/
        notifications/
        admin/
        kitchen/
      interfaces/
        http/
          controllers/
          dto/
        ws/
          gateways/
      modules/
        auth/
        users/
        restaurants/
        menu/
        orders/
        payments/
        admin/
        kitchen/
      prisma/
        schema.prisma
        migrations/
        seed.ts
```

---

## 2) Module Structure

### Core modules
- AuthModule
- UsersModule
- RestaurantsModule
- MenuModule
- InventoryModule
- OrdersModule
- PaymentsModule
- CouponsModule
- NotificationsModule
- AdminModule
- KitchenModule
- AuditModule

### Each module should contain
- controller.ts
- service.ts
- repository.ts
- dto/
- mapper.ts
- events/
- constants/

---

## 3) Domain Design

### Bounded contexts
- Auth Context: login, registration, token issuance, session management
- Customer Context: addresses, orders, payments, notifications
- Restaurant Context: restaurants, categories, menu items, inventory
- Operations Context: kitchen queue, admin analytics, order status transitions

### Core domain entities
- User
- Role
- Permission
- Restaurant
- Category
- MenuItem
- InventoryItem
- Order
- OrderItem
- Payment
- Coupon
- Address
- Notification
- AuditLog

### Domain rules
- Orders cannot be placed if inventory is insufficient.
- Payment must be captured before order confirmation.
- Only active restaurants can receive new orders.
- Coupon validity is checked before total calculation.
- Kitchen can only transition certain statuses.

---

## 4) Service Design

### Application services
- AuthService
- UserService
- RestaurantService
- MenuService
- InventoryService
- OrderService
- PaymentService
- CouponService
- NotificationService
- AdminService
- KitchenService

### Responsibilities
- Orchestrate domain logic
- Validate business rules
- Coordinate repositories and events
- Return DTOs and application responses

### Example service responsibilities
- OrderService: create, cancel, confirm, mark ready, mark delivered
- PaymentService: create payment intent, capture payment, refund
- InventoryService: reserve stock, release stock, restock

---

## 5) Repository Design

### Repository pattern
Use repository interfaces in the domain layer and concrete implementations in the infrastructure layer.

### Interface examples
```ts
export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string, tenantId: string): Promise<User | null>;
  save(user: User): Promise<User>;
  softDelete(id: string): Promise<void>;
}
```

### Concrete implementations
- PrismaUserRepository
- PrismaRestaurantRepository
- PrismaOrderRepository
- PrismaPaymentRepository

### Repository rules
- Repositories return domain entities or aggregates.
- Persistence details stay inside infrastructure layer.
- No HTTP or controller concepts inside repositories.

---

## 6) Event Architecture

### Event-driven patterns
Use domain events and integration events.

### Domain events
- UserRegistered
- UserLoggedIn
- OrderPlaced
- OrderStatusChanged
- PaymentCaptured
- PaymentFailed
- InventoryLowStock
- CouponRedeemed

### Event bus
- In-process event bus for local development
- Kafka or RabbitMQ for production

### Example flow
1. OrderService creates order
2. Emits `OrderPlaced`
3. InventoryService reserves stock
4. PaymentService processes payment
5. NotificationService sends customer/admin alerts

---

## 7) Configuration Management

### Use Nest Config
- `@nestjs/config`
- `env.validation.ts`
- `.env` per environment

### Required config values
- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `JWT_ACCESS_TTL`
- `JWT_REFRESH_TTL`
- `REDIS_URL`
- `PORT`
- `NODE_ENV`
- `CORS_ORIGIN`

### Recommended structure
```ts
export interface AppConfig {
  port: number;
  nodeEnv: string;
  databaseUrl: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
}
```

---

## 8) Logging Strategy

### Logging layers
- Request/response logging middleware
- Structured logs with requestId and tenantId
- Error logging with stack traces
- Audit logs stored in database

### Recommended logger
- `pino` or Nest’s built-in logger with `winston`

### Log categories
- `auth`
- `order`
- `payment`
- `inventory`
- `admin`
- `kitchen`
- `security`

### Example fields
```json
{
  "level": "info",
  "event": "order.created",
  "requestId": "req_123",
  "tenantId": "tenant_1",
  "orderId": "order_1"
}
```

---

## 9) Error Handling Strategy

### Global exception filter
Create a global exception filter to normalize all errors.

### Error types
- ValidationException
- UnauthorizedException
- ForbiddenException
- NotFoundException
- ConflictException
- PaymentException
- InternalServerException

### Response shape
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid",
    "details": [{ "field": "email", "message": "Email is required" }]
  }
}
```

### Best practices
- Do not leak internals to clients
- Use typed error codes
- Log stack traces server-side
- Include requestId for traceability

---

# Prisma ORM Design

## Prisma Schema Overview

```prisma
model Tenant {
  id        String   @id @default(uuid())
  name      String
  slug      String   @unique
  status    String   @default("active")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?

  users      User[]
  roles      Role[]
  restaurants Restaurant[]
  orders     Order[]
  payments   Payment[]
  auditLogs  AuditLog[]
}

model User {
  id              String    @id @default(uuid())
  tenantId        String
  tenant          Tenant    @relation(fields: [tenantId], references: [id])
  firstName       String
  lastName        String
  email           String
  phone           String?
  passwordHash    String
  isActive        Boolean   @default(true)
  emailVerifiedAt DateTime?
  lastLoginAt     DateTime?
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  deletedAt       DateTime?

  roles           UserRole[]
  orders          Order[]
  notifications   Notification[]
  auditLogs       AuditLog[]

  @@unique([tenantId, email])
}

model Role {
  id          String   @id @default(uuid())
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id])
  name        String
  slug        String
  description String?
  isSystem    Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  deletedAt   DateTime?

  permissions RolePermission[]
  users       UserRole[]

  @@unique([tenantId, slug])
}

model Permission {
  id          String   @id @default(uuid())
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id])
  code        String
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  deletedAt   DateTime?

  roles RolePermission[]

  @@unique([tenantId, code])
}

model UserRole {
  userId    String
  roleId    String
  user      User    @relation(fields: [userId], references: [id])
  role      Role    @relation(fields: [roleId], references: [id])
  createdAt DateTime @default(now())

  @@id([userId, roleId])
}

model RolePermission {
  roleId       String
  permissionId String
  role         Role       @relation(fields: [roleId], references: [id])
  permission   Permission @relation(fields: [permissionId], references: [id])
  createdAt    DateTime   @default(now())

  @@id([roleId, permissionId])
}
```

---

# Premium Food Ordering Experience Design

## 1) Design System

### Product principles
- Speed first: search, ordering, and checkout in under 2 minutes
- Mobile-first: thumb-friendly controls and large tap targets
- Trust and clarity: clear pricing, delivery ETA, and order state
- Conversion driven: sticky CTA, persuasive microcopy, and minimal friction

### Design language
- Premium but approachable
- Modern food delivery aesthetic inspired by leading marketplaces
- Strong hierarchy, high contrast, rounded surfaces, and soft shadows

---

## 2) Color Palette

```text
Primary: #111111
Primary Accent: #FF5A1F
Secondary Accent: #F8B84E
Background: #FFFDF8
Surface: #FFFFFF
Surface Alt: #F5F2EB
Text Primary: #171717
Text Secondary: #6B7280
Border: #E7E2D8
Success: #2E8B57
Danger: #D64545
Info: #2563EB
```

---

## 3) Typography

### Type scale
- Hero title: 40–56px, 700 weight
- Section title: 24–32px, 700 weight
- Card title: 16–18px, 600 weight
- Body: 14–16px, 400–500 weight
- Caption: 12–13px, 400 weight

### Suggested font stack
- Display: `Sora`, `Inter`, `system-ui`
- Body: `Inter`, `system-ui`

---

## 4) Spacing System

```text
Base unit: 8px
Spacing scale:
- 4px
- 8px
- 12px
- 16px
- 20px
- 24px
- 32px
- 40px
- 48px
- 64px
```

---

## 5) Components

### Core components
- AppShell
- HeaderNav
- HeroBanner
- SearchBar
- CategoryPills
- RestaurantCard
- DishCard
- AddToCartButton
- QuantityStepper
- CartDrawer
- CheckoutForm
- OrderTimeline
- StatusBadge
- EmptyState
- ModalSheet
- BottomNav
- AdminStatCard
- KitchenQueueCard

### Interaction principles
- Sticky cart summary on mobile
- Progressive disclosure for delivery details
- Clear CTA hierarchy: Primary action first
- Toasts for add-to-cart and order placement feedback

---

## 6) Homepage Wireframe

```text
[Top App Bar]
  Brand | Search | Login | Cart

[Hero Section]
  Headline + subheadline + CTA
  Promotional cards / featured restaurants

[Quick Access]
  Nearby restaurants | Popular dishes | Offers

[Restaurants Grid]
  3-column on desktop / 1-column on mobile

[Footer]
  About | Support | Contact
```

---

## 7) Menu Page Wireframe

```text
[Sticky Header]
  Back | Restaurant Name | Ratings / ETA

[Hero Banner]
  Restaurant image + promo badges

[Category Tabs]
  Recommended / Starters / Mains / Desserts

[Menu List]
  Dish card with image, name, price, description, add button

[Sticky Cart Summary]
  Mobile-only floating bar
```

---

## 8) Cart Page Wireframe

```text
[Page Header]
  Your Cart

[Cart Items]
  Item name / quantity / price
  Remove / edit options

[Order Summary]
  Subtotal | Delivery fee | Taxes | Total

[Promo Code]
  Input + apply

[Primary CTA]
  Proceed to checkout
```

---

## 9) Checkout Page Wireframe

```text
[Progress Indicator]
  Cart > Delivery > Payment

[Delivery Details]
  Address selection + instructions

[Payment Section]
  Card / UPI / Wallet / COD

[Order Summary]
  Itemized breakdown

[Confirm Order CTA]
  Place order button
```

---

## 10) Order Tracking Page Wireframe

```text
[Header]
  Order status + ETA

[Timeline]
  Confirmed -> Preparing -> Ready -> Out for delivery -> Delivered

[Live Updates]
  Toasts / status chip / estimated arrival

[Support Actions]
  Contact restaurant / cancel order
```

---

## 11) Admin Dashboard Layout

```text
[Sidebar]
  Overview | Orders | Menu | Inventory | Analytics | Customers | Settings

[Top Bar]
  Search | Alerts | Profile

[Main Grid]
  KPI cards: Revenue Today / Revenue Month / Orders / Low Stock
  Recent Orders table
  Inventory alerts panel
```

---

## 12) Kitchen Dashboard Layout

```text
[Header]
  Live Orders | Current Station

[Order Queue]
  Pending / Preparing / Ready columns

[Kitchen Controls]
  Mark ready / mark delivered / add note

[Low Stock Panel]
  Items below reorder level
```

---

## UX Recommendations

- Keep primary actions visible above the fold
- Use large tap targets: minimum 44px
- Optimize for one-thumb interaction
- Show delivery ETA and price transparency early
- Reduce form fields and autofill where possible
- Support keyboard navigation and screen readers
- Use accessible color contrast and ARIA labels

This architecture and design system is ready to guide a premium, scalable restaurant ordering platform with strong UX and backend maintainability.
