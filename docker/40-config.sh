#!/bin/sh
# Runs automatically at container start (nginx image runs /docker-entrypoint.d/*.sh).
# Turns ConfigMap / Secret environment variables into /config.js for the React app.
# The secret value itself is NEVER written out, only whether it is present.
set -e

KEY_LOADED=false
if [ -n "$API_KEY" ]; then
  KEY_LOADED=true
fi

cat > /usr/share/nginx/html/config.js <<EOF
window.APP_CONFIG = {
  title: "${APP_TITLE:-Tic Tac Toe}",
  env: "${APP_ENV:-unset}",
  message: "${APP_MESSAGE:-no message}",
  apiKeyLoaded: ${KEY_LOADED}
};
EOF

echo "config.js generated (env=${APP_ENV:-unset}, apiKeyLoaded=${KEY_LOADED})"
