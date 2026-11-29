#!/data/data/com.termux/files/usr/bin/bash
set -e

echo "Acquiring Termux WakeLock so Android does not sleep the server..."
termux-wake-lock || true

cd "$(dirname "$0")"
if [ ! -d "node_modules" ]; then
  npm install --omit=dev
fi

echo "Phone IP addresses on local Wi-Fi / Hotspot:"
ifconfig 2>/dev/null | grep "inet " || ip addr show 2>/dev/null | grep "inet " || true

echo "Starting BINGO ET Phone Server on port 8080..."
PORT=8080 node phone_server.js
