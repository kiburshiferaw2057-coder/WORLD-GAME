const express = require("express");
const http = require("http");
const { WebSocketServer } = require("ws");

const app = express();
app.use(express.json());

const TELEBIRR_PIN = "050050";
const CARD_PRICE = 10;
const WINNER_SHARE = 0.8;

const db = {
  users: new Map(),
  usedReceipts: new Set(["TX100001"]),
  rounds: []
};

function getOrCreateUser(phone = "+251911223344") {
  if (!db.users.has(phone)) {
    db.users.set(phone, {
      phone,
      verified: false,
      otp: null,
      balance: 500,
      withdrawable: 240,
      history: []
    });
  }
  return db.users.get(phone);
}

app.post("/api/v1/auth/send-otp", (req, res) => {
  const { phone } = req.body;
  const user = getOrCreateUser(phone);
  user.otp = String(Math.floor(10000 + Math.random() * 90000));
  res.json({ ok: true, phone: user.phone, otpPreview: user.otp, channel: "SMS" });
});

app.post("/api/v1/auth/verify-otp", (req, res) => {
  const { phone, otp } = req.body;
  const user = getOrCreateUser(phone);
  if (!user.otp || user.otp !== String(otp)) {
    return res.status(400).json({ ok: false, error: "Invalid 5-digit OTP" });
  }
  user.verified = true;
  res.json({ ok: true, phone: user.phone, verified: true });
});

app.post("/api/v1/finance/deposit", (req, res) => {
  const { phone, rail, amount, receiptId } = req.body;
  const user = getOrCreateUser(phone);
  const cleanRef = String(receiptId || "").trim().toUpperCase();

  if (!["telebirr", "cbe"].includes(rail)) {
    return res.status(400).json({ ok: false, error: "Invalid rail" });
  }
  if (typeof amount !== "number" || amount < 10 || amount > 5000) {
    return res.status(400).json({ ok: false, error: "Deposit must be 10-5000 ETB" });
  }
  if (!cleanRef || db.usedReceipts.has(cleanRef)) {
    return res.status(409).json({ ok: false, error: "Receipt missing or already used" });
  }

  db.usedReceipts.add(cleanRef);
  user.balance += amount;
  user.history.push({ type: "DEPOSIT", amount, receiptId: cleanRef, at: new Date().toISOString() });
  res.json({ ok: true, balance: user.balance, withdrawable: user.withdrawable });
});

app.post("/api/v1/finance/withdraw", (req, res) => {
  const { phone, amount, pin } = req.body;
  const user = getOrCreateUser(phone);

  if (pin !== TELEBIRR_PIN) {
    return res.status(403).json({ ok: false, error: "Invalid Telebirr PIN" });
  }
  if (typeof amount !== "number" || amount < 10 || amount > 50000) {
    return res.status(400).json({ ok: false, error: "Withdraw must be 10-50000 ETB" });
  }
  if (amount > user.withdrawable || amount > user.balance) {
    return res.status(400).json({ ok: false, error: "Balance insufficient" });
  }

  user.withdrawable -= amount;
  user.balance -= amount;
  user.history.push({ type: "WITHDRAW", amount, toPhone: user.phone, at: new Date().toISOString() });
  res.json({ ok: true, balance: user.balance, withdrawable: user.withdrawable });
});

app.post("/api/v1/game/buy-cards", (req, res) => {
  const { phone, cardNumbers = [] } = req.body;
  const user = getOrCreateUser(phone);
  const cost = cardNumbers.length * CARD_PRICE;
  if (cost <= 0 || user.balance < cost) {
    return res.status(400).json({ ok: false, error: "Insufficient balance for cards" });
  }
  user.balance -= cost;
  const prizePool = cost * WINNER_SHARE;
  res.json({ ok: true, cost, prizePool, balance: user.balance });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws/bingo" });

wss.on("connection", ws => {
  ws.send(JSON.stringify({ event: "WELCOME_24_7", status: "LIVE" }));
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => console.log(`BINGO ET API & WS listening on :${PORT}`));
