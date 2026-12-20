import { SnowPile } from "./snowPile";

/**
 * 화면 전체를 덮는 캔버스 한 장에 눈 내리기 · 쌓이기 · 녹기 · 포인터 상호작용을 그린다.
 *
 * - 눈송이는 하늘에서 계속 내려와 바닥 더미(SnowPile)에 닿으면 쌓이고 다시 위에서 태어난다.
 * - 포인터 주변의 눈송이는 바람에 밀리듯 비켜 간다.
 * - 포인터로 바닥 더미를 훑으면 눈이 쓸려 흩날리고, 흩날린 눈은 다시 내려앉는다.
 * - 눈 내리는 양은 1분 남짓한 주기로 많아졌다 줄어든다. 뜸할 때 더미가 녹는 게 보인다.
 */

const COLUMN_WIDTH = 3;
const LIFE_MS = 18_000;
const MELT_MS = 8_000;
/** 한 프레임 간격이 이보다 길면(탭 전환 등) 잘라서 눈송이가 순간이동하지 않게 한다. */
const MAX_DT = 50;
const WIND_RADIUS = 120;
const SWEEP_RADIUS_PX = 26;

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  sway: number;
  alpha: number;
  /** 0보다 크면 아직 하늘에 나타나지 않고 기다리는 중(ms) */
  wait: number;
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

interface Palette {
  flake: string;
  pileTop: string;
  pileBottom: string;
  pileEdge: string;
}

const DARK: Palette = {
  flake: "255, 255, 255",
  pileTop: "rgba(244, 248, 252, 0.97)",
  pileBottom: "rgba(196, 210, 226, 0.97)",
  pileEdge: "rgba(255, 255, 255, 0.9)",
};

// 흰 배경에서도 눈 더미가 보이도록 푸른 기를 조금 섞고 윤곽선을 진하게 둔다.
const LIGHT: Palette = {
  flake: "150, 176, 204",
  pileTop: "rgba(238, 245, 252, 1)",
  pileBottom: "rgba(205, 220, 237, 1)",
  pileEdge: "rgba(110, 142, 180, 0.7)",
};

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export class SnowScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private pile!: SnowPile;
  private flakes: Flake[] = [];
  private puffs: Puff[] = [];
  private palette: Palette = DARK;
  private frame = 0;
  private last = 0;
  private startedAt = 0;
  private pointer = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0, active: false };

  constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    this.canvas = canvas;
    this.ctx = ctx;
  }

  start() {
    this.resize(true);
    this.startedAt = performance.now();
    this.last = this.startedAt;
    window.addEventListener("resize", this.onResize);
    window.addEventListener("pointermove", this.onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", this.onPointerLeave);
    this.frame = requestAnimationFrame(this.tick);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("pointermove", this.onPointerMove);
    document.documentElement.removeEventListener("pointerleave", this.onPointerLeave);
  }

  setDark(dark: boolean) {
    this.palette = dark ? DARK : LIGHT;
  }

  // ───────── 크기 ─────────

  private onResize = () => this.resize(false);

  private resize(initial: boolean) {
    const prevWidth = this.width;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 모바일 주소창이 접히며 높이만 바뀔 때는 쌓인 눈을 그대로 둔다. 바닥 기준이라 어긋나지 않는다.
    if (initial || prevWidth !== this.width) {
      const mobile = this.width < 768;
      this.pile = new SnowPile({
        columns: Math.ceil(this.width / COLUMN_WIDTH) + 1,
        maxHeight: mobile ? 34 : 56,
        lifeMs: LIFE_MS,
        meltMs: MELT_MS,
        spread: 5,
        smooth: 6,
      });
      this.seedFlakes();
    }
  }

  private seedFlakes() {
    const count = Math.round(Math.min(200, Math.max(50, (this.width * this.height) / 8500)));
    this.flakes = Array.from({ length: count }, () => this.makeFlake(true));
  }

  private makeFlake(anywhere: boolean): Flake {
    const r = rand(0.8, 3.2);
    return {
      x: rand(0, this.width),
      y: anywhere ? rand(-this.height, this.height * 0.9) : rand(-40, -8),
      r,
      // 큰 눈송이가 조금 더 빨리 떨어져 원근감이 생긴다.
      vy: 28 + r * 16 + rand(0, 14),
      vx: 0,
      phase: rand(0, Math.PI * 2),
      sway: rand(8, 22),
      alpha: rand(0.45, 0.95),
      wait: 0,
    };
  }

  /** 지금 눈 내리는 세기(0.25~1). 처음엔 세게 내려 금방 쌓이는 게 보이게 한다. */
  private intensity(now: number) {
    const t = (now - this.startedAt) / 1000;
    const wave = 0.62 + 0.38 * Math.sin((t / 70) * Math.PI * 2 + Math.PI / 2);
    return Math.max(0.25, wave);
  }

  // ───────── 포인터 ─────────

  private onPointerMove = (event: PointerEvent) => {
    const now = performance.now();
    const p = this.pointer;
    const dt = Math.max(1, now - p.t);
    if (p.active && dt < 100) {
      // 속도는 px/ms, 살짝 부드럽게 따라가게 한다.
      p.vx = p.vx * 0.5 + ((event.clientX - p.x) / dt) * 0.5;
      p.vy = p.vy * 0.5 + ((event.clientY - p.y) / dt) * 0.5;
    } else {
      p.vx = 0;
      p.vy = 0;
    }
    p.x = event.clientX;
    p.y = event.clientY;
    p.t = now;
    p.active = true;
    this.sweepAt(p.x, p.y, Math.hypot(p.vx, p.vy));
  };

  private onPointerLeave = () => {
    this.pointer.active = false;
  };

  private sweepAt(x: number, y: number, speed: number) {
    const column = x / COLUMN_WIDTH;
    const c = Math.round(column);
    if (c < 0 || c >= this.pile.columns) return;
    const surface = this.height - this.pile.surface[c];
    // 더미 표면 근처나 안쪽을 지나갈 때만 쓸린다.
    if (y < surface - 12 || speed < 0.05) return;

    const strength = Math.min(0.7, speed * 0.35);
    const removed = this.pile.sweep(column, SWEEP_RADIUS_PX / COLUMN_WIDTH, strength);
    const count = Math.min(24, Math.round(removed / 6));
    const dir = Math.sign(this.pointer.vx) || 1;
    for (let i = 0; i < count; i++) {
      this.puffs.push({
        x: x + rand(-SWEEP_RADIUS_PX, SWEEP_RADIUS_PX),
        y: surface + rand(-4, 6),
        vx: dir * rand(30, 160) + this.pointer.vx * 120,
        vy: -rand(80, 260),
        r: rand(0.8, 2.4),
        life: 1,
      });
    }
  }

  // ───────── 프레임 ─────────

  private tick = (now: number) => {
    const dt = Math.min(MAX_DT, now - this.last) / 1000;
    this.last = now;
    this.step(now, dt);
    this.draw();
    this.frame = requestAnimationFrame(this.tick);
  };

  private step(now: number, dt: number) {
    const { width, height, pile, pointer } = this;
    const intensity = this.intensity(now);
    // 포인터가 멈추면 바람도 잦아든다.
    if (now - pointer.t > 80) {
      pointer.vx *= 0.85;
      pointer.vy *= 0.85;
    }

    for (const f of this.flakes) {
      if (f.wait > 0) {
        f.wait -= dt * 1000;
        continue;
      }

      f.phase += dt * 1.2;
      // 포인터 바람: 가까울수록 세게, 포인터가 빠를수록 세게 밀어낸다.
      if (pointer.active) {
        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < WIND_RADIUS && d > 0.1) {
          const force = (1 - d / WIND_RADIUS) * (60 + Math.hypot(pointer.vx, pointer.vy) * 900);
          f.vx += (dx / d) * force * dt + pointer.vx * 400 * (1 - d / WIND_RADIUS) * dt;
        }
      }
      f.vx *= 1 - Math.min(1, dt * 1.6);
      f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;
      f.y += f.vy * dt;

      if (f.x < -10) f.x = width + 10;
      else if (f.x > width + 10) f.x = -10;

      const c = Math.round(f.x / COLUMN_WIDTH);
      const ground = height - (c >= 0 && c < pile.columns ? pile.surface[c] : 0);
      if (f.y + f.r >= ground) {
        pile.deposit(c, 16 + f.r * 22, now);
        Object.assign(f, this.makeFlake(false));
        // 눈이 뜸한 때에는 몇몇 눈송이를 잠시 쉬게 한다.
        if (Math.random() > intensity) f.wait = rand(500, 4000);
      }
    }

    for (const p of this.puffs) {
      p.vy += 520 * dt;
      p.vx *= 1 - Math.min(1, dt * 2);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 0.5;
      const c = Math.round(p.x / COLUMN_WIDTH);
      const ground = height - (c >= 0 && c < pile.columns ? pile.surface[c] : 0);
      if (p.vy > 0 && p.y >= ground) {
        // 흩날린 눈은 다시 내려앉는다.
        if (c >= 0 && c < pile.columns) pile.deposit(c, 3 + p.r * 4, now);
        p.life = 0;
      }
    }
    this.puffs = this.puffs.filter((p) => p.life > 0 && p.x > -20 && p.x < width + 20);

    pile.update(now);
  }

  private draw() {
    const { ctx, width, height, pile, palette } = this;
    ctx.clearRect(0, 0, width, height);

    // 눈송이
    ctx.fillStyle = `rgb(${palette.flake})`;
    for (const f of this.flakes) {
      if (f.wait > 0) continue;
      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const p of this.puffs) {
      ctx.globalAlpha = Math.max(0, p.life) * 0.9;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 바닥 더미: 기둥 꼭대기를 이어 부드러운 곡선으로 그린다.
    const { surface: heights, columns } = pile;
    let peak = 0;
    for (let c = 0; c < columns; c++) if (heights[c] > peak) peak = heights[c];
    if (peak < 0.3) return;

    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height - heights[0]);
    for (let c = 1; c < columns; c++) {
      const x0 = (c - 1) * COLUMN_WIDTH;
      const x1 = c * COLUMN_WIDTH;
      ctx.quadraticCurveTo(x0, height - heights[c - 1], (x0 + x1) / 2, height - (heights[c - 1] + heights[c]) / 2);
    }
    ctx.lineTo(width, height - heights[columns - 1]);
    ctx.lineTo(width, height);
    ctx.closePath();

    const gradient = ctx.createLinearGradient(0, height - peak, 0, height);
    gradient.addColorStop(0, palette.pileTop);
    gradient.addColorStop(1, palette.pileBottom);
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.strokeStyle = palette.pileEdge;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}
