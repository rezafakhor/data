FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN npm run build && npx prisma generate
EXPOSE 4000
CMD ["node", "dist/server.js"]
