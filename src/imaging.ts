// 이미지 처리: 브라우저 Canvas API만 사용 (외부 호출 없음)

export function readFile(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error('파일을 읽지 못했어요'));
    r.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('이미지를 열 수 없어요. JPG·PNG·WEBP 파일인지 확인해 주세요.'));
    im.src = src;
  });
}

/** 긴 변 기준으로 축소한 JPEG dataURL */
export async function downscale(src: string, max = 720, type = 'image/jpeg'): Promise<string> {
  const im = await loadImage(src);
  const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(im.naturalWidth * s);
  c.height = Math.round(im.naturalHeight * s);
  const g = c.getContext('2d')!;
  g.drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL(type, 0.86);
}

/**
 * 색상 기반 간이 배경 제거 (AI 아님).
 * 사진 가장자리 색을 배경으로 보고, 가장자리에서 이어지는 비슷한 색 영역을 지웁니다.
 * 단색 배경 위에 물건 하나를 찍었을 때 가장 잘 동작합니다.
 */
export async function removeBackground(src: string, tolerance = 38): Promise<{ cutout: string; color: string; coverage: number }> {
  const im = await loadImage(src);
  const max = 480;
  const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const W = Math.max(1, Math.round(im.naturalWidth * s));
  const H = Math.max(1, Math.round(im.naturalHeight * s));
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(im, 0, 0, W, H);
  const img = g.getImageData(0, 0, W, H);
  const px = img.data;

  // 가장자리 픽셀의 중앙값으로 배경색 추정
  const border: number[][] = [];
  for (let x = 0; x < W; x += 2) { border.push(at(px, W, x, 0)); border.push(at(px, W, x, H - 1)); }
  for (let y = 0; y < H; y += 2) { border.push(at(px, W, 0, y)); border.push(at(px, W, W - 1, y)); }
  const med = [0, 1, 2].map((k) => border.map((b) => b[k]).sort((a, b) => a - b)[Math.floor(border.length / 2)]);

  const mask = new Uint8Array(W * H); // 1 = 배경
  const stack: number[] = [];
  const near = (i: number) => {
    const o = i * 4;
    const dr = px[o] - med[0], dg = px[o + 1] - med[1], db = px[o + 2] - med[2];
    return Math.sqrt(dr * dr + dg * dg + db * db) < tolerance;
  };
  for (let x = 0; x < W; x++) { stack.push(x, (H - 1) * W + x); }
  for (let y = 0; y < H; y++) { stack.push(y * W, y * W + W - 1); }
  while (stack.length) {
    const i = stack.pop()!;
    if (mask[i] || !near(i)) continue;
    mask[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - W);
    if (y < H - 1) stack.push(i + W);
  }

  // 알파 적용 + 경계 부드럽게 + 대표 색상 계산
  let minX = W, minY = H, maxX = -1, maxY = -1, fg = 0;
  const buckets = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const o = i * 4;
      if (mask[i]) { px[o + 3] = 0; continue; }
      let bgN = 0;
      if (x > 0 && mask[i - 1]) bgN++;
      if (x < W - 1 && mask[i + 1]) bgN++;
      if (y > 0 && mask[i - W]) bgN++;
      if (y < H - 1 && mask[i + W]) bgN++;
      if (bgN) px[o + 3] = 150;
      fg++;
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
      const key = `${px[o] >> 5}-${px[o + 1] >> 5}-${px[o + 2] >> 5}`;
      const b = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
      b.n++; b.r += px[o]; b.g += px[o + 1]; b.b += px[o + 2];
      buckets.set(key, b);
    }
  }
  const coverage = fg / (W * H);
  g.putImageData(img, 0, 0);
  let best = { n: 0, r: 200, g: 200, b: 200 };
  for (const b of buckets.values()) if (b.n > best.n) best = b;
  const color = best.n ? toHex(best.r / best.n, best.g / best.n, best.b / best.n) : '#cccccc';

  if (maxX < 0 || coverage < 0.01) throw new Error('물건을 배경과 구분하지 못했어요');
  const pad = 4;
  const cx = Math.max(0, minX - pad), cy = Math.max(0, minY - pad);
  const cw = Math.min(W, maxX + pad) - cx, ch = Math.min(H, maxY + pad) - cy;
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  out.getContext('2d')!.drawImage(c, cx, cy, cw, ch, 0, 0, cw, ch);
  return { cutout: out.toDataURL('image/png'), color, coverage };
}

const at = (px: Uint8ClampedArray, W: number, x: number, y: number) => {
  const o = (y * W + x) * 4;
  return [px[o], px[o + 1], px[o + 2]];
};
const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

// ---- 선택형 AI 인식 (Transformers.js + CLIP) ----
// 모델 파일(약 90MB 이상)을 Hugging Face에서 내려받아야 합니다.
// Claude 아티팩트처럼 외부 네트워크가 막힌 환경에서는 실패하며, 이 경우 직접 선택으로 대체합니다.
export const CLIP_LABELS: Record<string, string> = {
  tee: 't-shirt', longtee: 'long sleeve shirt', shirt: 'dress shirt', pants: 'pants', coat: 'coat', under: 'underwear', socks: 'socks',
  swim: 'swimsuit', sneakers: 'sneakers', 'dress-shoes': 'leather shoes', sandals: 'sandals', slippers: 'slippers', charger: 'phone charger',
  battery: 'power bank', laptop: 'laptop', earphones: 'earphones', toothbrush: 'toothbrush', toothpaste: 'toothpaste', shampoo: 'shampoo bottle',
  sunscreen: 'sunscreen tube', lipstick: 'lipstick', cushion: 'cushion compact', foundation: 'liquid foundation bottle', perfume: 'perfume bottle',
  passport: 'passport', wallet: 'wallet', umbrella: 'umbrella', pouch: 'pouch', medicine: 'medicine', neckpillow: 'neck pillow', eyemask: 'sleep mask',
  adapter: 'travel adapter', camera: 'camera', hat: 'hat', sunglasses: 'sunglasses',
};

export async function tryClip(src: string, timeoutMs = 25000): Promise<{ key: string; score: number }[]> {
  const dynImport = new Function('u', 'return import(u)') as (u: string) => Promise<any>;
  const run = async () => {
    const tf = await dynImport('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2/+esm');
    const clf = await tf.pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32');
    const keys = Object.keys(CLIP_LABELS);
    const res: { label: string; score: number }[] = await clf(src, keys.map((k) => `a photo of a ${CLIP_LABELS[k]}`));
    return res.slice(0, 3).map((r) => ({ key: keys.find((k) => r.label === `a photo of a ${CLIP_LABELS[k]}`)!, score: r.score })).filter((r) => r.key);
  };
  return Promise.race([
    run(),
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error('시간 초과')), timeoutMs)),
  ]);
}
