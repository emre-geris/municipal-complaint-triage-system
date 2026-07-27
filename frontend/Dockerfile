# Build context MUST be the repo root (see docker-compose.yml): Vite resolves
# the @shared alias to ../shared, so shared/ is copied next to the frontend
# tree to mirror the repo layout during the build.
FROM node:22-alpine AS build
WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
COPY shared/ /app/shared/
RUN npm run build

# Serve the static bundle with nginx; /api is reverse-proxied to the backend
# so cookies stay same-origin (no CORS), exactly like the Vite dev proxy.
FROM nginx:alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
