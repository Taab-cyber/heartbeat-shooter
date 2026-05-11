/* ============================================
   HEARTBEAT SHOOTER — Game Engine
   ============================================
   Canvas-based shooter: heart turret at bottom,
   enemies fall from top, shoot them all.
   ============================================ */

// ─── ENEMY TYPES ───
const ENEMY_TYPES = {
  mini: {
    name: 'mini',
    hp: 1,
    speed: 1.5,
    size: 18,
    points: 10,
    color: '#ff4569',
    glowColor: 'rgba(255,69,105,',
    symbol: '♥',
  },
  broken: {
    name: 'broken',
    hp: 2,
    speed: 1.2,
    size: 22,
    points: 25,
    color: '#b744ff',
    glowColor: 'rgba(183,68,255,',
    symbol: '💔',
  },
  dark: {
    name: 'dark',
    hp: 3,
    speed: 0.9,
    size: 28,
    points: 50,
    color: '#444',
    glowColor: 'rgba(100,100,100,',
    symbol: '🖤',
  },
  skull: {
    name: 'skull',
    hp: 1,
    speed: 3,
    size: 16,
    points: 40,
    color: '#ff2d78',
    glowColor: 'rgba(255,45,120,',
    symbol: '☠',
  },
  crystal: {
    name: 'crystal',
    hp: 1,
    speed: 1.8,
    size: 20,
    points: 100,
    color: '#00e5ff',
    glowColor: 'rgba(0,229,255,',
    symbol: '💎',
  },
};

// ─── POWER-UP TYPES ───
const POWERUP_TYPES = {
  rapid: { name: 'RAPID FIRE', duration: 5000, color: '#ffd700', symbol: '⚡' },
  spread: { name: 'SPREAD SHOT', duration: 6000, color: '#00e5ff', symbol: '🔱' },
  pierce: { name: 'PIERCING', duration: 5000, color: '#b744ff', symbol: '🔮' },
  heal: { name: '+1 LIFE', duration: 0, color: '#00e676', symbol: '💚' },
};

// ─── WAVE CONFIG ───
function getWaveConfig(waveNum) {
  const base = 5 + waveNum * 3;
  const spawnInterval = Math.max(300, 1200 - waveNum * 60);

  // Build enemy pool based on wave
  const pool = [{ type: 'mini', weight: 10 }];
  if (waveNum >= 2) pool.push({ type: 'broken', weight: 4 });
  if (waveNum >= 3) pool.push({ type: 'skull', weight: 3 });
  if (waveNum >= 4) pool.push({ type: 'dark', weight: 2 });
  if (waveNum >= 5) pool.push({ type: 'crystal', weight: 1 });

  // Speed multiplier
  const speedMult = 1 + (waveNum - 1) * 0.08;

  return { totalEnemies: base, spawnInterval, pool, speedMult };
}

function pickFromPool(pool) {
  const totalWeight = pool.reduce((s, p) => s + p.weight, 0);
  let r = Math.random() * totalWeight;
  for (const entry of pool) {
    r -= entry.weight;
    if (r <= 0) return entry.type;
  }
  return pool[0].type;
}

// ─── HEART PATH (for drawing) ───
function drawHeart(ctx, x, y, size, color, glow = 0) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 50;
  ctx.scale(s, s);

  if (glow > 0) {
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
  }

  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.bezierCurveTo(-25, -40, -50, -10, -25, 15);
  ctx.lineTo(0, 40);
  ctx.lineTo(25, 15);
  ctx.bezierCurveTo(50, -10, 25, -40, 0, -15);
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

// ─── MAIN GAME CLASS ───
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // State
    this.state = 'idle'; // idle | playing | gameover
    this.player = null;
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.powerups = [];
    this.floatingTexts = [];
    this.stars = [];

    // Scoring
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.multiplier = 1;
    this.kills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.lives = 5;
    this.maxLives = 5;

    // Wave
    this.wave = 0;
    this.waveConfig = null;
    this.enemiesSpawned = 0;
    this.enemiesCleared = 0;
    this.spawnTimer = 0;
    this.waveDelay = 0;
    this.betweenWaves = false;

    // Power-ups
    this.activePowerup = null;
    this.powerupTimer = 0;

    // Shooting
    this.shootCooldown = 0;
    this.baseShootDelay = 180; // ms

    // Input
    this.mouse = { x: 0, y: 0 };
    this.mouseDown = false;

    // High score
    this.highScore = parseInt(localStorage.getItem('heartbeat_shooter_best') || '0', 10);

    // Generate stars
    this._initStars();

    // Callbacks
    this.onScoreChange = null;
    this.onComboChange = null;
    this.onWaveChange = null;
    this.onLifeChange = null;
    this.onGameOver = null;
    this.onWaveAnnounce = null;
    this.onPowerup = null;
    this.onScreenFlash = null;
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.W = this.canvas.width;
    this.H = this.canvas.height;
  }

  _initStars() {
    this.stars = [];
    for (let i = 0; i < 80; i++) {
      this.stars.push({
        x: Math.random() * (this.W || 1920),
        y: Math.random() * (this.H || 1080),
        size: 0.3 + Math.random() * 1.2,
        alpha: 0.1 + Math.random() * 0.4,
        speed: 0.1 + Math.random() * 0.3,
      });
    }
  }

  // ═══════════════════════════════════════
  //  START / RESET
  // ═══════════════════════════════════════
  start() {
    this.state = 'playing';
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.multiplier = 1;
    this.kills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.lives = 5;
    this.maxLives = 5;
    this.wave = 0;
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.powerups = [];
    this.floatingTexts = [];
    this.activePowerup = null;
    this.powerupTimer = 0;
    this.shootCooldown = 0;
    this.betweenWaves = false;

    // Player heart at bottom center
    this.player = {
      x: this.W / 2,
      y: this.H - 60,
      size: 30,
      angle: 0,
      pulsePhase: 0,
    };

    this._initStars();
    this._startNextWave();

    if (this.onLifeChange) this.onLifeChange(this.lives, this.maxLives);
    if (this.onScoreChange) this.onScoreChange(this.score);
    if (this.onComboChange) this.onComboChange(this.combo, this.multiplier);
  }

  _startNextWave() {
    this.wave++;
    this.waveConfig = getWaveConfig(this.wave);
    this.enemiesSpawned = 0;
    this.enemiesCleared = 0;
    this.spawnTimer = 0;
    this.betweenWaves = false;

    if (this.onWaveChange) this.onWaveChange(this.wave);
    if (this.onWaveAnnounce) this.onWaveAnnounce(this.wave);
  }

  // ═══════════════════════════════════════
  //  INPUT
  // ═══════════════════════════════════════
  setMouse(x, y) {
    this.mouse.x = x;
    this.mouse.y = y;
  }

  setMouseDown(down) {
    this.mouseDown = down;
  }

  // ═══════════════════════════════════════
  //  UPDATE (called each frame with deltaTime in ms)
  // ═══════════════════════════════════════
  update(dt) {
    if (this.state !== 'playing') return;

    // ── Player tracking ──
    const targetX = this.mouse.x;
    this.player.x += (targetX - this.player.x) * 0.12;
    this.player.x = Math.max(30, Math.min(this.W - 30, this.player.x));
    this.player.pulsePhase += dt * 0.004;

    // Aim angle towards mouse
    const dx = this.mouse.x - this.player.x;
    const dy = this.mouse.y - this.player.y;
    this.player.angle = Math.atan2(dy, dx);

    // ── Shooting ──
    this.shootCooldown -= dt;
    if (this.mouseDown && this.shootCooldown <= 0) {
      this._shoot();
      const delay = this.activePowerup === 'rapid' ? this.baseShootDelay * 0.35 : this.baseShootDelay;
      this.shootCooldown = delay;
    }

    // ── Spawn enemies ──
    if (this.waveConfig && this.enemiesSpawned < this.waveConfig.totalEnemies) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnEnemy();
        this.spawnTimer = this.waveConfig.spawnInterval;
      }
    }

    // ── Update bullets ──
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * (dt / 16);
      b.y += b.vy * (dt / 16);
      b.life -= dt;

      if (b.y < -20 || b.x < -20 || b.x > this.W + 20 || b.life <= 0) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Hit test against enemies
      let hitEnemy = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        const dist = Math.hypot(b.x - e.x, b.y - e.y);
        if (dist < e.size + 6) {
          e.hp--;
          this.shotsHit++;
          hitEnemy = true;

          // Hit particles
          this._spawnHitParticles(b.x, b.y, e.type.color);

          if (e.hp <= 0) {
            this._killEnemy(j);
          } else {
            // Flash enemy
            e.flashTimer = 100;
          }

          if (b.piercing) {
            // Piercing bullets go through
            continue;
          } else {
            this.bullets.splice(i, 1);
            break;
          }
        }
      }
    }

    // ── Update enemies ──
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.y += e.speed * (dt / 16);
      e.wobble += dt * 0.003;
      e.x += Math.sin(e.wobble) * 0.3;
      if (e.flashTimer > 0) e.flashTimer -= dt;

      // Reached bottom → damage player
      if (e.y > this.H + 10) {
        this.enemies.splice(i, 1);
        this.enemiesCleared++;
        this._takeDamage();
      }
    }

    // ── Update power-ups (falling) ──
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.y += 1.5 * (dt / 16);
      p.wobble += dt * 0.004;

      // Collect
      const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (dist < 40) {
        this._collectPowerup(p);
        this.powerups.splice(i, 1);
        continue;
      }

      if (p.y > this.H + 20) {
        this.powerups.splice(i, 1);
      }
    }

    // ── Update particles ──
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * (dt / 16);
      p.y += p.vy * (dt / 16);
      p.vy += 0.06 * (dt / 16); // gravity
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // ── Update floating texts ──
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.y -= 1 * (dt / 16);
      t.life -= dt;
      if (t.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // ── Update stars ──
    for (const star of this.stars) {
      star.y += star.speed * (dt / 16);
      if (star.y > this.H) { star.y = 0; star.x = Math.random() * this.W; }
    }

    // ── Power-up timer ──
    if (this.activePowerup && this.activePowerup !== 'heal') {
      this.powerupTimer -= dt;
      if (this.powerupTimer <= 0) {
        this.activePowerup = null;
        if (this.onPowerup) this.onPowerup(null);
      }
    }

    // ── Check wave complete ──
    if (this.waveConfig && this.enemiesSpawned >= this.waveConfig.totalEnemies && this.enemies.length === 0 && !this.betweenWaves) {
      this.betweenWaves = true;
      this.waveDelay = 2000;
    }

    if (this.betweenWaves) {
      this.waveDelay -= dt;
      if (this.waveDelay <= 0) {
        this._startNextWave();
      }
    }
  }

  // ═══════════════════════════════════════
  //  SHOOTING
  // ═══════════════════════════════════════
  _shoot() {
    this.shotsFired++;
    const px = this.player.x;
    const py = this.player.y - 15;
    const speed = 12;

    // Aim toward mouse (but clamp upward)
    let aimAngle = Math.atan2(this.mouse.y - py, this.mouse.x - px);
    // Force shooting upward-ish (between -150deg and -30deg)
    if (aimAngle > -0.15) aimAngle = -0.15;
    if (aimAngle < -Math.PI + 0.15) aimAngle = -Math.PI + 0.15;

    const piercing = this.activePowerup === 'pierce';

    if (this.activePowerup === 'spread') {
      // 3-shot spread
      for (let offset = -0.25; offset <= 0.25; offset += 0.25) {
        const a = aimAngle + offset;
        this.bullets.push({
          x: px, y: py,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          life: 1500, piercing,
        });
      }
    } else {
      this.bullets.push({
        x: px, y: py,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        life: 1500, piercing,
      });
    }

    // Muzzle flash particles
    for (let i = 0; i < 4; i++) {
      const a = aimAngle + (Math.random() - 0.5) * 0.6;
      this.particles.push({
        x: px, y: py,
        vx: Math.cos(a) * (3 + Math.random() * 3),
        vy: Math.sin(a) * (3 + Math.random() * 3),
        life: 150, maxLife: 150,
        size: 2 + Math.random() * 2,
        color: '#ff4569',
      });
    }
  }

  // ═══════════════════════════════════════
  //  ENEMY SPAWN / KILL
  // ═══════════════════════════════════════
  _spawnEnemy() {
    const typeName = pickFromPool(this.waveConfig.pool);
    const type = ENEMY_TYPES[typeName];
    const margin = 40;
    const x = margin + Math.random() * (this.W - margin * 2);

    this.enemies.push({
      x, y: -type.size,
      type, hp: type.hp,
      speed: type.speed * this.waveConfig.speedMult,
      size: type.size,
      wobble: Math.random() * Math.PI * 2,
      flashTimer: 0,
    });

    this.enemiesSpawned++;
  }

  _killEnemy(index) {
    const e = this.enemies[index];
    this.enemies.splice(index, 1);
    this.enemiesCleared++;
    this.kills++;

    // Score
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this._updateMultiplier();
    const pts = e.type.points * this.multiplier;
    this.score += pts;

    // Floating text
    this.floatingTexts.push({
      x: e.x, y: e.y,
      text: `+${pts}`,
      color: e.type.color,
      life: 800, maxLife: 800,
    });

    // Death explosion
    this._spawnExplosion(e.x, e.y, e.type.color);

    // Chance to drop power-up
    if (Math.random() < 0.08) {
      this._dropPowerup(e.x, e.y);
    }

    if (this.onScoreChange) this.onScoreChange(this.score);
    if (this.onComboChange) this.onComboChange(this.combo, this.multiplier);
  }

  _updateMultiplier() {
    if (this.combo >= 50) this.multiplier = 5;
    else if (this.combo >= 30) this.multiplier = 4;
    else if (this.combo >= 20) this.multiplier = 3;
    else if (this.combo >= 10) this.multiplier = 2;
    else this.multiplier = 1;
  }

  _takeDamage() {
    this.lives--;
    this.combo = 0;
    this.multiplier = 1;

    if (this.onComboChange) this.onComboChange(this.combo, this.multiplier);
    if (this.onLifeChange) this.onLifeChange(this.lives, this.maxLives);
    if (this.onScreenFlash) this.onScreenFlash('damage');

    if (this.lives <= 0) {
      this._triggerGameOver();
    }
  }

  _triggerGameOver() {
    this.state = 'gameover';
    const isRecord = this.score > this.highScore;
    if (isRecord) {
      this.highScore = this.score;
      localStorage.setItem('heartbeat_shooter_best', String(this.score));
    }

    // Big explosion at player pos
    this._spawnExplosion(this.player.x, this.player.y, '#ff1744', 40);

    if (this.onGameOver) {
      this.onGameOver({
        score: this.score,
        highScore: this.highScore,
        wave: this.wave,
        kills: this.kills,
        accuracy: this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0,
        maxCombo: this.maxCombo,
        isRecord,
      });
    }
  }

  // ═══════════════════════════════════════
  //  POWER-UPS
  // ═══════════════════════════════════════
  _dropPowerup(x, y) {
    const types = Object.keys(POWERUP_TYPES);
    const type = types[Math.floor(Math.random() * types.length)];
    this.powerups.push({
      x, y, type,
      data: POWERUP_TYPES[type],
      wobble: 0,
    });
  }

  _collectPowerup(p) {
    if (p.type === 'heal') {
      this.lives = Math.min(this.maxLives, this.lives + 1);
      if (this.onLifeChange) this.onLifeChange(this.lives, this.maxLives);
    } else {
      this.activePowerup = p.type;
      this.powerupTimer = p.data.duration;
    }

    // Collection burst
    for (let i = 0; i < 15; i++) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({
        x: p.x, y: p.y,
        vx: Math.cos(a) * (2 + Math.random() * 4),
        vy: Math.sin(a) * (2 + Math.random() * 4),
        life: 400, maxLife: 400,
        size: 2 + Math.random() * 3,
        color: p.data.color,
      });
    }

    this.floatingTexts.push({
      x: p.x, y: p.y,
      text: p.data.name,
      color: p.data.color,
      life: 1200, maxLife: 1200,
    });

    if (this.onPowerup) this.onPowerup(p.data);
    if (this.onScreenFlash) this.onScreenFlash('kill');
  }

  // ═══════════════════════════════════════
  //  PARTICLES
  // ═══════════════════════════════════════
  _spawnHitParticles(x, y, color) {
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * (1.5 + Math.random() * 3),
        vy: Math.sin(a) * (1.5 + Math.random() * 3),
        life: 250, maxLife: 250,
        size: 1.5 + Math.random() * 2,
        color,
      });
    }
  }

  _spawnExplosion(x, y, color, count = 20) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 6;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 1,
        life: 400 + Math.random() * 400,
        maxLife: 400 + Math.random() * 400,
        size: 2 + Math.random() * 4,
        color,
      });
    }
  }

  // ═══════════════════════════════════════
  //  RENDER
  // ═══════════════════════════════════════
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    // ── Background ──
    const bgGrad = ctx.createRadialGradient(this.W / 2, this.H * 0.8, 0, this.W / 2, this.H / 2, this.H);
    bgGrad.addColorStop(0, 'rgba(40,5,20,0.4)');
    bgGrad.addColorStop(1, '#030108');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.W, this.H);

    // ── Stars ──
    for (const s of this.stars) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,180,255,${s.alpha})`;
      ctx.fill();
    }

    // ── Danger zone line ──
    if (this.state === 'playing') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,23,68,0.08)';
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(0, this.H - 100);
      ctx.lineTo(this.W, this.H - 100);
      ctx.stroke();
      ctx.restore();
    }

    // ── Power-ups ──
    for (const p of this.powerups) {
      ctx.save();
      ctx.font = '22px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const bob = Math.sin(p.wobble) * 4;

      // Glow circle
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob, 16, 0, Math.PI * 2);
      ctx.fillStyle = p.data.color + '22';
      ctx.fill();
      ctx.strokeStyle = p.data.color + '66';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.fillText(p.data.symbol, p.x, p.y + bob);
      ctx.restore();
    }

    // ── Enemies ──
    for (const e of this.enemies) {
      const flash = e.flashTimer > 0;
      const color = flash ? '#fff' : e.type.color;
      const glow = flash ? 30 : 15;

      if (e.type.name === 'mini' || e.type.name === 'crystal') {
        drawHeart(ctx, e.x, e.y, e.size, color, glow);
      } else {
        // Emoji-style for special types
        ctx.save();
        ctx.font = `${e.size}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (glow > 0) {
          ctx.shadowColor = color;
          ctx.shadowBlur = glow;
        }

        ctx.fillText(e.type.symbol, e.x, e.y);

        // HP bar for multi-hit enemies
        if (e.type.hp > 1) {
          const barW = e.size * 1.2;
          const barH = 3;
          const bx = e.x - barW / 2;
          const by = e.y + e.size * 0.8;
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.fillRect(bx, by, barW, barH);
          ctx.fillStyle = color;
          ctx.fillRect(bx, by, barW * (e.hp / e.type.hp), barH);
        }

        ctx.restore();
      }
    }

    // ── Bullets ──
    for (const b of this.bullets) {
      ctx.save();
      // Pulse bullet
      ctx.shadowColor = '#ff4569';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ff6b8a';
      ctx.fill();

      // Bright core
      ctx.beginPath();
      ctx.arc(b.x, b.y, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();

      // Trail
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 1.5, b.y - b.vy * 1.5);
      ctx.strokeStyle = 'rgba(255,105,135,0.3)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }

    // ── Particles ──
    for (const p of this.particles) {
      const lifeRatio = Math.max(0, p.life / p.maxLife);
      const r = Math.max(0.1, p.size * lifeRatio);
      ctx.save();
      ctx.globalAlpha = lifeRatio;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    }

    // ── Floating texts ──
    for (const t of this.floatingTexts) {
      const lifeRatio = Math.max(0, t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = lifeRatio;
      ctx.font = `bold ${14 + (1 - lifeRatio) * 6}px 'Orbitron', monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 10;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    // ── Player heart (turret) ──
    if (this.player && this.state === 'playing') {
      const px = this.player.x;
      const py = this.player.y;
      const pulseScale = 1 + Math.sin(this.player.pulsePhase) * 0.06;
      const size = this.player.size * pulseScale;

      // Aura
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, size * 1.5, 0, Math.PI * 2);
      const auraGrad = ctx.createRadialGradient(px, py, size * 0.3, px, py, size * 1.5);
      auraGrad.addColorStop(0, 'rgba(255,23,68,0.15)');
      auraGrad.addColorStop(1, 'rgba(255,23,68,0)');
      ctx.fillStyle = auraGrad;
      ctx.fill();
      ctx.restore();

      // Draw heart
      drawHeart(ctx, px, py, size, '#ff1744', 25);

      // Inner glow heart
      drawHeart(ctx, px, py, size * 0.6, '#ff6b8a', 0);

      // Gun barrel direction indicator
      const barrelLen = size * 1.2;
      let aimAngle = Math.atan2(this.mouse.y - py, this.mouse.x - px);
      if (aimAngle > -0.15) aimAngle = -0.15;
      if (aimAngle < -Math.PI + 0.15) aimAngle = -Math.PI + 0.15;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px, py - 10);
      ctx.lineTo(px + Math.cos(aimAngle) * barrelLen, py - 10 + Math.sin(aimAngle) * barrelLen);
      ctx.strokeStyle = 'rgba(255,105,135,0.4)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.restore();

      // Active power-up glow
      if (this.activePowerup) {
        const puData = POWERUP_TYPES[this.activePowerup];
        if (puData) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, size * 1.8, 0, Math.PI * 2);
          ctx.strokeStyle = puData.color + '44';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // ── Crosshair at mouse ──
    if (this.state === 'playing') {
      const mx = this.mouse.x;
      const my = this.mouse.y;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,69,105,0.5)';
      ctx.lineWidth = 1;
      // Cross
      ctx.beginPath();
      ctx.moveTo(mx - 12, my); ctx.lineTo(mx - 4, my);
      ctx.moveTo(mx + 4, my); ctx.lineTo(mx + 12, my);
      ctx.moveTo(mx, my - 12); ctx.lineTo(mx, my - 4);
      ctx.moveTo(mx, my + 4); ctx.lineTo(mx, my + 12);
      ctx.stroke();
      // Circle
      ctx.beginPath();
      ctx.arc(mx, my, 14, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,69,105,0.25)';
      ctx.stroke();
      // Dot
      ctx.beginPath();
      ctx.arc(mx, my, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,69,105,0.7)';
      ctx.fill();
      ctx.restore();
    }
  }

  // Idle render (for menu bg)
  renderIdle() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    const bgGrad = ctx.createRadialGradient(this.W / 2, this.H * 0.8, 0, this.W / 2, this.H / 2, this.H);
    bgGrad.addColorStop(0, 'rgba(40,5,20,0.3)');
    bgGrad.addColorStop(1, '#030108');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.W, this.H);

    for (const s of this.stars) {
      s.y += s.speed * 0.5;
      if (s.y > this.H) { s.y = 0; s.x = Math.random() * this.W; }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,180,255,${s.alpha * 0.5})`;
      ctx.fill();
    }
  }
}
