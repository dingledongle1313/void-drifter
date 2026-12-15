import { Player, Bullet, Enemy, Particle, PowerUp } from "./entities.js";

const HIGH_SCORE_KEY = "void_drifter_high_score";

export class Game {
  constructor(canvas, sound, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.sound = sound;
    this.callbacks = callbacks;

    this.width = canvas.width;
    this.height = canvas.height;
    this.state = "menu"; // 'menu' | 'playing' | 'paused' | 'gameover'

    this.score = 0;
    this.highScore = this.loadHighScore();
    this.wave = 1;
    this.enemiesToSpawn = 0;
    this.spawnTimer = 0;
    this.waveBannerTimer = 0;

    this.shakeTime = 0;
    this.shakeIntensity = 0;

    this.player = new Player(this.width / 2, this.height / 2);
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.powerUps = [];

    this.stars = Array.from({ length: 75 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      size: Math.random() * 1.8 + 0.5,
      alpha: Math.random() * 0.6 + 0.2,
    }));

    this.input = {
      keys: new Set(),
      mouse: { x: this.width / 2, y: this.height / 2, down: false },
    };

    this.lastTime = 0;
    this.bindEvents();
    this.syncHud();
  }

  loadHighScore() {
    try {
      return Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  saveHighScore(value) {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(value));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  bindEvents() {
    window.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }

      this.input.keys.add(e.code);

      if (e.code === "Space" && this.state === "playing") {
        if (this.player.dash(this.input)) {
          this.sound.playDash();
          this.spawnExplosion(this.player.x, this.player.y, "#00f5d4", 10);
        }
      }

      if ((e.code === "KeyP" || e.code === "Escape") && (this.state === "playing" || this.state === "paused")) {
        this.togglePause();
      }
    });

    window.addEventListener("keyup", (e) => {
      this.input.keys.delete(e.code);
    });

    this.canvas.addEventListener("mousemove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.input.mouse.x = ((e.clientX - rect.left) / rect.width) * this.width;
      this.input.mouse.y = ((e.clientY - rect.top) / rect.height) * this.height;
    });

    this.canvas.addEventListener("mousedown", () => {
      this.input.mouse.down = true;
    });

    window.addEventListener("mouseup", () => {
      this.input.mouse.down = false;
    });
  }

  start() {
    this.sound.init();
    this.score = 0;
    this.wave = 1;
    this.player = new Player(this.width / 2, this.height / 2);
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.powerUps = [];
    this.shakeTime = 0;

    this.startWave(1);
    this.state = "playing";
    this.syncHud();
  }

  togglePause() {
    if (this.state === "playing") {
      this.state = "paused";
      this.callbacks.onPauseChange(true);
    } else if (this.state === "paused") {
      this.state = "playing";
      this.callbacks.onPauseChange(false);
    }
  }

  startWave(waveNum) {
    this.wave = waveNum;
    this.enemiesToSpawn = 5 + waveNum * 3;
    this.spawnTimer = 0.6;
    this.waveBannerTimer = 2.0;
    this.syncHud();
  }

  triggerShake(duration, intensity) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  spawnExplosion(x, y, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 190 + 40;
      this.particles.push(
        new Particle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          color,
          Math.random() * 0.35 + 0.2,
          Math.random() * 2.5 + 1.5
        )
      );
    }
  }

  spawnEnemy() {
    const edge = Math.floor(Math.random() * 4);
    const pad = 25;
    let x = 0;
    let y = 0;

    if (edge === 0) {
      x = Math.random() * this.width;
      y = -pad;
    } else if (edge === 1) {
      x = this.width + pad;
      y = Math.random() * this.height;
    } else if (edge === 2) {
      x = Math.random() * this.width;
      y = this.height + pad;
    } else {
      x = -pad;
      y = Math.random() * this.height;
    }

    const roll = Math.random();
    let type = "chaser";
    if (this.wave >= 2 && roll > 0.72) type = "fast";
    if (this.wave >= 3 && roll > 0.86) type = "shooter";

    this.enemies.push(new Enemy(x, y, type, this.wave));
  }

  firePlayerWeapon() {
    const baseRate = this.player.rapidTimer > 0 ? 0.08 : 0.16;
    this.player.fireCooldown = baseRate;

    const speed = 560;
    const angles =
      this.player.spreadTimer > 0
        ? [this.player.angle - 0.16, this.player.angle, this.player.angle + 0.16]
        : [this.player.angle];

    for (const a of angles) {
      const bx = this.player.x + Math.cos(a) * 18;
      const by = this.player.y + Math.sin(a) * 18;
      this.bullets.push(new Bullet(bx, by, Math.cos(a) * speed, Math.sin(a) * speed, false, "#00f5d4", 4));
    }

    this.sound.playShoot();
  }

  damagePlayer(amount) {
    if (this.player.invulnTimer > 0) return;

    this.player.hp = Math.max(0, this.player.hp - amount);
    this.player.invulnTimer = 0.75;
    this.triggerShake(0.22, 8);
    this.spawnExplosion(this.player.x, this.player.y, "#ff2a85", 20);
    this.sound.playPlayerDamage();
    this.syncHud();

    if (this.player.hp <= 0) {
      this.state = "gameover";
      this.sound.playGameOver();
      if (this.score > this.highScore) {
        this.highScore = this.score;
        this.saveHighScore(this.highScore);
      }
      this.syncHud();
      this.callbacks.onGameOver(this.score, this.wave);
    }
  }

  syncHud() {
    this.callbacks.onHudUpdate({
      score: this.score,
      highScore: this.highScore,
      wave: this.wave,
      hpPercent: (this.player.hp / this.player.maxHp) * 100,
    });
  }

  update(dt) {
    if (this.state !== "playing") return;

    if (this.waveBannerTimer > 0) this.waveBannerTimer -= dt;
    if (this.shakeTime > 0) this.shakeTime -= dt;

    // Player movement & shooting
    this.player.update(dt, this.input, this.width, this.height);
    if (this.input.mouse.down && this.player.fireCooldown <= 0) {
      this.firePlayerWeapon();
    }

    // Wave spawning
    if (this.enemiesToSpawn > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnEnemy();
        this.enemiesToSpawn--;
        this.spawnTimer = Math.max(0.28, 1.05 - this.wave * 0.06);
      }
    } else if (this.enemies.length === 0) {
      this.startWave(this.wave + 1);
    }

    // Update bullets
    for (const b of this.bullets) {
      b.update(dt);
    }

    // Update enemies
    for (const e of this.enemies) {
      e.update(dt, this.player, (x, y, vx, vy) => {
        this.bullets.push(new Bullet(x, y, vx, vy, true, "#ff2a85", 5));
      });
    }

    // Bullet collisions
    const survivingBullets = [];
    for (const b of this.bullets) {
      if (b.isOffscreen(this.width, this.height)) continue;

      let hit = false;
      if (b.isEnemy) {
        const dist = Math.hypot(b.x - this.player.x, b.y - this.player.y);
        if (dist < b.radius + this.player.radius) {
          this.damagePlayer(14);
          hit = true;
        }
      } else {
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dist = Math.hypot(b.x - e.x, b.y - e.y);
          if (dist < b.radius + e.radius) {
            e.hp -= 1;
            e.hitFlash = 0.07;
            hit = true;
            this.sound.playHit();
            this.spawnExplosion(b.x, b.y, e.color, 5);
            break;
          }
        }
      }

      if (!hit) survivingBullets.push(b);
    }
    this.bullets = survivingBullets;

    // Resolve dead enemies & player contact
    const survivingEnemies = [];
    for (const e of this.enemies) {
      if (e.hp <= 0) {
        this.score += e.scoreValue;
        if (this.score > this.highScore) {
          this.highScore = this.score;
          this.saveHighScore(this.highScore);
        }
        this.sound.playExplosion();
        this.triggerShake(0.1, 4);
        this.spawnExplosion(e.x, e.y, e.color, 18);

        // 16% chance to drop a power-up
        if (Math.random() < 0.16) {
          const types = ["heal", "spread", "rapid"];
          const type = types[Math.floor(Math.random() * types.length)];
          this.powerUps.push(new PowerUp(e.x, e.y, type));
        }

        this.syncHud();
        continue;
      }

      const dist = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (dist < e.radius + this.player.radius) {
        this.damagePlayer(e.damage);
      }

      survivingEnemies.push(e);
    }
    this.enemies = survivingEnemies;

    // Power-ups
    const survivingPowerUps = [];
    for (const p of this.powerUps) {
      p.update(dt);
      if (p.life <= 0) continue;

      const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (dist < p.radius + this.player.radius + 4) {
        this.sound.playPowerUp();
        this.spawnExplosion(p.x, p.y, p.color, 12);
        if (p.type === "heal") {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
        } else if (p.type === "spread") {
          this.player.spreadTimer = 7;
        } else if (p.type === "rapid") {
          this.player.rapidTimer = 7;
        }
        this.syncHud();
        continue;
      }

      survivingPowerUps.push(p);
    }
    this.powerUps = survivingPowerUps;

    // Particles
    this.particles = this.particles.filter((pt) => {
      pt.update(dt);
      return pt.life > 0;
    });
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    // Background clear
    ctx.fillStyle = "#05070f";
    ctx.fillRect(0, 0, this.width, this.height);

    // Screen shake offset
    if (this.shakeTime > 0) {
      const dx = (Math.random() - 0.5) * this.shakeIntensity;
      const dy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(dx, dy);
    }

    // Starfield
    for (const s of this.stars) {
      ctx.fillStyle = `rgba(200, 220, 255, ${s.alpha})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }

    // Subtle arena grid
    ctx.strokeStyle = "rgba(35, 45, 82, 0.28)";
    ctx.lineWidth = 1;
    for (let x = 0; x < this.width; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = 0; y < this.height; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }

    // Entities
    for (const p of this.powerUps) p.draw(ctx);
    for (const pt of this.particles) pt.draw(ctx);
    for (const b of this.bullets) b.draw(ctx);
    for (const e of this.enemies) e.draw(ctx);
    if (this.state !== "menu") {
      this.player.draw(ctx);
    }

    // Active power-up timers on canvas
    let badgeY = 24;
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "left";
    if (this.player.spreadTimer > 0) {
      ctx.fillStyle = "#fee440";
      ctx.fillText(`SPREAD SHOT: ${this.player.spreadTimer.toFixed(1)}s`, 16, badgeY);
      badgeY += 18;
    }
    if (this.player.rapidTimer > 0) {
      ctx.fillStyle = "#ff9f1c";
      ctx.fillText(`RAPID FIRE: ${this.player.rapidTimer.toFixed(1)}s`, 16, badgeY);
    }

    // Wave announcement banner
    if (this.waveBannerTimer > 0 && this.state === "playing") {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.waveBannerTimer);
      ctx.fillStyle = "#00f5d4";
      ctx.font = "800 32px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`WAVE ${this.wave}`, this.width / 2, 76);
      ctx.restore();
    }

    ctx.restore();
  }

  startLoop() {
    const tick = (timestamp) => {
      const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
      this.lastTime = timestamp;

      this.update(dt);
      this.render();
      requestAnimationFrame(tick);
    };

    requestAnimationFrame((ts) => {
      this.lastTime = ts;
      requestAnimationFrame(tick);
    });
  }
}
