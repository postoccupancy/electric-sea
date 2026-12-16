FROM node:22-bookworm-slim
WORKDIR /app
COPY router/package*.json ./
RUN npm ci --omit=dev
COPY relay/server.js relay/protocol.js ./
USER node
EXPOSE 8081
CMD ["node","server.js"]
