/* ============================================
   HEARTBEAT SHOOTER — Main Controller
   ============================================ */
import './style.css';
import { Game } from './src/engine.js';
import { AudioEngine } from './src/audio.js';

// ═══════════════════════════════════════
//  DOM REFS
// ═══════════════════════════════════════
const $ = id => document.getElementById(id);

const container      = $('game-container');
const canvas         = $('game-canvas');
const entryScreen    = $('entry-screen');
const gameoverScreen = $('gameover-screen');
const startBtn       = $('start-btn');
const retryBtn       = $('retry-btn');
const screenFlash    = $('screen-flash');

// HUD
const hud            = $('hud');
const hudScore       = $('hud-score');
const hudWave        = $('hud-wave');
const hudCombo       = $('hud-combo');
const hudMulti       = $('hud-multi');
const livesBar       = $('lives-bar');
const powerupInd     = $('powerup-indicator');

// Wave announce
const waveAnnounce   = $('wave-announce');
const waveNumber     = $('wave-number');
const waveSub        = $('wave-sub');

// Game over
const finalScore     = $('final-score');
const bestScoreEl    = $('best-score');
const finalWave      = $('final-wave');
const finalKills     = $('final-kills');
const finalAccuracy  = $('final-accuracy');
const finalCombo     = $('final-combo');
const newRecordEl    = $('new-record');

// ═══════════════════════════════════════
//  ENGINES
// ═══════════════════════════════════════
const game  = new Game(canvas);
const audio = new AudioEngine();

// ═══════════════════════════════════════
//  SCREEN MANAGEMENT
// ═══════════════════════════════════════
function showScreen(name) {
  entryScreen.classList.remove('active');
  gameoverScreen.classList.remove('active');
  hud.classList.add('hidden');

  switch (name) {
    case 'entry':
      entryScreen.classList.add('active');
      break;
    case 'game':
      hud.classList.remove('hidden');
      break;
    case 'gameover':
      gameoverScreen.classList.add('active');
      break;
  }
}

// ═══════════════════════════════════════
//  LIVES RENDERING
// ═══════════════════════════════════════
function renderLives(current, max) {
  livesBar.innerHTML = '';
  for (let i = 0; i < max; i++) {
    const span = document.createElement('span');
    span.className = 'life-heart' + (i >= current ? ' lost' : '');
    span.textContent = '♥';
    livesBar.appendChild(span);
  }
}

// ═══════════════════════════════════════
//  GAME CALLBACKS
// ═══════════════════════════════════════
game.onScoreChange = (score) => {
  hudScore.textContent = score.toLocaleString();
};

game.onComboChange = (combo, multi) => {
  hudCombo.textContent = combo;
  hudMulti.textContent = `×${multi}`;
  hudCombo.classList.remove('bump');
  void hudCombo.offsetWidth;
  if (combo > 0) hudCombo.classList.add('bump');
};

game.onWaveChange = (wave) => {
  hudWave.textContent = `WAVE ${wave}`;
};

game.onLifeChange = (lives, max) => {
  renderLives(lives, max);
  if (lives < max) audio.playDamage();
};

game.onGameOver = (stats) => {
  audio.playGameOver();
  setTimeout(() => {
    finalScore.textContent = stats.score.toLocaleString();
    bestScoreEl.textContent = stats.highScore.toLocaleString();
    finalWave.textContent = stats.wave;
    finalKills.textContent = stats.kills;
    finalAccuracy.textContent = `${stats.accuracy}%`;
    finalCombo.textContent = stats.maxCombo;

    if (stats.isRecord) {
      newRecordEl.classList.remove('hidden');
    } else {
      newRecordEl.classList.add('hidden');
    }

    // Generate a future date (1 to 90 days from now)
    const today = new Date();
    const futureDays = Math.floor(Math.random() * 90) + 1;
    const futureDate = new Date(today.getTime() + (futureDays * 24 * 60 * 60 * 1000));
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const dateString = `${months[futureDate.getMonth()]} ${futureDate.getDate()}`;

    // Setup Unified Oracle Pool
    const oracleMsgs = [
      // Universe / General Life
      "Great things are coming your way.",
      "Embrace the chaos. It's clearing a path.",
      "You are exactly where you need to be right now.",
      "A surprise plot twist is imminent.",
      "Stop overthinking it. The answer is yes.",
      "The universe is conspiring in your favor.",
      "Let go of what you can't control.",
      "Take the risk or lose the chance.",
      
      // Love
      "Someone who caught your eye hasn't forgotten you.",
      "A seemingly random text will change everything.",
      "Your weirdest habit is exactly what they will love.",
      "Expect undeniable chemistry where you least expect it.",
      "A past connection is thinking about reaching out.",

      // Subtle Warnings
      "Do not ignore the red flags you are seeing.",
      "Protect your energy in the coming weeks.",
      "Be careful what you say yes to. Space out your commitments.",
      "Trust your gut instinct about that one specific person.",
      "Do not reply to that message tonight.",

      // Date Specific
      `Someone will reach out to you around ${dateString}.`,
      `A major energy shift is coming before ${dateString}.`,
      `Pay very close attention to the events of ${dateString}.`,
      `An unexpected romantic door will open on ${dateString}.`,
      `Your lucky day is approaching: ${dateString}.`,
      `Be cautious of sudden choices on ${dateString}.`
    ];
    
    // Choose one message
    let msg = oracleMsgs[Math.floor(Math.random() * oracleMsgs.length)];

    // 25% chance to append an extra date prediction to a non-date message to spice it up
    if (!msg.includes(dateString) && Math.random() < 0.25) {
        const connectors = [" Mark your calendar for", " Keep an eye out on", " Things will make sense by"];
        const connector = connectors[Math.floor(Math.random() * connectors.length)];
        msg += `${connector} ${dateString}.`;
    }

    $('universe-message').textContent = msg;

    const uQuotes = [
      "Breathe and release.",
      "Stay spicy.",
      "Trust the process.",
      "Protect your peace.",
      "Eyes forward."
    ];
    $('pred-universe-quote').textContent = '"' + uQuotes[Math.floor(Math.random() * uQuotes.length)] + '"';

    showScreen('gameover');
  }, 600);
};

game.onWaveAnnounce = (wave) => {
  audio.playWaveStart();

  const subs = ['survive', 'hold the line', 'stay sharp', 'brace yourself', 'no mercy', 'chaos incoming', 'feel the beat', 'don\'t blink'];
  waveNumber.textContent = `WAVE ${wave}`;
  waveSub.textContent = subs[Math.min(wave - 1, subs.length - 1)];

  waveAnnounce.classList.remove('hidden');
  waveAnnounce.style.animation = 'none';
  void waveAnnounce.offsetWidth;
  waveAnnounce.style.animation = '';

  setTimeout(() => waveAnnounce.classList.add('hidden'), 2500);
};

game.onPowerup = (data) => {
  if (data) {
    audio.playPowerup();
    powerupInd.textContent = `${data.symbol} ${data.name}`;
    powerupInd.classList.add('visible');
  } else {
    powerupInd.classList.remove('visible');
  }
};

game.onScreenFlash = (type) => {
  screenFlash.className = '';
  void screenFlash.offsetWidth;
  screenFlash.classList.add(`flash-${type}`);
  setTimeout(() => screenFlash.className = '', 350);
};

// ═══════════════════════════════════════
//  INPUT
// ═══════════════════════════════════════
canvas.addEventListener('mousemove', (e) => {
  game.setMouse(e.clientX, e.clientY);
});

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const t = e.touches[0];
  game.setMouse(t.clientX, t.clientY);
}, { passive: false });

canvas.addEventListener('mousedown', (e) => {
  e.preventDefault();
  if (game.state === 'playing') {
    game.setMouseDown(true);
    audio.playShoot();
  }
});

canvas.addEventListener('mouseup', () => {
  game.setMouseDown(false);
});

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const t = e.touches[0];
  game.setMouse(t.clientX, t.clientY);
  if (game.state === 'playing') {
    game.setMouseDown(true);
    audio.playShoot();
  }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  game.setMouseDown(false);
}, { passive: false });

// Prevent context menu
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ═══════════════════════════════════════
//  START / RETRY
// ═══════════════════════════════════════
function startGame() {
  audio.init();
  audio.resume();
  game.start();
  showScreen('game');
}

startBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  startGame();
});

retryBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  startGame();
});

// Keyboard: Space/Enter to start/retry
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (entryScreen.classList.contains('active') || gameoverScreen.classList.contains('active')) {
      e.preventDefault();
      startGame();
    }
  }
});

// ═══════════════════════════════════════
//  GAME LOOP
// ═══════════════════════════════════════
let lastTime = 0;
let shootSoundCooldown = 0;

function loop(timestamp) {
  const dt = lastTime ? Math.min(timestamp - lastTime, 50) : 16;
  lastTime = timestamp;

  if (game.state === 'playing') {
    game.update(dt);
    game.render();

    // Continuous shoot sound (throttled)
    shootSoundCooldown -= dt;
    if (game.mouseDown && shootSoundCooldown <= 0) {
      // The engine handles actual bullet creation, we just play sound
      shootSoundCooldown = 180;
    }
  } else if (game.state === 'idle') {
    game.renderIdle();
  } else if (game.state === 'gameover') {
    // Keep rendering particles/stars
    game.render();
  }

  requestAnimationFrame(loop);
}

// Kick off
showScreen('entry');
requestAnimationFrame(loop);
