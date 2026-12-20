// Goldplay — virtual wallet. localStorage persistence. Chips have NO real value.
(function () {
  'use strict';

  const KEY_BALANCE = 'goldplay_balance';
  const KEY_STATS = 'goldplay_stats';
  const KEY_DAILY = 'goldplay_daily';
  const KEY_WAGERED_SESSION_START = 'goldplay_session_start_balance';
  const STARTING_BALANCE = 1000;
  const DAILY_BONUS = 500;
  const DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;

  function readNum(key, fallback) {
    try {
      const v = parseFloat(localStorage.getItem(key));
      return Number.isFinite(v) ? v : fallback;
    } catch (_) { return fallback; }
  }

  function readStats() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY_STATS) || '{}');
      return {
        wagered: Number(s.wagered) || 0,
        biggestWin: Number(s.biggestWin) || 0,
        rounds: Number(s.rounds) || 0,
      };
    } catch (_) {
      return { wagered: 0, biggestWin: 0, rounds: 0 };
    }
  }

  function writeStats(s) {
    try { localStorage.setItem(KEY_STATS, JSON.stringify(s)); } catch (_) {}
  }

  function emit() {
    window.dispatchEvent(new CustomEvent('walletchange'));
  }

  const Wallet = {
    STARTING_BALANCE,
    DAILY_BONUS,

    balance: function () {
      return Math.max(0, Math.round(readNum(KEY_BALANCE, STARTING_BALANCE)));
    },

    setBalance: function (n) {
      try { localStorage.setItem(KEY_BALANCE, String(Math.max(0, Math.round(n)))); } catch (_) {}
      emit();
    },

    canAfford: function (n) { return this.balance() >= n; },

    // Records the wager and deducts it. Returns true if the bet was placed.
    placeBet: function (n) {
      n = Math.round(n);
      if (n <= 0 || !this.canAfford(n)) return false;
      this.setBalance(this.balance() - n);
      const s = readStats();
      s.wagered += n;
      s.rounds += 1;
      writeStats(s);
      emit();
      return true;
    },

    // Credits winnings; tracks biggest single credit as a "win" for stats.
    payout: function (n) {
      n = Math.round(n);
      if (n <= 0) return;
      this.setBalance(this.balance() + n);
      const s = readStats();
      if (n > s.biggestWin) { s.biggestWin = n; writeStats(s); }
      emit();
    },

    stats: function () { return readStats(); },

    sessionStartBalance: function () {
      try {
        const v = parseFloat(sessionStorage.getItem(KEY_WAGERED_SESSION_START));
        if (Number.isFinite(v)) return v;
        sessionStorage.setItem(KEY_WAGERED_SESSION_START, String(this.balance()));
      } catch (_) { /* ignore */ }
      return this.balance();
    },

    reset: function () {
      this.setBalance(STARTING_BALANCE);
      writeStats({ wagered: 0, biggestWin: 0, rounds: 0 });
      try { sessionStorage.removeItem(KEY_WAGERED_SESSION_START); } catch (_) {}
      emit();
    },

    dailyBonusAvailableAt: function () {
      const last = readNum(KEY_DAILY, 0);
      return last + DAILY_WINDOW_MS;
    },

    claimDailyBonus: function () {
      const now = Date.now();
      const last = readNum(KEY_DAILY, 0);
      if (now - last < DAILY_WINDOW_MS) {
        return { ok: false, availableAt: last + DAILY_WINDOW_MS };
      }
      try { localStorage.setItem(KEY_DAILY, String(now)); } catch (_) {}
      this.setBalance(this.balance() + DAILY_BONUS);
      return { ok: true, amount: DAILY_BONUS };
    },
  };

  window.Wallet = Wallet;
})();
