// Goldplay — European roulette (single zero). Canvas wheel. Demo only.
(function () {
  'use strict';

  const WHEEL = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  const REDS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  const MIN_BET = 10, MAX_BET = 500, BET_STEP = 10;

  const canvas = document.getElementById('rouletteWheel');
  const ctx = canvas.getContext('2d');
  const messageEl = document.getElementById('rouletteMessage');
  const betEl = document.getElementById('rouletteBet');
  const spinBtn = document.getElementById('rouletteSpinBtn');
  const historyEl = document.getElementById('rouletteHistory');
  const straightInput = document.getElementById('straightNumber');

  let bet = 50;
  let selectedBet = 'red';
  let rotation = 0; // radians, current wheel angle
  let spinning = false;
  const history = [];

  /* ----- wheel rendering ----- */
  const SIZE = canvas.width;
  const C = SIZE / 2;
  const R_OUTER = C - 6;
  const R_INNER = C * 0.62;
  const R_HUB = C * 0.16;
  const SEG = (Math.PI * 2) / WHEEL.length;

  function pocketColor(n) {
    if (n === 0) return '#1e8449';
    return REDS.has(n) ? '#c0392b' : '#1b1b1b';
  }

  function drawWheel(angle) {
    ctx.clearRect(0, 0, SIZE, SIZE);

    // outer rim
    ctx.beginPath();
    ctx.arc(C, C, R_OUTER, 0, Math.PI * 2);
    ctx.fillStyle = '#3a2f10';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#d4af37';
    ctx.stroke();

    // pockets
    for (let i = 0; i < WHEEL.length; i++) {
      const start = angle + i * SEG;
      const end = start + SEG;
      ctx.beginPath();
      ctx.arc(C, C, R_OUTER - 8, start, end);
      ctx.arc(C, C, R_INNER, end, start, true);
      ctx.closePath();
      ctx.fillStyle = pocketColor(WHEEL[i]);
      ctx.fill();

      // number label
      ctx.save();
      ctx.translate(C, C);
      ctx.rotate(start + SEG / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f5f2e6';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.fillText(String(WHEEL[i]), R_OUTER - 14, 4);
      ctx.restore();
    }

    // inner cone
    const grad = ctx.createRadialGradient(C, C, R_HUB * 0.4, C, C, R_INNER);
    grad.addColorStop(0, '#f5d76e');
    grad.addColorStop(0.35, '#d4af37');
    grad.addColorStop(1, '#7a5d12');
    ctx.beginPath();
    ctx.arc(C, C, R_INNER - 2, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#5c4a0e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // hub
    ctx.beginPath();
    ctx.arc(C, C, R_HUB, 0, Math.PI * 2);
    ctx.fillStyle = '#141414';
    ctx.fill();
    ctx.strokeStyle = '#f5d76e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#f5d76e';
    ctx.font = '900 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOLDPLAY', C, C);
  }

  drawWheel(rotation);

  /* ----- bet selection ----- */
  const rbetButtons = Array.from(document.querySelectorAll('.rbet[data-rbet]'));
  rbetButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      selectedBet = btn.dataset.rbet;
      rbetButtons.forEach(function (b) { b.classList.toggle('selected', b === btn); });
      window.AudioFX.click();
      messageEl.textContent = betLabel() + ' selected — press SPIN.';
    });
  });

  function betLabel() {
    if (selectedBet === 'straight') return 'Straight on ' + straightInput.value;
    return document.querySelector('.rbet[data-rbet="' + selectedBet + '"]').textContent.trim().split('\n')[0];
  }

  document.getElementById('rouletteBetMinus').addEventListener('click', function () {
    bet = Math.max(MIN_BET, bet - BET_STEP); betEl.textContent = bet; window.AudioFX.click();
  });
  document.getElementById('rouletteBetPlus').addEventListener('click', function () {
    bet = Math.min(MAX_BET, bet + BET_STEP); betEl.textContent = bet; window.AudioFX.click();
  });

  /* ----- bet evaluation ----- */
  function straightNumber() {
    const n = parseInt(straightInput.value, 10);
    if (Number.isNaN(n)) return 17;
    return Math.min(36, Math.max(0, n));
  }

  // returns the profit multiplier (e.g. 1 for even-money, 2 for dozen, 35 for straight) or 0 on loss
  function betWins(n) {
    switch (selectedBet) {
      case 'red':   return REDS.has(n) ? 1 : 0;
      case 'black': return (n !== 0 && !REDS.has(n)) ? 1 : 0;
      case 'even':  return (n !== 0 && n % 2 === 0) ? 1 : 0;
      case 'odd':   return (n !== 0 && n % 2 === 1) ? 1 : 0;
      case 'low':   return (n >= 1 && n <= 18) ? 1 : 0;
      case 'high':  return (n >= 19 && n <= 36) ? 1 : 0;
      case 'dozen1':return (n >= 1 && n <= 12) ? 2 : 0;
      case 'dozen2':return (n >= 13 && n <= 24) ? 2 : 0;
      case 'dozen3':return (n >= 25 && n <= 36) ? 2 : 0;
      case 'straight': return n === straightNumber() ? 35 : 0;
      default: return 0;
    }
  }

  function addHistory(n) {
    history.unshift(n);
    if (history.length > 10) history.pop();
    historyEl.innerHTML = history.map(function (v) {
      const cls = v === 0 ? 'green' : REDS.has(v) ? 'red' : 'black';
      return '<span class="history-pill ' + cls + '">' + v + '</span>';
    }).join('');
  }

  /* ----- spin ----- */
  spinBtn.addEventListener('click', function () {
    if (spinning) return;
    if (!Wallet.canAfford(bet)) {
      window.showToast('Not enough virtual chips. Reset your demo wallet or claim the daily bonus!', 'bad');
      return;
    }
    Wallet.placeBet(bet);
    spinning = true;
    spinBtn.disabled = true;

    const resultIndex = Math.floor(Math.random() * WHEEL.length);
    const result = WHEEL[resultIndex];

    // Pointer is fixed at the top (-90°). Rotate the wheel so the result pocket lands under it.
    const pocketCenter = resultIndex * SEG + SEG / 2;
    const pointerAngle = -Math.PI / 2;
    const fullTurns = (5 + Math.floor(Math.random() * 3)) * Math.PI * 2;
    const currentMod = ((rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    // angle we want `rotation` to end at so pocketCenter + finalRotation ≡ pointerAngle (mod 2π)
    let targetMod = ((pointerAngle - pocketCenter) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    let delta = targetMod - currentMod;
    if (delta <= 0) delta += Math.PI * 2;
    const finalRotation = rotation + fullTurns + delta;

    const duration = 4200;
    const startRotation = rotation;
    const startTime = performance.now();

    function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

    window.AudioFX.spin();
    messageEl.textContent = 'No more bets…';

    function frame(now) {
      const t = Math.min(1, (now - startTime) / duration);
      rotation = startRotation + (finalRotation - startRotation) * easeOutCubic(t);
      drawWheel(rotation);
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        rotation = finalRotation;
        drawWheel(rotation);
        settle(result);
      }
    }
    requestAnimationFrame(frame);
  });

  function settle(result) {
    addHistory(result);
    const profitMult = betWins(result);
    if (profitMult > 0) {
      const totalReturn = bet + bet * profitMult; // stake back + winnings
      Wallet.payout(totalReturn);
      const winnings = bet * profitMult;
      if (profitMult >= 10) window.AudioFX.bigWin(); else window.AudioFX.win();
      messageEl.textContent = result + ' — you win ' + winnings.toLocaleString('en-US') + '!';
      window.showToast('Roulette hit ' + result + ': +' + winnings.toLocaleString('en-US') + ' virtual chips', 'good');
    } else {
      window.AudioFX.lose();
      messageEl.textContent = result + ' — no win. Spin again!';
    }
    spinning = false;
    spinBtn.disabled = false;
  }

  straightInput.addEventListener('change', function () {
    straightInput.value = straightNumber();
  });

  renderBetInit();
  function renderBetInit() { betEl.textContent = bet; }
})();
