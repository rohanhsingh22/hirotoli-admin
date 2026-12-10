FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev
COPY index.html playwright.config.ts postcss.config.mjs tsconfig.json vite.config.ts ./
COPY src ./src

ARG VITE_ENV_LABEL=staging
ENV VITE_API_BASE_URL=/ VITE_USE_MOCK_API=false VITE_ENV_LABEL=${VITE_ENV_LABEL}
RUN npm run build

FROM caddy:2.11-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv/admin
