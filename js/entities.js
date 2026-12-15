export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 14;
    this.angle = 0;
    this.speed = 270;
    this.hp = 100;
    this.maxHp = 100;

    this.fireCooldown = 0;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.dashVx = 0;
    this.dashVy = 0;

    this.invulnTimer = 0;
    this.spreadTimer = 0;
    this.rapidTimer = 0;
  }

  dash(input) {
    if (this.dashCooldown > 0) return false;

    let dx = 0;
    let dy = 0;
    if (input.keys.has("KeyW") || input.keys.has("ArrowUp")) dy -= 1;
    if (input.keys.has("KeyS") || input.keys.has("ArrowDown")) dy += 1;
    if (input.keys.has("KeyA") || input.keys.has("ArrowLeft")) dx -= 1;
    if (input.keys.has("KeyD") || input.keys.has("ArrowRight")) dx += 1;

    if (dx === 0 && dy === 0) {
      dx = Math.cos(this.angle);
      dy = Math.sin(this.angle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    this.dashVx = dx * 760;
    this.dashVy = dy * 760;
    this.dashTimer = 0.14;
    this.dashCooldown = 1.1;
    this.invulnTimer = Math.max(this.invulnTimer, 0.2);
    return true;
  }

  update(dt, input, width, height) {
    this.angle = Math.atan2(input.mouse.y - this.y, input.mouse.x - this.x);

    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.spreadTimer > 0) this.spreadTimer -= dt;
    if (this.rapidTimer > 0) this.rapidTimer -= dt;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.x += this.dashVx * dt;
      this.y += this.dashVy * dt;
    } else {
      let dx = 0;
      let dy = 0;
      if (input.keys.has("KeyW") || input.keys.has("ArrowUp")) dy -= 1;
      if (input.keys.has("KeyS") || input.keys.has("ArrowDown")) dy += 1;
      if (input.keys.has("KeyA") || input.keys.has("ArrowLeft")) dx -= 1;
      if (input.keys.has("KeyD") || input.keys.has("ArrowRight")) dx += 1;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        this.x += (dx / len) * this.speed * dt;
        this.y += (dy / len) * this.speed * dt;
      }
    }

    // Clamp inside arena
    this.x = Math.max(this.radius, Math.min(width - this.radius, this.x));
    this.y = Math.max(this.radius, Math.min(height - this.radius, this.y));
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Blink during invulnerability
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 20) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Ship body
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-14, -12);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-14, 12);
    ctx.closePath();

    ctx.fillStyle = this.dashTimer > 0 ? "#ffffff" : "#00f5d4";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Cockpit glow
    ctx.beginPath();
    ctx.arc(2, 0, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#070913";
    ctx.fill();

    ctx.restore();

    // Dash readiness ring
    if (this.dashCooldown > 0) {
      const progress = 1 - this.dashCooldown / 1.1;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.strokeStyle = "rgba(0, 245, 212, 0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

export class Bullet {
  constructor(x, y, vx, vy, isEnemy = false, color = "#00f5d4", radius = 4) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.isEnemy = isEnemy;
    this.color = color;
    this.radius = radius;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  isOffscreen(width, height) {
    return this.x < -20 || this.x > width + 20 || this.y < -20 || this.y > height + 20;
  }

  draw(ctx) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }
}

export class Enemy {
  constructor(x, y, type, wave) {
    this.x = x;
    this.y = y;
    this.type = type;

    const scale = 1 + (wave - 1) * 0.1;

    if (type === "fast") {
      this.radius = 12;
      this.speed = 165 * Math.min(scale, 1.8);
      this.hp = Math.round(1 * scale);
      this.color = "#fee440";
      this.scoreValue = 25;
      this.damage = 12;
    } else if (type === "shooter") {
      this.radius = 18;
      this.speed = 85 * Math.min(scale, 1.5);
      this.hp = Math.round(4 * scale);
      this.color = "#9b5de5";
      this.scoreValue = 50;
      this.damage = 18;
      this.shootCooldown = 1.6;
    } else {
      // Standard chaser
      this.radius = 15;
      this.speed = 110 * Math.min(scale, 1.7);
      this.hp = Math.round(2 * scale);
      this.color = "#ff2a85";
      this.scoreValue = 15;
      this.damage = 15;
    }

    this.maxHp = this.hp;
    this.hitFlash = 0;
  }

  update(dt, player, onShoot) {
    if (this.hitFlash > 0) this.hitFlash -= dt;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    if (this.type === "shooter") {
      // Keep mid-range distance from player
      if (dist > 220) {
        this.x += nx * this.speed * dt;
        this.y += ny * this.speed * dt;
      } else if (dist < 150) {
        this.x -= nx * this.speed * 0.6 * dt;
        this.y -= ny * this.speed * 0.6 * dt;
      }

      this.shootCooldown -= dt;
      if (this.shootCooldown <= 0) {
        this.shootCooldown = 1.8;
        onShoot(this.x, this.y, nx * 280, ny * 280);
      }
    } else {
      this.x += nx * this.speed * dt;
      this.y += ny * this.speed * dt;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    const fill = this.hitFlash > 0 ? "#ffffff" : this.color;
    ctx.fillStyle = fill;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    if (this.type === "fast") {
      // Diamond
      ctx.moveTo(0, -this.radius);
      ctx.lineTo(this.radius, 0);
      ctx.lineTo(0, this.radius);
      ctx.lineTo(-this.radius, 0);
      ctx.closePath();
    } else if (this.type === "shooter") {
      // Hexagon
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = Math.cos(a) * this.radius;
        const py = Math.sin(a) * this.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      // Circle
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    }

    ctx.fill();
    ctx.stroke();

    // Mini health bar if damaged
    if (this.hp < this.maxHp) {
      const w = this.radius * 2;
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(-w / 2, -this.radius - 9, w, 4);
      ctx.fillStyle = this.color;
      ctx.fillRect(-w / 2, -this.radius - 9, w * (this.hp / this.maxHp), 4);
    }

    ctx.restore();
  }
}

export class Particle {
  constructor(x, y, vx, vy, color, life = 0.45, size = 3) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.size = size;
  }

  update(dt) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.96;
    this.vy *= 0.96;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * alpha + 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class PowerUp {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type; // 'heal' | 'spread' | 'rapid'
    this.radius = 11;
    this.life = 9;
    this.pulse = 0;

    const styles = {
      heal: { color: "#00f5d4", label: "+" },
      spread: { color: "#fee440", label: "S" },
      rapid: { color: "#ff9f1c", label: "R" },
    };
    this.color = styles[type].color;
    this.label = styles[type].label;
  }

  update(dt) {
    this.life -= dt;
    this.pulse += dt * 5;
  }

  draw(ctx) {
    const r = this.radius + Math.sin(this.pulse) * 1.8;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = this.life < 2 ? Math.abs(Math.sin(this.pulse * 2)) : 1;

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(16, 21, 40, 0.9)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = this.color;
    ctx.stroke();

    ctx.fillStyle = this.color;
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.label, 0, 1);

    ctx.restore();
  }
}
