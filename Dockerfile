FROM node:20-alpine

WORKDIR /app

# The API uses only the Node.js standard library, so there is no
# dependency-install layer; copying the manifest keeps the layout
# familiar for future dependencies.
COPY package.json ./
COPY src ./src

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "src/server.js"]
