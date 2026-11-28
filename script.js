'use strict';

// ★ここを自分の「好きなもの」と自己紹介コメントに書き換えるとオリジナルになります！
const ITEMS = [
  { emoji: '☕', name: 'カフェラテ', score: 10, comment: 'カフェラテが好きで、よく作業のお供に飲んでいます！' },
  { emoji: '💻', name: 'プログラミング', score: 15, comment: 'HTML/CSS/JSで動くものを作るのが楽しいです！' },
  { emoji: '🎬', name: '映画鑑賞', score: 10, comment: '休日は映画館でじっくり映画を観るのが好きです。' },
  { emoji: '🍖', name: 'BBQ', score: 15, comment: 'みんなでワイワイ集まるイベントやBBQが大好き！' },
  { emoji: '🍰', name: '甘いもの', score: 10, comment: '頑張った日のご褒美スイーツは欠かせません。' },
  { emoji: '⚡', name: '寝不足', score: -15, comment: 'うわっ、寝不足！夜ふかしには気をつけます…！' }
];

const gameArea = document.getElementById('game-area');
const player = document.getElementById('player');
const scoreEl = document.getElementById('score');
const timeEl = document.getElementById('time');
const bestScoreEl = document.getElementById('best-score');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMessage = document.getElementById('overlay-message');
const startBtn = document.getElementById('start-btn');
const itemCommentEl = document.getElementById('item-comment');

let score = 0;
let timeLeft = 20;
let isPlaying = false;
let playerX = 0;
let activeItems = [];
let spawnTimerId = null;
let countdownTimerId = null;
let animationFrameId = null;

// ベストスコアの読み込み
const STORAGE_KEY = 'profile_catch_game_best';
let bestScore = Number(localStorage.getItem(STORAGE_KEY)) || 0;
bestScoreEl.textContent = String(bestScore);

function initPlayerPosition() {
  playerX = gameArea.clientWidth / 2;
  updatePlayerPosition();
}

function updatePlayerPosition() {
  const halfWidth = player.offsetWidth / 2;
  const minX = halfWidth;
  const maxX = gameArea.clientWidth - halfWidth;
  playerX = Math.max(minX, Math.min(maxX, playerX));
  player.style.left = `${playerX}px`;
}

// マウス・タッチ操作
function moveByPointer(clientX) {
  if (!isPlaying) return;
  const rect = gameArea.getBoundingClientRect();
  playerX = clientX - rect.left;
  updatePlayerPosition();
}

gameArea.addEventListener('mousemove', (e) => {
  moveByPointer(e.clientX);
});

gameArea.addEventListener('touchmove', (e) => {
  if (e.touches.length > 0) {
    moveByPointer(e.touches[0].clientX);
  }
}, { passive: true });

// キーボード操作（← →）
document.addEventListener('keydown', (e) => {
  if (!isPlaying) return;
  const step = 28;
  if (e.key === 'ArrowLeft') {
    playerX -= step;
    updatePlayerPosition();
  } else if (e.key === 'ArrowRight') {
    playerX += step;
    updatePlayerPosition();
  }
});

// アイテム生成
function spawnItem() {
  if (!isPlaying) return;
  const data = ITEMS[Math.floor(Math.random() * ITEMS.length)];
  const el = document.createElement('div');
  el.className = 'falling-item';
  el.textContent = data.emoji;

  const margin = 24;
  const x = margin + Math.random() * (gameArea.clientWidth - margin * 2);
  el.style.left = `${x}px`;
  gameArea.appendChild(el);

  // 残り時間が少なくなるほど少し速くなる
  const speedBonus = (20 - timeLeft) * 0.08;
  activeItems.push({
    el,
    x,
    y: -30,
    speed: 2.6 + Math.random() * 1.8 + speedBonus,
    data
  });
}

// 得点ポップアップ演出
function showScorePopup(x, y, points) {
  const popup = document.createElement('div');
  popup.className = points >= 0 ? 'score-popup' : 'score-popup minus';
  popup.textContent = points >= 0 ? `+${points}` : `${points}`;
  popup.style.left = `${x}px`;
  popup.style.top = `${y}px`;
  gameArea.appendChild(popup);
  setTimeout(() => popup.remove(), 700);
}

// メインアニメーションループ
function gameLoop() {
  if (!isPlaying) return;

  const playerRect = player.getBoundingClientRect();

  for (let i = activeItems.length - 1; i >= 0; i--) {
    const item = activeItems[i];
    item.y += item.speed;
    item.el.style.top = `${item.y}px`;

    const itemRect = item.el.getBoundingClientRect();

    // 当たり判定
    const isHit =
      itemRect.bottom >= playerRect.top &&
      itemRect.top <= playerRect.bottom &&
      itemRect.right >= playerRect.left &&
      itemRect.left <= playerRect.right;

    if (isHit) {
      score += item.data.score;
      scoreEl.textContent = String(score);
      itemCommentEl.textContent = `【${item.data.emoji} ${item.data.name}】${item.data.comment}`;
      showScorePopup(item.x, item.y, item.data.score);
      item.el.remove();
      activeItems.splice(i, 1);
      continue;
    }

    // 画面外に出たら削除
    if (item.y > gameArea.clientHeight + 20) {
      item.el.remove();
      activeItems.splice(i, 1);
    }
  }

  animationFrameId = requestAnimationFrame(gameLoop);
}

function startGame() {
  // 初期化
  score = 0;
  timeLeft = 20;
  isPlaying = true;
  scoreEl.textContent = '0';
  timeEl.textContent = '20';
  itemCommentEl.textContent = '好きなものをキャッチしてね！';

  activeItems.forEach((item) => item.el.remove());
  activeItems = [];

  overlay.classList.add('hidden');
  initPlayerPosition();

  spawnItem();
  spawnTimerId = setInterval(spawnItem, 650);

  countdownTimerId = setInterval(() => {
    timeLeft -= 1;
    timeEl.textContent = String(timeLeft);
    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);

  animationFrameId = requestAnimationFrame(gameLoop);
}

function endGame() {
  isPlaying = false;
  clearInterval(spawnTimerId);
  clearInterval(countdownTimerId);
  cancelAnimationFrame(animationFrameId);

  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(STORAGE_KEY, String(bestScore));
    bestScoreEl.textContent = String(bestScore);
  }

  let rankMessage = '遊んでくれてありがとうございます！';
  if (score >= 180) {
    rankMessage = 'すごい！私のことを完璧に理解してくれています！';
  } else if (score >= 100) {
    rankMessage = 'ナイスキャッチ！かなり気が合いそうです！';
  }

  overlayTitle.textContent = `タイムアップ！ スコア：${score}点`;
  overlayMessage.textContent = rankMessage;
  startBtn.textContent = 'もう一回遊ぶ';
  overlay.classList.remove('hidden');
}

startBtn.addEventListener('click', startGame);
window.addEventListener('resize', initPlayerPosition);
initPlayerPosition();
