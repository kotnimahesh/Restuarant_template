# Beulah Restaurant Platform Architecture

## 1. System Architecture Diagram
```text
Users (Web/Mobile) -> Next.js Frontend -> NestJS API -> PostgreSQL
                                  -> WebSocket Gateway -> Kitchen/Admin Clients
                                  -> Blob Storage / CDN
```

## 2. Database Schema
Core entities:
- users
- restaurants
- categories
- products
- carts
- orders
- order_items
- payments
- reviews
- coupons
- audit_logs

## 3. Folder Structure
```text
apps/
  web/
    app/
    components/
    lib/
  api/
    src/
      modules/
docs/
```

## 4. Backend Architecture
- NestJS modular monolith initially
- Feature modules for auth, users, menu, orders, payments, realtime
- REST + WebSocket APIs
- DTO validation and guards

## 5. Frontend Architecture
- Next.js App Router
- Server Components for SEO
- Client components for cart, auth, tracking
- Responsive mobile-first UI

## 6. Security Architecture
- JWT + refresh tokens
- Argon2 password hashing
- RBAC
- Helmet, rate limiting, validation, CSRF protection

## 7. API Design
- /auth/login
- /menu/categories
- /menu/items
- /cart
- /checkout
- /orders
- /admin/dashboard

## 8. Scalability Strategy
- Stateless frontend and API layers
- PostgreSQL with indexes and read replicas later
- Redis caching and queueing for future growth

## 9. Deployment Strategy
- Vercel for web, Render/Fly.io for API, Neon for PostgreSQL
- Docker Compose for local development
- Cloud-ready for AWS/GCP/Kubernetes later

## 10. CI/CD Pipeline
- GitHub Actions
- Lint, test, build, containerize, deploy

## 11. Monitoring Strategy
- Sentry, OpenTelemetry, Prometheus/Grafana, health endpoints

## 12. Cost Estimation
- MVP: under $50/month with free tiers and small usage
- Production: $150-$500/month depending on traffic

## 13. Future Scaling Roadmap
- Multi-restaurant SaaS
- Marketplace and delivery partner integration
- Advanced analytics and AI recommendations

## 14. Production Readiness Checklist
- Authentication and RBAC complete
- Environment variables secured
- Database migrations in place
- Monitoring and alerts enabled
- Backup and rollback plan documented
