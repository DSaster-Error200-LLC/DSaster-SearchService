ARG NODE_IMAGE=node:24-alpine

FROM ${NODE_IMAGE} AS base
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
COPY package.json ./
RUN corepack enable && corepack install

FROM base AS dependencies
COPY pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
# --ignore-scripts skips "prepare", which installs the Husky git hooks
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM dependencies AS build
COPY . .
RUN pnpm build

FROM base AS production-dependencies
COPY pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --prod --frozen-lockfile --ignore-scripts

FROM ${NODE_IMAGE} AS runtime
# The app refuses to start without it: pass --build-arg APP_VERSION=$(pnpm --silent app-version)
ARG APP_VERSION
ENV NODE_ENV=production APP_VERSION=$APP_VERSION
RUN apk add --no-cache tini
WORKDIR /app
COPY package.json ./
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 5201
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 CMD wget -qO /dev/null "http://127.0.0.1:${PORT:-5201}/health" || exit 1
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "--import", "./dist/instrumentation.js", "dist/main.js"]
