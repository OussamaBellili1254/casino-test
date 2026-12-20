// Goldplay — Lucky Sevens: 3×3 slot, 5 paylines, weighted RNG. Demo only.
(function () {
  'use strict';

  const SYMBOLS = [
    { icon: '🍒', weight: 26, pays: 2 },
    { icon: '🍋', weight: 22, pays: 3 },
    { icon: '🔔', weight: 18, pays: 4 },
    { icon: '⭐', weight: 14, pays: 6 },
    { icon: '💎', weight: 9,  pays: 12 },
    { icon: '7️⃣', weight: 5,  pays: 20 },
  ];
  const TOTAL_WEIGHT = SYMBOLS.reduce(function (s, x) { return s + x.weight; }, 0);
  const LINES = [
    [0, 1, 2], // top row
    [3, 4, 5], // middle row
    [6, 7, 8], // bottom row
    [0, 4, 8], // diagonal ↘
    [2, 4, 6], // diagonal ↙
  ];
  const MIN_BET = 10, MAX_BET = 500, BET_STEP = 10;

  const gridEl = document.getElementById('slotGrid');
  const winLineEl = document.getElementById('slotWinLine');
  const spinBtn = document.getElementById('slotSpinBtn');
  const betEl = document.getElementById('slotBet');
  const paytableEl = document.getElementById('slotPaytable');

  let bet = 50;
  let spinning = false;

  // build grid cells
  const cells = [];
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement('div');
    cell.className = 'slot-cell';
    cell.textContent = SYMBOLS[i % SYMBOLS.length].icon;
    gridEl.appendChild(cell);
    cells.push(cell);
  }

  // build paytable
  paytableEl.innerHTML = SYMBOLS.map(function (s) {
    return '<tr><td>' + s.icon + ' ' + s.icon + ' ' + s.icon + '</td><td>' + s.pays + '× bet</td></tr>';
  }).join('');

  function randomSymbol() {
    let r = Math.random() * TOTAL_WEIGHT;
    for (const s of SYMBOLS) {
      r -= s.weight;
      if (r <= 0) return s;
    }
    return SYMBOLS[0];
  }

  function renderBet() { betEl.textContent = bet; }

  document.getElementById('slotBetMinus').addEventListener('click', function () {
    bet = Math.max(MIN_BET, bet - BET_STEP);
    renderBet(); window.AudioFX.click();
  });
  document.getElementById('slotBetPlus').addEventListener('click', function () {
    bet = Math.min(MAX_BET, bet + BET_STEP);
    renderBet(); window.AudioFX.click();
  });

  spinBtn.addEventListener('click', function () {
    if (spinning) return;
    if (!Wallet.canAfford(bet)) {
      window.showToast('Not enough virtual chips. Reset your demo wallet or claim the daily bonus!', 'bad');
      return;
    }
    Wallet.placeBet(bet);
    spinning = true;
    spinBtn.disabled = true;
    winLineEl.textContent = 'No more bets…';
    cells.forEach(function (c) { c.classList.remove('win-flash'); c.classList.add('spinning'); c.textContent = randomSymbol().icon; });
    window.AudioFX.spin();

    const result = Array.from({ length: 9 }, randomSymbol);

    // settle columns left to right for a tactile feel
    [0, 1, 2].forEach(function (col) {
      setTimeout(function () {
        for (let row = 0; row < 3; row++) {
          const idx = row * 3 + col;
          cells[idx].classList.remove('spinning');
          cells[idx].textContent = result[idx].icon;
        }
        window.AudioFX.tick();
        if (col === 2) finish(result);
      }, 420 + col * 320);
    });
  });

  function finish(result) {
    let totalWin = 0;
    const winningCells = new Set();
    LINES.forEach(function (line) {
      const [a, b, c] = line;
      if (result[a].icon === result[b].icon && result[b].icon === result[c].icon) {
        totalWin += result[a].pays * bet;
        line.forEach(function (idx) { winningCells.add(idx); });
      }
    });

    if (totalWin > 0) {
      Wallet.payout(totalWin);
      winningCells.forEach(function (idx) { cells[idx].classList.add('win-flash'); });
      if (totalWin >= bet * 10) window.AudioFX.bigWin(); else window.AudioFX.win();
      winLineEl.textContent = 'WINNER! +' + totalWin.toLocaleString('en-US') + ' chips';
      window.showToast('Slot payout: +' + totalWin.toLocaleString('en-US') + ' virtual chips', 'good');
    } else {
      window.AudioFX.lose();
      winLineEl.textContent = 'No win this time — spin again!';
    }

    spinning = false;
    spinBtn.disabled = false;
  }

  renderBet();
})();
