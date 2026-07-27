# Beulah Restaurant Platform

A production-ready restaurant ordering platform for Beulah, built with Next.js, NestJS, PostgreSQL, and Docker.

## Included
- Customer storefront with landing experience
- NestJS API shell with health endpoint
- Docker Compose setup for local development
- Deployment-ready Dockerfiles and hosting config

## Run locally
```bash
npm install
npm run dev
```

## Services
- Web: http://localhost:3000
- API: http://localhost:4000/health
- PostgreSQL: localhost:5432

## Deploy to production
1. Create a PostgreSQL database (for example on Neon, Supabase, or Render).
2. Set the environment variables below for the API and web services.
3. Deploy the API container and run Prisma migrations.
4. Point the web app to the public API URL with NEXT_PUBLIC_API_URL.

### Required environment variables
```env
DATABASE_URL=postgresql://user:password@host:5432/beulah?schema=public
JWT_SECRET=replace-me
JWT_REFRESH_SECRET=replace-me
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=7d
PORT=4000
NODE_ENV=production
HOST=0.0.0.0
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
NEXT_PUBLIC_API_URL=https://your-api-domain/api/v1
CORS_ORIGINS=https://your-web-domain
```

### Prisma migration command
```bash
npx prisma migrate deploy
```
