# Ambiente DEV (nodemon -L = polling, i bind mount Windows non emettono eventi). Build context = root repo (docker-compose.yml). Struttura: /app/backend, /app/shared
FROM node:24-alpine
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
COPY shared/ /app/shared/
EXPOSE 3001
CMD ["npm", "run", "dev:docker"]
