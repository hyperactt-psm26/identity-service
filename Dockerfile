# --- Stage 1: Base (Shared tools) ---
  FROM node:20-alpine AS base
  WORKDIR /app
  RUN npm install -g pnpm
  COPY package.json pnpm-lock.yaml* ./
  
  # --- Stage 2: Development ---
  # Keeps all devDependencies for hot-reloading
  FROM base AS development
  RUN pnpm install
  COPY . .
  EXPOSE 3000
  CMD ["pnpm", "run", "dev"]
  
  # --- Stage 3: Builder ---
  # Compiles TypeScript to JavaScript
  FROM base AS builder
  RUN pnpm install
  COPY . .
  RUN pnpm run build
  
  # --- Stage 4: Production ---
  # Lean image, only production dependencies and compiled JS
  FROM base AS production
  RUN pnpm install --prod
  COPY --from=builder /app/dist ./dist
  EXPOSE 3000
  CMD ["pnpm", "start"]