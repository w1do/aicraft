FROM node:22-alpine AS base
WORKDIR /app
RUN npm install -g pnpm@12

# Зависимости ставятся отдельными слоями: правка кода не переставляет пакеты.
FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

FROM base AS build-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM build-deps AS build
ARG SITE_URL
ENV SITE_URL=$SITE_URL
COPY . .
RUN pnpm run build

FROM base AS runtime
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY server.mjs ./server.mjs
USER node
EXPOSE 4321
CMD ["node", "./server.mjs"]
