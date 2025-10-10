FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
RUN npm ci --only=production=true
COPY . .
RUN npm run build


FROM nginx:alpine AS production
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY --from=builder /app/dist /usr/share/nginx/html

RUN addgroup -g 1001 -S nodejs && \
    adduser -S docker -u 1001

RUN chown -R docker:nodejs /usr/share/nginx/html && \
    chown -R docker:nodejs /var/cache/nginx && \
    chown -R docker:nodejs /var/log/nginx && \
    chown -R docker:nodejs /etc/nginx/conf.d

RUN mkdir -p /run/nginx && \
    chown -R docker:nodejs /run/nginx

USER docker
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]