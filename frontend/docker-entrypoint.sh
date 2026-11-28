#!/bin/sh
set -e

cat > /usr/share/nginx/html/config.js <<EOF
window.__SHUKTA_CONFIG__ = {
  API_URL: "${VITE_API_URL:-http://localhost:8000/api}"
};
EOF
