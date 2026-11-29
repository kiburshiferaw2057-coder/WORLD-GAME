const CARD_PRICE = 10;
const WINNER_SHARE = 0.8;
const TELEBIRR_PIN = "050050";

const I18N = {
  en: { prize: "Prize (80% Pool)", gameCode: "Game Code", insufficient: "Balance insufficient for withdrawal." },
  am: { prize: "ሽልማት ብር (80%)", gameCode: "የጨዋታ መለያ ኮድ", insufficient: "ለማውጣት በቂ ቀሪ ሂሳብ የለም።" },
  om: { prize: "Badhaasa (80%)", gameCode: "Koodii Taphaa", insufficient: "Haftee maallaqaa gahaa hin qabdu." },
  ti: { prize: "ሽልማት (80%)", gameCode: "ኮድ ጸወታ", insufficient: "ንምውጻእ እኹል ሚዛን የብልካን።" },
  zh: { prize: "奖金池 (80%)", gameCode: "游戏编号", insufficient: "余额不足，无法提现。" },
  ru: { prize: "Приз (80%)", gameCode: "Код игры", insufficient: "Недостаточно средств для вывода." }
};

const state = {
  lang: "en",
  user: { phone: "+251911223344", verified: true, otp: "" },
  balance: 500.0,
  withdrawable: 240.0,
  usedReceipts: new Set(["TX100001"]),
  mode: "fast",
  gameCodeSeq: 102001,
  drawn: [],
  takenByOthers: new Set([3, 7, 12, 19, 25]),
  blockedX: new Set(),
  selectedCards: [],
  longApproved: true,
  totalPot: 0,
  history: [
    "Initial balance credited: +500.00 ETB (Withdrawable: 240.00 ETB)"
  ]
};

function maskPhone(phone) {
  const clean = phone.replace(/\s+/g, "");
  if (clean.length < 6) return "***";
  const mid = Math.floor(clean.length / 2);
  return clean.slice(0, mid - 1) + "**" + clean.slice(mid + 1);
}

function generateCardGrid(cardNo) {
  const cols = [
    [1, 15], [16, 30], [31, 45], [46, 60], [61, 75]
  ];
  let seed = cardNo * 9301 + 49297;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const grid = Array.from({ length: 5 }, () => Array(5).fill(0));
  for (let c = 0; c < 5; c++) {
    const [min, max] = cols[c];
    const pool = [];
    for (let n = min; n <= max; n++) pool.push(n);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (let r = 0; r < 5; r++) {
      grid[r][c] = (r === 2 && c === 2) ? "FREE" : pool[r];
    }
  }
  const marked = Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 5 }, (__, c) => r === 2 && c === 2)
  );
  return { cardNo, grid, marked, approved: state.mode === "fast" };
}

function logHistory(entry) {
  state.history.unshift(`[${new Date().toLocaleTimeString()}] ${entry}`);
  renderHistory();
}

function renderBalances() {
  document.getElementById("totalBalanceDisplay").textContent = `${state.balance.toFixed(2)} ETB`;
  document.getElementById("withdrawableBalanceDisplay").textContent = `${state.withdrawable.toFixed(2)} ETB`;
  const t = I18N[state.lang] || I18N.en;
  const prize = (state.totalPot * WINNER_SHARE).toFixed(2);
  document.getElementById("localizedPrizeBanner").textContent =
    `${t.prize}: ${prize} ETB | ${t.gameCode}: #G-${state.gameCodeSeq}`;
}

function renderCartelaPool() {
  const poolEl = document.getElementById("cartelaPoolGrid");
  poolEl.innerHTML = "";
  const maxShow = state.mode === "fast" ? 120 : 80;
  const maxCard = state.mode === "fast" ? 600 : 100000;
  for (let i = 1; i <= maxShow; i++) {
    const cardNum = state.mode === "fast" ? i : ((i * 1247) % maxCard) + 1;
    const div = document.createElement("div");
    div.className = "c-tile";
    div.textContent = `#${cardNum}`;
    if (state.blockedX.has(cardNum)) {
      div.classList.add("blocked-x");
      div.title = "Blocked for non-win";
    } else if (state.takenByOthers.has(cardNum)) {
      div.classList.add("taken");
    } else {
      div.onclick = () => selectCartela(cardNum);
    }
    poolEl.appendChild(div);
  }
}

function selectCartela(cardNum) {
  if (state.selectedCards.some(c => c.cardNo === cardNum)) return;
  if (state.balance < CARD_PRICE) {
    alert("Insufficient balance for 10 ETB card.");
    return;
  }
  state.balance -= CARD_PRICE;
  state.totalPot += CARD_PRICE;
  const cardObj = generateCardGrid(cardNum);
  if (state.mode === "long") {
    cardObj.approved = false;
    state.longApproved = false;
  }
  state.selectedCards.push(cardObj);
  logHistory(`Selected Cartela #${cardNum} (-${CARD_PRICE} ETB) in Game #G-${state.gameCodeSeq}`);
  renderBalances();
  renderMyCartelas();
}

function autoMarkCards() {
  if (!document.getElementById("autoMarkToggle").checked) return;
  const drawnSet = new Set(state.drawn);
  state.selectedCards.forEach(card => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (drawnSet.has(card.grid[r][c])) {
          card.marked[r][c] = true;
        }
      }
    }
  });
}

function renderMyCartelas() {
  const wrap = document.getElementById("myCartelasContainer");
  wrap.innerHTML = "";
  state.selectedCards.forEach((card, idx) => {
    const sheet = document.createElement("div");
    sheet.className = "bingo-sheet";
    const statusText = state.mode === "long"
      ? (card.approved ? "Approved" : "Pending Approval")
      : "Active";
    sheet.innerHTML = `<div class="bingo-sheet-head"><strong>Cartela #${card.cardNo}</strong><span>${statusText}</span></div>`;
    const gridEl = document.createElement("div");
    gridEl.className = "mini-5x5";
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const val = card.grid[r][c];
        const cell = document.createElement("div");
        cell.className = "cell-5x5";
        if (val === "FREE") cell.classList.add("free");
        if (card.marked[r][c]) cell.classList.add("marked");
        cell.textContent = val;
        cell.onclick = () => {
          if (val !== "FREE") {
            card.marked[r][c] = !card.marked[r][c];
            renderMyCartelas();
          }
        };
        gridEl.appendChild(cell);
      }
    }
    sheet.appendChild(gridEl);
    wrap.appendChild(sheet);
  });
}

function checkCardWin(card) {
  const m = card.marked;
  if (state.mode === "fast") {
    // Any row or column line, four corners, or star/plus pattern
    for (let i = 0; i < 5; i++) {
      if (m[i].every(Boolean)) return true;
      if ([0, 1, 2, 3, 4].every(r => m[r][i])) return true;
    }
    if (m[0][0] && m[0][4] && m[4][0] && m[4][4]) return true;
    if (m[2][0] && m[2][1] && m[2][3] && m[2][4] && m[0][2] && m[1][2] && m[3][2] && m[4][2]) return true;
    return false;
  } else {
    // Long-term: 5 straight lines including diagonals
    let lines = 0;
    for (let i = 0; i < 5; i++) {
      if (m[i].every(Boolean)) lines++;
      if ([0, 1, 2, 3, 4].every(r => m[r][i])) lines++;
    }
    if ([0, 1, 2, 3, 4].every(i => m[i][i])) lines++;
    if ([0, 1, 2, 3, 4].every(i => m[i][4 - i])) lines++;
    return lines >= 5;
  }
}

function speakNumber(num) {
  if (!document.getElementById("soundToggle").checked) return;
  if ("speechSynthesis" in window) {
    const utter = new SpeechSynthesisUtterance(`Number ${num}`);
    utter.rate = 1.05;
    window.speechSynthesis.speak(utter);
  }
}

function drawNumber() {
  if (state.drawn.length >= 75) return;
  const remaining = [];
  for (let n = 1; n <= 75; n++) {
    if (!state.drawn.includes(n)) remaining.push(n);
  }
  const picked = remaining[Math.floor(Math.random() * remaining.length)];
  state.drawn.push(picked);
  document.getElementById("latestBall").textContent = picked;
  const chip = document.createElement("span");
  chip.textContent = picked;
  document.getElementById("drawnList").appendChild(chip);
  speakNumber(picked);
  autoMarkCards();
  renderMyCartelas();
}

function callBingo() {
  const eligible = state.selectedCards.filter(c => state.mode === "fast" || c.approved);
  const winners = eligible.filter(c => checkCardWin(c));
  const banner = document.getElementById("winnerBanner");
  banner.classList.remove("hidden");

  if (winners.length > 0) {
    const prizePool = state.totalPot * WINNER_SHARE;
    const payoutEach = prizePool / winners.length;
    state.balance += payoutEach;
    state.withdrawable += payoutEach;
    const winnerNums = winners.map(w => `#${w.cardNo}`).join(", ");
    banner.innerHTML = `🏅 <strong>BINGO WINNER!</strong> Card(s): <strong>${winnerNums}</strong> | Player: <strong>${maskPhone(state.user.phone)}</strong> | Won: <strong>${payoutEach.toFixed(2)} ETB</strong> (Added to Withdrawable Balance)`;
    logHistory(`BINGO WIN! Cards ${winnerNums} (${maskPhone(state.user.phone)}) won ${payoutEach.toFixed(2)} ETB`);
  } else {
    // Non-winning cards in fast game get blocked with X
    state.selectedCards.forEach(c => {
      if (state.mode === "fast") state.blockedX.add(c.cardNo);
    });
    banner.innerHTML = `❌ No winning pattern verified yet. Non-winning Fast Game cards marked with <strong>✕</strong> for next round.`;
    logHistory(`Bingo check: no win; non-winning cards marked ✕`);
    renderCartelaPool();
  }
  renderBalances();
}

function renderHistory() {
  const ul = document.getElementById("historyList");
  ul.innerHTML = state.history.map(h => `<li>${h}</li>`).join("");
}

// Tabs
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

document.getElementById("langSelect").addEventListener("change", e => {
  state.lang = e.target.value;
  renderBalances();
});

document.getElementById("sendOtpBtn").addEventListener("click", () => {
  const code = String(Math.floor(10000 + Math.random() * 90000));
  state.user.otp = code;
  document.getElementById("otpHint").textContent = `SMS OTP: ${code}`;
  document.getElementById("authStatus").textContent = `5-digit SMS verification code sent to ${document.getElementById("regPhone").value}.`;
});

document.getElementById("verifyRegBtn").addEventListener("click", () => {
  const entered = document.getElementById("regOtpInput").value.trim();
  if (!state.user.otp || entered !== state.user.otp) {
    document.getElementById("authStatus").textContent = "Invalid 5-digit SMS code.";
    return;
  }
  state.user.phone = document.getElementById("regPhone").value.trim();
  state.user.verified = true;
  document.getElementById("withdrawPhone").value = state.user.phone;
  document.getElementById("authStatus").textContent = `Account verified & active for ${state.user.phone}.`;
  logHistory(`Account registered & verified via 5-digit OTP: ${state.user.phone}`);
});

document.getElementById("loginBtn").addEventListener("click", () => {
  const ph = document.getElementById("loginPhone").value.trim();
  document.getElementById("authStatus").textContent = `Logged in as ${ph}. Ready to play 24/7.`;
});

document.getElementById("forgotPassBtn").addEventListener("click", () => {
  const code = String(Math.floor(10000 + Math.random() * 90000));
  state.user.otp = code;
  document.getElementById("authStatus").textContent = `Password reset 5-digit OTP (${code}) sent via SMS.`;
});

document.getElementById("gameModeSelect").addEventListener("change", e => {
  state.mode = e.target.value;
  const intervalSec = state.mode === "fast" ? 2 : 4;
  document.getElementById("phaseStatus").textContent =
    `Mode: ${state.mode === "fast" ? "Fast Game" : "Long-Term Game"} | Call Interval: ${intervalSec}s | Card Cost: 10 ETB`;
  renderCartelaPool();
  renderMyCartelas();
});

document.getElementById("startRoundBtn").addEventListener("click", () => {
  state.gameCodeSeq += 1;
  state.drawn = [];
  state.selectedCards = [];
  state.totalPot = 0;
  document.getElementById("latestBall").textContent = "--";
  document.getElementById("drawnList").innerHTML = "";
  document.getElementById("winnerBanner").classList.add("hidden");
  renderMyCartelas();
  renderBalances();
  logHistory(`Started new round #G-${state.gameCodeSeq}`);
});

document.getElementById("drawNextBtn").addEventListener("click", drawNumber);

document.getElementById("lotteryPlusBtn").addEventListener("click", () => {
  const count = (Math.floor(Math.random() * 4)) + 1; // 1 to 4 random cards
  for (let i = 0; i < count; i++) {
    const candidate = Math.floor(Math.random() * (state.mode === "fast" ? 600 : 100000)) + 1;
    if (!state.takenByOthers.has(candidate) && !state.blockedX.has(candidate)) {
      selectCartela(candidate);
    }
  }
});

document.getElementById("approveLongBtn").addEventListener("click", () => {
  state.selectedCards.forEach(c => { c.approved = true; });
  state.longApproved = true;
  renderMyCartelas();
  logHistory("Long-term cards approved & locked in.");
});

document.getElementById("callBingoBtn").addEventListener("click", callBingo);

document.getElementById("depositChannel").addEventListener("change", e => {
  const map = {
    telebirr_1: "0912341486 (kibur)",
    telebirr_2: "0941705946 (kibur)",
    cbe: "1000058081624 (kibur shiferaw kassa)"
  };
  document.getElementById("targetAccountText").textContent = map[e.target.value];
});

document.getElementById("copyAcctBtn").addEventListener("click", () => {
  const txt = document.getElementById("targetAccountText").textContent;
  navigator.clipboard?.writeText(txt);
  document.getElementById("depositMsg").textContent = `Copied: ${txt}`;
});

document.getElementById("receiptFile").addEventListener("change", e => {
  const file = e.target.files?.[0];
  if (file) {
    const match = file.name.match(/(TX[A-Z0-9]+)/i);
    const detected = match ? match[1].toUpperCase() : "TX" + Math.floor(100000 + Math.random() * 900000);
    document.getElementById("txRefInput").value = detected;
    document.getElementById("depositMsg").textContent = `OCR detected transaction number: ${detected}`;
  }
});

document.getElementById("submitDepositBtn").addEventListener("click", () => {
  const channel = document.getElementById("depositChannel").value;
  const senderRail = document.getElementById("senderRail").value;
  const expectedRail = channel.startsWith("telebirr") ? "telebirr" : "cbe";
  const amount = Number(document.getElementById("depositAmount").value);
  const txRef = document.getElementById("txRefInput").value.trim().toUpperCase();
  const msgEl = document.getElementById("depositMsg");

  if (senderRail !== expectedRail) {
    msgEl.textContent = "Rejected: Transaction must be Telebirr-to-Telebirr or CBE-to-CBE.";
    return;
  }
  if (isNaN(amount) || amount < 10 || amount > 5000) {
    msgEl.textContent = "Rejected: Deposit amount must be between 10 and 5,000 ETB.";
    return;
  }
  if (!txRef || state.usedReceipts.has(txRef)) {
    msgEl.textContent = "Rejected: Missing or already-used receipt number.";
    return;
  }

  state.usedReceipts.add(txRef);
  state.balance += amount;
  msgEl.textContent = `Approved: +${amount.toFixed(2)} ETB added to balance (Receipt ${txRef}).`;
  logHistory(`Deposit approved: +${amount.toFixed(2)} ETB via ${channel} [Receipt ${txRef}]`);
  renderBalances();
});

document.getElementById("submitWithdrawBtn").addEventListener("click", () => {
  const amount = Number(document.getElementById("withdrawAmount").value);
  const pin = document.getElementById("withdrawPin").value.trim();
  const msgEl = document.getElementById("withdrawMsg");
  const t = I18N[state.lang] || I18N.en;

  if (pin !== TELEBIRR_PIN) {
    msgEl.textContent = "Rejected: Invalid Telebirr security PIN.";
    return;
  }
  if (isNaN(amount) || amount < 10 || amount > 50000) {
    msgEl.textContent = "Rejected: Withdrawal amount must be between 10 and 50,000 ETB.";
    return;
  }
  if (amount > state.withdrawable || amount > state.balance) {
    msgEl.textContent = t.insufficient;
    logHistory(`Withdrawal blocked: ${t.insufficient}`);
    return;
  }

  state.withdrawable -= amount;
  state.balance -= amount;
  msgEl.textContent = `Approved: ${amount.toFixed(2)} ETB sent to Telebirr ${state.user.phone}.`;
  logHistory(`Withdrawal approved: -${amount.toFixed(2)} ETB to ${state.user.phone}`);
  renderBalances();
});

// Init
renderBalances();
renderCartelaPool();
renderMyCartelas();
renderHistory();
