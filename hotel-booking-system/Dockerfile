# Compile TypeScript with development dependencies.
FROM node:24-bookworm-slim AS build
WORKDIR /app

# Copy package files and Prisma schema FIRST
COPY package*.json ./
COPY prisma ./prisma

# Install all dependencies
RUN npm ci
RUN apt-get update -y && apt-get install -y openssl
RUN npx prisma generate

# Copy all other project files (respects .dockerignore)
COPY . .

# Build the NestJS application
RUN npm run build

# Keep only runtime dependencies and compiled JavaScript.
FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV IS_DOCKER=true

# Copy package files and Prisma schema for production client generation
COPY package*.json ./
COPY prisma ./prisma

# Install only production dependencies
RUN npm ci --omit=dev && npm cache clean --force

# Explicitly generate the Prisma client for the runtime environment
RUN npx prisma generate

# Copy compiled JavaScript from the build stage
COPY --from=build --chown=node:node /app/dist ./dist

USER node
EXPOSE 3000
CMD ["node", "dist/src/main.js"]
