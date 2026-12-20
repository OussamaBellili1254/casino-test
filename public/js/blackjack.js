// Goldplay — Blackjack vs the house. Dealer stands on all 17s, BJ pays 3:2. Demo only.
(function () {
  'use strict';

  const MIN_BET = 10, MAX_BET = 500, BET_STEP = 10;
  const SUITS = ['♠', '♥', '♦', '♣'];
  const RANKS = [
    { r: 'A', v: 11 }, { r: '2', v: 2 }, { r: '3', v: 3 }, { r: '4', v: 4 },
    { r: '5', v: 5 }, { r: '6', v: 6 }, { r: '7', v: 7 }, { r: '8', v: 8 },
    { r: '9', v: 9 }, { r: '10', v: 10 }, { r: 'J', v: 10 }, { r: 'Q', v: 10 }, { r: 'K', v: 10 },
  ];

  const dealerCardsEl = document.getElementById('dealerCards');
  const playerCardsEl = document.getElementById('playerCards');
  const dealerTotalEl = document.getElementById('dealerTotal');
  const playerTotalEl = document.getElementById('playerTotal');
  const messageEl = document.getElementById('bjMessage');
  const betEl = document.getElementById('bjBet');
  const dealBtn = document.getElementById('bjDealBtn');
  const hitBtn = document.getElementById('bjHitBtn');
  const standBtn = document.getElementById('bjStandBtn');
  const doubleBtn = document.getElementById('bjDoubleBtn');

  let bet = 50;        // configured bet between rounds (what the stepper edits)
  let liveBet = 50;    // actual stake for the active round (doubles on double-down)
  let shoe = [];
  let playerHand = [];
  let dealerHand = [];
  let roundActive = false;
  let holeHidden = true;

  freshShoe();

  function freshShoe() {
    shoe = [];
    for (const suit of SUITS) {
      for (const rank of RANKS) shoe.push({ rank: rank.r, value: rank.v, suit: suit });
    }
    for (let i = shoe.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shoe[i]; shoe[i] = shoe[j]; shoe[j] = tmp;
    }
  }

  function draw() {
    if (shoe.length < 15) freshShoe();
    return shoe.pop();
  }

  function handValue(hand) {
    let total = 0, aces = 0;
    for (const c of hand) {
      total += c.value;
      if (c.rank === 'A') aces++;
    }
    while (total > 21 && aces > 0) { total -= 10; aces--; }
    return total;
  }

  function isBlackjack(hand) { return hand.length === 2 && handValue(hand) === 21; }

  function cardEl(card, faceDown) {
    const div = document.createElement('div');
    if (faceDown) {
      div.className = 'playing-card back';
      return div;
    }
    const red = card.suit === '♥' || card.suit === '♦';
    div.className = 'playing-card' + (red ? ' red' : '');
    div.innerHTML =
      '<div class="rank">' + card.rank + '</div>' +
      '<div class="suit">' + card.suit + '</div>' +
      '<div class="rank-bottom">' + card.rank + '</div>';
    return div;
  }

  function render() {
    dealerCardsEl.innerHTML = '';
    dealerHand.forEach(function (c, i) {
      dealerCardsEl.appendChild(cardEl(c, holeHidden && i === 1));
    });
    playerCardsEl.innerHTML = '';
    playerHand.forEach(function (c) { playerCardsEl.appendChild(cardEl(c, false)); });

    dealerTotalEl.textContent = dealerHand.length === 0
      ? ''
      : holeHidden
        ? String(dealerHand[0].rank === 'A' ? 11 : dealerHand[0].value)
        : String(handValue(dealerHand));
    playerTotalEl.textContent = playerHand.length ? String(handValue(playerHand)) : '';

    const canAct = roundActive;
    hitBtn.disabled = !canAct;
    standBtn.disabled = !canAct;
    doubleBtn.disabled = !canAct || playerHand.length !== 2 || !Wallet.canAfford(liveBet);
    dealBtn.disabled = roundActive;
  }

  function setMessage(text, kind) {
    messageEl.textContent = text;
    messageEl.className = 'bj-message' + (kind ? ' ' + kind : '');
  }

  function endRound(result) {
    roundActive = false;
    holeHidden = false;
    switch (result) {
      case 'player-bj':
        Wallet.payout(Math.floor(liveBet * 2.5)); // returned stake + 3:2 profit
        setMessage('BLACKJACK! You win ' + Math.floor(liveBet * 1.5) + '.', 'win');
        window.AudioFX.bigWin();
        break;
      case 'dealer-bj':
        setMessage('Dealer has blackjack. You lose.', 'lose');
        window.AudioFX.lose();
        break;
      case 'player-bust':
        setMessage('Bust! You went over 21.', 'lose');
        window.AudioFX.lose();
        break;
      case 'dealer-bust':
        Wallet.payout(liveBet * 2);
        setMessage('Dealer busts! You win ' + liveBet + '.', 'win');
        window.AudioFX.win();
        break;
      case 'player':
        Wallet.payout(liveBet * 2);
        setMessage('You win ' + liveBet + '!', 'win');
        window.AudioFX.win();
        break;
      case 'dealer':
        setMessage('Dealer wins.', 'lose');
        window.AudioFX.lose();
        break;
      case 'push':
        Wallet.payout(liveBet); // stake back
        setMessage('Push — bet returned.', 'push');
        window.AudioFX.click();
        break;
    }
    render();
  }

  function dealerPlayThenResolve() {
    holeHidden = false;
    while (handValue(dealerHand) < 17) dealerHand.push(draw());
    const pv = handValue(playerHand), dv = handValue(dealerHand);
    if (dv > 21) return endRound('dealer-bust');
    if (pv > dv) return endRound('player');
    if (dv > pv) return endRound('dealer');
    return endRound('push');
  }

  dealBtn.addEventListener('click', function () {
    if (roundActive) return;
    if (!Wallet.canAfford(bet)) {
      window.showToast('Not enough virtual chips. Reset your demo wallet or claim the daily bonus!', 'bad');
      return;
    }
    Wallet.placeBet(bet);
    liveBet = bet;

    playerHand = [draw(), draw()];
    dealerHand = [draw(), draw()];
    roundActive = true;
    holeHidden = true;
    window.AudioFX.card();

    const playerBJ = isBlackjack(playerHand);
    const dealerBJ = isBlackjack(dealerHand);

    if (playerBJ || dealerBJ) {
      if (playerBJ && dealerBJ) return endRound('push');
      if (playerBJ) return endRound('player-bj');
      return endRound('dealer-bj');
    }

    setMessage('Your move: Hit, Stand, or Double.');
    render();
  });

  hitBtn.addEventListener('click', function () {
    if (!roundActive) return;
    playerHand.push(draw());
    window.AudioFX.card();
    if (handValue(playerHand) > 21) return endRound('player-bust');
    render();
  });

  standBtn.addEventListener('click', function () {
    if (!roundActive) return;
    dealerPlayThenResolve();
  });

  doubleBtn.addEventListener('click', function () {
    if (!roundActive || playerHand.length !== 2) return;
    if (!Wallet.placeBet(liveBet)) {
      window.showToast('Not enough chips to double down.', 'bad');
      return;
    }
    liveBet += liveBet; // double the live stake
    playerHand.push(draw());
    window.AudioFX.card();
    if (handValue(playerHand) > 21) return endRound('player-bust');
    dealerPlayThenResolve();
  });

  document.getElementById('bjBetMinus').addEventListener('click', function () {
    if (roundActive) return;
    bet = Math.max(MIN_BET, bet - BET_STEP);
    betEl.textContent = bet;
    window.AudioFX.click();
  });
  document.getElementById('bjBetPlus').addEventListener('click', function () {
    if (roundActive) return;
    bet = Math.min(MAX_BET, bet + BET_STEP);
    betEl.textContent = bet;
    window.AudioFX.click();
  });

  render();
})();
