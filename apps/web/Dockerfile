FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build --workspace apps/web

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=base /app/apps/web/.next /app/.next
COPY --from=base /app/apps/web/public /app/public
COPY --from=base /app/apps/web/package.json /app/package.json
COPY --from=base /app/node_modules /app/node_modules
COPY --from=base /app/apps/web/next.config.js /app/next.config.js
EXPOSE 3000
CMD ["node_modules/.bin/next", "start", "-p", "3000"]
