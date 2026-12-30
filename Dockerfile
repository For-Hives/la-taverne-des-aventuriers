# L'image du site : un serveur Next.js avec Payload dedans, construite par Coolify. Même recette que le site de Caitlin.
#
# - La construction ÉCRIT dans la base de DATABASE_URI : `bun run build` applique les migrations, verse le contenu du bar
#   si la base est vide, puis lance `next build`. Coolify donne les variables comme arguments de construction.
# - Ces arguments ne servent qu'à l'étape « build » et ne sont jamais copiés dans l'image finale, dont les variables
#   viennent de Coolify au démarrage.
# - Les deux images de base sont épinglées par version ET empreinte ; Renovate propose les suivantes.

# 1. Les dépendances, d'après le seul fichier de verrou.
FROM oven/bun:1.4.5@sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18 AS deps
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile

# 2. La construction, sur la version de Node qui servira le site.
FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214 AS build
WORKDIR /app
COPY --from=deps /usr/local/bin/bun /usr/local/bin/bun
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG DATABASE_URI
ARG PAYLOAD_SECRET
ARG S3_BUCKET
ARG S3_ENDPOINT
ARG S3_ACCESS_KEY_ID
ARG S3_SECRET_ACCESS_KEY
ENV NEXT_TELEMETRY_DISABLED=1
RUN bun run build

# 3. Ce qui tourne : le serveur autonome de Next (`output: 'standalone'`), sans les sources ni les outils.
FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214 AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--no-deprecation PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Jamais root : `node` est l'utilisateur sans droits de l'image de base.
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server.js"]
