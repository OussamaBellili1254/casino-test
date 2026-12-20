// Goldplay — Crash. Exponential multiplier, ~4% house edge. Demo only.
(function () {
  'use strict';

  const MIN_BET = 10, MAX_BET = 500, BET_STEP = 10;
  const GROWTH = 0.22; // exponent rate per second — feels arcade-y, caps ~2s to 1.6x, ~5s to 3x

  const canvas = document.getElementById('crashCanvas');
  const ctx = canvas.getContext('2d');
  const multEl = document.getElementById('crashMultiplier');
  const messageEl = document.getElementById('crashMessage');
  const betEl = document.getElementById('crashBet');
  const placeBtn = document.getElementById('crashPlaceBtn');
  const cashoutBtn = document.getElementById('crashCashoutBtn');
  const historyEl = document.getElementById('crashHistory');

  let bet = 50;
  let round = null; // { bet, crashPoint, startTime, raf }
  let history = [];

  const W = canvas.width, H = canvas.height;

  function drawCrashPoint() {
    const u = Math.random();
    const raw = 0.96 / (1 - u); // ~4% house edge in expectation
    return Math.max(1.0, Math.floor(raw * 100) / 100);
  }

  function multiplierAt(elapsedSeconds) {
    return Math.pow(Math.E, GROWTH * elapsedSeconds);
  }

  function drawScene(points, busted) {
    ctx.clearRect(0, 0, W, H);

    // grid
    ctx.strokeStyle = 'rgba(140,180,255,0.10)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = (H / 5) * i;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let i = 1; i <= 6; i++) {
      const x = (W / 7) * i;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }

    if (points.length < 2) {
      ctx.fillStyle = 'rgba(160,200,255,0.25)';
      ctx.font = '600 15px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('waiting for launch…', W / 2, H / 2);
      return;
    }

    const maxT = Math.max(points[points.length - 1].t, 2.5);
    const maxM = Math.max(points[points.length - 1].m * 1.15, 2);

    ctx.beginPath();
    points.forEach(function (p, i) {
      const x = (p.t / maxT) * (W - 30) + 10;
      const y = H - 14 - ((p.m - 1) / (maxM - 1)) * (H - 44);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = busted ? '#e74c3c' : '#5dade2';
    ctx.lineWidth = 4;
    ctx.shadowColor = busted ? 'rgba(231,76,60,.8)' : 'rgba(93,173,226,.8)';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // head glow
    const last = points[points.length - 1];
    const hx = (last.t / maxT) * (W - 30) + 10;
    const hy = H - 14 - ((last.m - 1) / (maxM - 1)) * (H - 44);
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.fillStyle = busted ? '#ff8a75' : '#bfe3ff';
    ctx.fill();
  }

  drawScene([], false);

  function renderBet() { betEl.textContent = bet; }

  document.getElementById('crashBetMinus').addEventListener('click', function () {
    if (round) return;
    bet = Math.max(MIN_BET, bet - BET_STEP); renderBet(); window.AudioFX.click();
  });
  document.getElementById('crashBetPlus').addEventListener('click', function () {
    if (round) return;
    bet = Math.min(MAX_BET, bet + BET_STEP); renderBet(); window.AudioFX.click();
  });

  function addHistory(v) {
    history.unshift(v);
    if (history.length > 10) history.pop();
    historyEl.innerHTML = history.map(function (h) {
      const cls = h >= 2 ? 'green' : 'red';
      return '<span class="history-pill ' + cls + '">' + h.toFixed(2) + '</span>';
    }).join('');
  }

  placeBtn.addEventListener('click', function () {
    if (round) return;
    if (!Wallet.canAfford(bet)) {
      window.showToast('Not enough virtual chips. Reset your demo wallet or claim the daily bonus!', 'bad');
      return;
    }
    Wallet.placeBet(bet);

    const crashPoint = drawCrashPoint();
    round = { bet: bet, crashPoint: crashPoint, startTime: performance.now(), points: [] };

    multEl.textContent = '1.00×';
    multEl.className = 'crash-multiplier';
    messageEl.textContent = 'Live! Cash out before the bust…';
    placeBtn.disabled = true;
    cashoutBtn.disabled = false;
    window.AudioFX.spin();

    round.raf = requestAnimationFrame(tick);
  });

  function tick(now) {
    if (!round) return;
    const elapsed = (now - round.startTime) / 1000;
    const m = multiplierAt(elapsed);
    round.points.push({ t: elapsed, m: m });
    if (round.points.length > 900) round.points.shift();

    if (m >= round.crashPoint) {
      // BUST
      const bust = round.crashPoint;
      drawScene(round.points.concat([{ t: elapsed, m: bust }]), true);
      multEl.textContent = bust.toFixed(2) + '×';
      multEl.className = 'crash-multiplier busted';
      messageEl.textContent = 'BUSTED at ' + bust.toFixed(2) + '× — bet lost.';
      addHistory(bust);
      window.AudioFX.bust();
      window.showToast('Crashed at ' + bust.toFixed(2) + '× — bet lost.', 'bad');
      endRound();
      return;
    }

    multEl.textContent = m.toFixed(2) + '×';
    drawScene(round.points, false);
    round.raf = requestAnimationFrame(tick);
  }

  cashoutBtn.addEventListener('click', function () {
    if (!round) return;
    cancelAnimationFrame(round.raf);
    const elapsed = (performance.now() - round.startTime) / 1000;
    const m = Math.max(1, Math.floor(multiplierAt(elapsed) * 100) / 100);
    const win = Math.floor(round.bet * m * 100) / 100;
    Wallet.payout(win);
    addHistory(round.crashPoint);

    multEl.textContent = m.toFixed(2) + '×';
    multEl.className = 'crash-multiplier cashed';
    messageEl.textContent = 'Cashed out at ' + m.toFixed(2) + '× — +' + Math.floor(win - round.bet).toLocaleString('en-US') + ' profit.';
    if (m >= 2) window.AudioFX.bigWin(); else window.AudioFX.cashout();
    window.showToast('Cashed out at ' + m.toFixed(2) + '×: +' + Math.floor(win).toLocaleString('en-US') + ' virtual chips returned', 'good');
    endRound();
  });

  function endRound() {
    round = null;
    placeBtn.disabled = false;
    cashoutBtn.disabled = true;
  }

  renderBet();
})();
