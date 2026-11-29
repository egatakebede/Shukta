#!/bin/sh
set -e

APP_URL_VALUE="${RENDER_EXTERNAL_URL:-${APP_URL:-}}"
export APP_URL="$(php -r '$u = getenv("APP_URL_VALUE"); $parts = parse_url($u); if (in_array($parts["scheme"] ?? "", ["http", "https"], true) && !empty($parts["host"])) { echo rtrim($u, "/"); } else { echo "http://localhost"; }')"

export FRONTEND_URL="$(php -r '$u = getenv("FRONTEND_URL"); $parts = parse_url($u); if (in_array($parts["scheme"] ?? "", ["http", "https"], true) && !empty($parts["host"])) { echo rtrim($u, "/"); } else { echo "http://localhost:5173"; }')"

if [ "${DB_CONNECTION:-pgsql}" = "pgsql" ] && [ -z "${DB_HOST:-}" ] && [ -n "${DB_URL:-}" ]; then
  export DB_HOST="$(php -r '$u=parse_url(getenv("DB_URL")); echo $u["host"] ?? "";')"
  export DB_PORT="$(php -r '$u=parse_url(getenv("DB_URL")); echo $u["port"] ?? 5432;')"
  export DB_DATABASE="$(php -r '$u=parse_url(getenv("DB_URL")); echo isset($u["path"])?ltrim($u["path"],"/"):"postgres";')"
  export DB_USERNAME="$(php -r '$u=parse_url(getenv("DB_URL")); echo isset($u["user"])?urldecode($u["user"]):"postgres";')"
  export DB_PASSWORD="$(php -r '$u=parse_url(getenv("DB_URL")); echo isset($u["pass"])?urldecode($u["pass"]):"";')"
  export DB_SSLMODE="$(php -r '$u=parse_url(getenv("DB_URL")); parse_str($u["query"] ?? "", $q); echo $q["sslmode"] ?? "require";')"
fi

if [ -z "${APP_KEY:-}" ]; then
  php artisan key:generate --force
  export APP_KEY="$(grep '^APP_KEY=' .env 2>/dev/null | cut -d= -f2-)"
fi

php artisan config:clear
php artisan cache:clear
php artisan migrate --force
php artisan db:seed --force
php artisan config:cache

exec "$@"
