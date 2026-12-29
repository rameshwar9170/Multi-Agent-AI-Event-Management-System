FROM node:20-slim

WORKDIR /app

# Build tools for better-sqlite3 native bindings
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

COPY . .

RUN npm run build && npm run build:server

ENV NODE_ENV=production
ENV PORT=3001
ENV DATABASE_PATH=/app/server/data/nexus.db

VOLUME ["/app/server/data"]
EXPOSE 3001

CMD ["npm", "start"]
