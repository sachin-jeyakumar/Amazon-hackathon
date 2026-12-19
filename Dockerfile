FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html ./
COPY public ./public
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
ENV HOST=0.0.0.0 PORT=4173 DATA_DIR=/app/data
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY src/constellations.js ./src/constellations.js
COPY package.json server.js game.js rules.cedar ./
RUN mkdir /app/data && chown node:node /app/data
USER node
EXPOSE 4173
CMD ["node", "server.js"]
