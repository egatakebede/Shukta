#!/bin/sh
set -e

APP_URL_VALUE="${RENDER_EXTERNAL_URL:-${APP_URL:-}}"
export APP_URL="$(php -r '$u = getenv("APP_URL_VALUE"); $parts = parse_url($u); if (in_array($parts["scheme"] ?? "", ["http", "https"], true) && !empty($parts["host"])) { echo rtrim($u, "/"); } else { echo "http://localhost"; }')"

export FRONTEND_URL="$(php -r '$u = getenv("FRONTEND_URL"); $parts = parse_url($u); if (in_array($parts["scheme"] ?? "", ["http", "https"], true) && !empty($parts["host"])) { echo rtrim($u, "/"); } else { echo "http://localhost:5173"; }')"

if [ -n "${DB_URL:-}" ] && [ "${DB_CONNECTION:-pgsql}" = "pgsql" ]; then
  eval "$(php -r '$u = parse_url(getenv("DB_URL")); if ($u === false) { exit(0); } $values = ["DB_HOST" => $u["host"] ?? "", "DB_PORT" => $u["port"] ?? 5432, "DB_DATABASE" => isset($u["path"]) ? ltrim($u["path"], "/") : "postgres", "DB_USERNAME" => isset($u["user"]) ? urldecode($u["user"]): "postgres", "DB_PASSWORD" => isset($u["pass"]) ? urldecode($u["pass"]): "", "DB_SSLMODE" => isset($u["query"]) ? (parse_str($u["query"], $q), $q["sslmode"] ?? "require") : "require"]; foreach ($values as $key => $value) { echo $key, "=", escapeshellarg((string) $value), PHP_EOL; }')"
fi

php artisan config:clear
php artisan cache:clear
php artisan migrate --force
php artisan config:cache

exec "$@"
