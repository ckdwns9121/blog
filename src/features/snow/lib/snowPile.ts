/**
 * 화면 바닥에 쌓이는 눈 더미.
 *
 * 바닥을 일정 폭의 기둥(column)으로 나누고, 눈송이가 닿을 때마다 그 기둥과 이웃에
 * 눈을 조금씩 얹는다. 눈은 "언제 쌓였는지"별로 1초 단위 묶음(bucket)에 따로 담아 둔다.
 * 그래야 오래된 눈부터 녹일 수 있다. 쌓인 지 lifeMs가 지나면 meltMs 동안 서서히 줄어 사라진다.
 *
 * 캔버스나 DOM을 모르는 순수 로직이라 테스트에서 시간을 직접 넣어 검증한다.
 */

export interface SnowPileOptions {
  /** 기둥 개수 */
  columns: number;
  /** 한 기둥이 쌓일 수 있는 최대 높이(px) */
  maxHeight: number;
  /** 쌓인 뒤 녹기 시작할 때까지의 시간(ms) */
  lifeMs: number;
  /** 녹기 시작해서 다 사라질 때까지의 시간(ms) */
  meltMs: number;
  /** 시간 묶음 단위(ms) */
  bucketMs?: number;
  /** 눈 한 번이 퍼지는 반경(기둥 수) */
  spread?: number;
  /** 화면에 그릴 표면을 고르게 펴는 반경(기둥 수). 0이면 펴지 않는다. */
  smooth?: number;
}

interface Bucket {
  start: number;
  amounts: Float32Array;
}

export class SnowPile {
  readonly columns: number;
  readonly maxHeight: number;
  /** 현재 기둥별 높이. update() 때 다시 계산된다. */
  readonly heights: Float32Array;
  /**
   * 화면에 보이는 눈 표면. heights를 옆으로 고르게 편 값이다.
   * 눈송이 하나하나가 뾰족한 봉우리를 만들지 않고 부드러운 둔덕처럼 보이게 한다.
   */
  readonly surface: Float32Array;

  private readonly lifeMs: number;
  private readonly meltMs: number;
  private readonly bucketMs: number;
  private readonly kernel: number[];
  private readonly smooth: number;
  private readonly scratch: Float32Array;
  private buckets: Bucket[] = [];

  constructor({ columns, maxHeight, lifeMs, meltMs, bucketMs = 1000, spread = 3, smooth = 0 }: SnowPileOptions) {
    this.columns = Math.max(1, Math.floor(columns));
    this.maxHeight = maxHeight;
    this.lifeMs = lifeMs;
    this.meltMs = meltMs;
    this.bucketMs = bucketMs;
    this.heights = new Float32Array(this.columns);
    this.surface = new Float32Array(this.columns);
    this.scratch = new Float32Array(this.columns);
    this.smooth = Math.max(0, Math.floor(smooth));

    // 가운데가 가장 높은 종 모양으로 퍼뜨린다. 합이 1이 되게 맞춘다.
    const raw: number[] = [];
    for (let i = -spread; i <= spread; i++) raw.push(Math.exp(-(i * i) / (spread * 0.9)));
    const sum = raw.reduce((a, b) => a + b, 0);
    this.kernel = raw.map((v) => v / sum);
  }

  /** age(ms)인 눈이 지금 원래 양의 몇 배로 남아 있는지 */
  remainingRatio(age: number): number {
    if (age < this.lifeMs) return 1;
    return Math.max(0, 1 - (age - this.lifeMs) / this.meltMs);
  }

  /**
   * column에 amount만큼(기둥 높이 px의 합) 눈을 얹는다.
   * 최대 높이에 가까울수록 덜 쌓여서 더미가 천장에 부딪히듯 잘리지 않고 완만하게 멈춘다.
   */
  deposit(column: number, amount: number, now: number) {
    const bucket = this.currentBucket(now);
    const half = (this.kernel.length - 1) / 2;
    const center = Math.round(column);

    for (let k = 0; k < this.kernel.length; k++) {
      const c = center + k - half;
      if (c < 0 || c >= this.columns) continue;
      const room = 1 - this.heights[c] / this.maxHeight;
      if (room <= 0) continue;
      const add = amount * this.kernel[k] * room;
      bucket.amounts[c] += add;
      this.heights[c] += add;
    }
  }

  /**
   * column 주변 radius 기둥의 눈을 strength(0~1) 비율만큼 쓸어낸다.
   * 쓸려 나간 눈의 양(px 합)을 돌려준다. 흩날리는 입자를 만들 때 쓴다.
   */
  sweep(column: number, radius: number, strength: number): number {
    const s = Math.min(1, Math.max(0, strength));
    if (s === 0) return 0;

    let removed = 0;
    const from = Math.max(0, Math.floor(column - radius));
    const to = Math.min(this.columns - 1, Math.ceil(column + radius));

    for (let c = from; c <= to; c++) {
      const falloff = 1 - Math.abs(c - column) / (radius + 1);
      if (falloff <= 0) continue;
      const keep = 1 - s * falloff;
      removed += this.heights[c] * (1 - keep);
      for (const bucket of this.buckets) bucket.amounts[c] *= keep;
      this.heights[c] *= keep;
    }
    this.computeSurface();
    return removed;
  }

  /** 시간이 흐른 만큼 눈을 녹이고 기둥 높이를 다시 계산한다. */
  update(now: number) {
    const ttl = this.lifeMs + this.meltMs;
    // 묶음 안의 눈은 start ~ start+bucketMs 사이에 쌓였다. 가운데 시점을 나이로 본다.
    const ageOf = (b: Bucket) => now - (b.start + this.bucketMs / 2);
    // 다 녹은 묶음은 버린다.
    this.buckets = this.buckets.filter((b) => ageOf(b) < ttl);

    this.heights.fill(0);
    for (const bucket of this.buckets) {
      const ratio = this.remainingRatio(ageOf(bucket));
      if (ratio === 0) continue;
      const { amounts } = bucket;
      for (let c = 0; c < this.columns; c++) this.heights[c] += amounts[c] * ratio;
    }
    this.computeSurface();
  }

  /** heights에 이동 평균을 두 번 걸어 surface를 만든다(삼각형 커널과 같다). */
  private computeSurface() {
    const n = this.columns;
    const r = this.smooth;
    if (r === 0) {
      this.surface.set(this.heights);
      return;
    }
    const blur = (src: Float32Array, dst: Float32Array) => {
      let sum = 0;
      let count = 0;
      for (let c = 0; c < Math.min(r, n); c++) {
        sum += src[c];
        count++;
      }
      for (let c = 0; c < n; c++) {
        const add = c + r;
        const drop = c - r - 1;
        if (add < n) {
          sum += src[add];
          count++;
        }
        if (drop >= 0) {
          sum -= src[drop];
          count--;
        }
        dst[c] = sum / count;
      }
    };
    blur(this.heights, this.scratch);
    blur(this.scratch, this.surface);
  }

  /** 지금 쌓여 있는 눈의 총량(px 합) */
  total(): number {
    let sum = 0;
    for (let c = 0; c < this.columns; c++) sum += this.heights[c];
    return sum;
  }

  clear() {
    this.buckets = [];
    this.heights.fill(0);
    this.surface.fill(0);
  }

  private currentBucket(now: number): Bucket {
    const start = Math.floor(now / this.bucketMs) * this.bucketMs;
    const last = this.buckets[this.buckets.length - 1];
    if (last && last.start === start) return last;
    const bucket = { start, amounts: new Float32Array(this.columns) };
    this.buckets.push(bucket);
    return bucket;
  }
}
