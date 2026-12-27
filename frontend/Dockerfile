# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# The app talks to a relative /api, which nginx proxies to the backend, so no
# API host is baked into the bundle. Overridable for a split-origin deploy.
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

# The deploy SHA, baked into the bundle AND written to version.json. The
# version-check hook compares the two at runtime: a mismatch means this tab
# is running a stale build and offers a reload. Empty in local builds, which
# disables the check.
ARG VITE_APP_VERSION=""
ENV VITE_APP_VERSION=$VITE_APP_VERSION

RUN npm run build
RUN printf '{"version":"%s"}' "$VITE_APP_VERSION" > dist/version.json
# Compressed once here, at the highest level, for nginx's gzip_static.
RUN find dist/assets -type f \( -name '*.js' -o -name '*.css' -o -name '*.json' -o -name '*.svg' \) \
    -size +1024c -exec gzip -9 -k {} +

# Production stage
# Pinned, not floating: the HTTP/2 RCEs (CVE-2026-123633, CVE-2026-123007) are
# fixed in 1.31.9, and the templates turn http2 on. Never go below this.
FROM nginx:1.31.9-alpine

COPY --from=builder /app/dist /usr/share/nginx/html

# All configs ship; the entrypoint picks one based on which certificates
# exist for $DOMAIN / $ALT_DOMAIN.
COPY nginx.conf.template      /etc/nginx/available/nginx.conf.template
COPY nginx.http.conf.template /etc/nginx/available/nginx.http.conf.template
COPY nginx.alt.conf.template  /etc/nginx/available/nginx.alt.conf.template
COPY security-headers.conf    /etc/nginx/snippets/security-headers.conf
COPY security-headers-https.conf /etc/nginx/snippets/security-headers-https.conf
COPY docker-entrypoint.d/10-select-nginx-template.sh /docker-entrypoint.d/10-select-nginx-template.sh
RUN chmod +x /docker-entrypoint.d/10-select-nginx-template.sh

# Substitute only DOMAIN-ish variables. Left unfiltered, envsubst would also
# eat nginx's own $uri, $host and $request_uri and produce a broken config.
# The filter is an unanchored regex, so ALT_DOMAIN matches it too.
ENV NGINX_ENVSUBST_FILTER=DOMAIN
ENV DOMAIN=localhost
ENV ALT_DOMAIN=""

EXPOSE 80 443

CMD ["nginx", "-g", "daemon off;"]
