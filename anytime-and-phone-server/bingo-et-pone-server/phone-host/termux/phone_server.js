const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 8080;
const DATA_FILE = path.join(__dirname, "phone_ledger_state.json");

let state = {
  startedAt: new Date().toISOString(),
  events: [],
  latestBalances: { balance: 500, withdrawable: 240 }
};

if (fs.existsSync(DATA_FILE)) {
  try { state = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); } catch (_) {}
}

function persist() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));
}

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    host: "ANDROID_PHONE_SERVER",
    port: PORT,
    uptimeSec: Math.floor(process.uptime())
  });
});

app.post("/api/ledger/sync", (req, res) => {
  const entry = { ...req.body, receivedAt: new Date().toISOString() };
  state.events.unshift(entry);
  if (typeof req.body.balance === "number") {
    state.latestBalances.balance = req.body.balance;
  }
  if (typeof req.body.withdrawable === "number") {
    state.latestBalances.withdrawable = req.body.withdrawable;
  }
  persist();
  res.json({ ok: true, totalEvents: state.events.length, balances: state.latestBalances });
});

app.get("/api/ledger/state", (req, res) => {
  res.json(state);
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`BINGO ET Phone Server listening on http://0.0.0.0:${PORT}`);
});
