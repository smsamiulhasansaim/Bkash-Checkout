FROM node:22-alpine AS builder
WORKDIR /app

# Install openssl
RUN apk add --no-cache openssl

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies with npm
RUN npm ci

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build the project
RUN npm run build

# ---------- Runner Stage ----------
FROM node:22-alpine AS runner
WORKDIR /app

# Install openssl
RUN apk add --no-cache openssl

ENV NODE_ENV=production

# Copy package files
COPY package.json package-lock.json ./

# Copy Prisma schema from builder
COPY --from=builder /app/prisma ./prisma

# Install production dependencies only
RUN npm ci --omit=dev

# Copy built files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

EXPOSE 4000

CMD ["node", "dist/server.js"]