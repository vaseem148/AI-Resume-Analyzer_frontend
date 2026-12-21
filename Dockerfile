# syntax=docker/dockerfile:1
FROM node:24-slim AS build
WORKDIR /source
RUN npm install --global pnpm@11.3.0
COPY . .
RUN pnpm install --frozen-lockfile && pnpm build

FROM node:24-slim
WORKDIR /app
COPY --from=build /source/.output .output
ENV NODE_ENV=production PORT=3014
USER node
EXPOSE 3014
CMD ["node", ".output/server/index.mjs"]
