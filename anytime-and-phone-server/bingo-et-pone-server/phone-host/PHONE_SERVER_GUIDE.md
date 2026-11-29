# Using Your Android Phone as the BINGO ET Server

You can run **BINGO ET** in two modes:
1. **Anytime / Serverless Mode (`standalone-client/index.html`):** Works immediately in any browser or Android WebView without a server, saving state locally (`localStorage`).
2. **Phone-as-Server Mode (`phone-host/termux/`):** Turns your Android phone into a local/LAN backend server on port `8080`.

## Setup Steps on Your Android Phone (via Termux)
1. Install **Termux** and **Termux:API** (for `termux-wake-lock`).
2. Inside Termux, install Node.js:
   ```bash
   pkg update && pkg upgrade -y
   pkg install -y nodejs
   ```
3. Copy `phone-host/termux/` onto your phone, `cd` into it, and run:
   ```bash
   chmod +x start_phone_server.sh
   ./start_phone_server.sh
   ```
4. Keep the phone plugged into power, enable **Stay awake while charging** in Developer Options, and connect clients to `http://<YOUR_PHONE_IP>:8080` (or `http://127.0.0.1:8080` on the same device).
