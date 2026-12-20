// Goldplay — app shell: navigation, wallet UI, toast, stats, daily bonus.
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- toast ---------- */
  const toastEl = $('#toast');
  let toastTimer = null;
  function showToast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 3200);
  }
  window.showToast = showToast;

  /* ---------- navigation ---------- */
  const tabs = $$('.nav-tab');
  const views = $$('.view');

  function goto(name) {
    tabs.forEach(function (t) { t.classList.toggle('active', t.dataset.view === name); });
    views.forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + name); });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () { window.AudioFX.click(); goto(t.dataset.view); });
  });
  $$('[data-goto]').forEach(function (el) {
    el.addEventListener('click', function () { goto(el.dataset.goto); });
  });
  window.goldplayGoto = goto;

  /* ---------- wallet UI ---------- */
  const balanceEl = $('#balanceAmount');
  const balanceChip = balanceEl.closest('.balance-chip');
  const statWagered = $('#statWagered');
  const statBiggestWin = $('#statBiggestWin');
  const statRounds = $('#statRounds');
  const statNet = $('#statNet');

  const fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };

  function renderWallet() {
    const bal = Wallet.balance();
    balanceEl.textContent = fmt(bal);
    balanceChip.classList.add('bump');
    setTimeout(function () { balanceChip.classList.remove('bump'); }, 160);

    const s = Wallet.stats();
    statWagered.textContent = fmt(s.wagered);
    statBiggestWin.textContent = fmt(s.biggestWin);
    statRounds.textContent = fmt(s.rounds);
    const net = bal - Wallet.sessionStartBalance();
    statNet.textContent = (net >= 0 ? '+' : '') + fmt(net);
    statNet.style.color = net >= 0 ? '#7dffb0' : '#ffb3a7';
  }

  window.addEventListener('walletchange', renderWallet);

  /* ---------- sound toggle ---------- */
  const soundBtn = $('#soundToggle');
  function syncSoundIcon() { soundBtn.textContent = window.AudioFX.isEnabled() ? '🔊' : '🔇'; }
  soundBtn.addEventListener('click', function () {
    window.AudioFX.toggle();
    syncSoundIcon();
    window.AudioFX.click();
  });
  syncSoundIcon();

  /* ---------- daily bonus ---------- */
  const dailyBtn = $('#dailyBonusBtn');
  dailyBtn.addEventListener('click', function () {
    const res = Wallet.claimDailyBonus();
    if (res.ok) {
      window.AudioFX.coin();
      showToast('Daily bonus claimed: +' + fmt(res.amount) + ' chips (virtual, of course).', 'good');
    } else {
      const hours = Math.ceil((res.availableAt - Date.now()) / 3600000);
      showToast('Daily bonus already claimed. Come back in ~' + hours + 'h.', 'bad');
    }
    renderWallet();
  });

  /* ---------- reset demo ---------- */
  $('#resetDemoBtn').addEventListener('click', function () {
    Wallet.reset();
    window.AudioFX.click();
    showToast('Demo reset: wallet back to 1,000 virtual chips.', 'good');
    renderWallet();
  });

  renderWallet();
})();
