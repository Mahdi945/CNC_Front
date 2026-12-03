import { SITE } from '../../core/site';

/** What goes on the picture of the tracking number (texts already in the visitor's language) */
export interface CodeImage {
  code: string;
  rtl: boolean;
  title: string; // "Demande d’intervention"
  label: string; // "Votre numéro de suivi"
  date: string; // "Envoyée le 3 décembre 2026 à 15:45"
  details: string; // "Tour CNC · Fenetre SARL"
  hint: string; // "Gardez ce numéro : … sur"
  trackUrl: string; // "cnc-service-tunisie.vercel.app/fr/suivi"
  help: string; // "Une question ?"
}

const W = 1080;
const H = 1350;
const NAVY = '#0b1526';
const ORANGE = '#f57c00';
const ORANGE_SOFT = '#fff1e3';
const TEXT = '#0b1526';
const TEXT_2 = '#33445c';
const MUTED = '#5b6b80';
const DISPLAY = '"Space Grotesk Variable", "IBM Plex Sans Arabic", "Segoe UI", Roboto, Arial, sans-serif';
const BODY = '"Inter Variable", "IBM Plex Sans Arabic", "Segoe UI", Roboto, Arial, sans-serif';
const MONO = '"Cascadia Mono", Consolas, "Roboto Mono", "Courier New", monospace';

/**
 * Draws a card with the tracking number (1080 × 1350, the size of a phone photo) and returns it as PNG.
 * Everything is drawn in the browser: nothing is sent anywhere.
 */
export async function drawCodeImage(d: CodeImage): Promise<Blob> {
  // The site's fonts must be ready before drawing, or the canvas falls back to a default font
  await Promise.all(
    [`700 40px ${DISPLAY}`, `400 30px ${BODY}`, `600 30px ${BODY}`].map((f) => document.fonts.load(f, d.rtl ? 'عربي' : 'Aa').catch(() => [])),
  );
  const logo = await loadImage('/favicon.svg').catch(() => null);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.direction = d.rtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Page and header band
  ctx.fillStyle = '#eef1f6';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, W, 330);
  const band = ctx.createLinearGradient(0, 0, W, 0);
  band.addColorStop(0, '#ff8a1f');
  band.addColorStop(1, '#2f9bff');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, W, 10);

  // Logo: icon + "CNC Service" + "MONGI BEY"
  if (logo) ctx.drawImage(logo, W / 2 - 56, 50, 112, 112);
  ltr(ctx, () => {
    ctx.font = `700 64px ${DISPLAY}`;
    const a = 'CNC ';
    const b = 'Service';
    const wa = ctx.measureText(a).width;
    const wb = ctx.measureText(b).width;
    const x0 = W / 2 - (wa + wb) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(a, x0, 240);
    ctx.fillStyle = '#ff8a1f';
    ctx.fillText(b, x0 + wa, 240);
    ctx.textAlign = 'center';
    ctx.font = `600 24px ${BODY}`;
    ctx.fillStyle = '#8193ab';
    spaced(ctx, SITE.owner.toUpperCase(), W / 2, 290, 6);
  });

  // White card
  roundRect(ctx, 60, 380, W - 120, 830, 36);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(11, 21, 38, 0.12)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 12;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.fillStyle = ORANGE;
  ctx.font = `700 30px ${BODY}`;
  ctx.fillText(d.title, W / 2, 470);

  ctx.fillStyle = TEXT_2;
  ctx.font = `500 34px ${BODY}`;
  ctx.fillText(d.label, W / 2, 560);

  // The number, in a dashed orange box
  roundRect(ctx, 130, 600, W - 260, 190, 28);
  ctx.fillStyle = ORANGE_SOFT;
  ctx.fill();
  ctx.setLineDash([18, 12]);
  ctx.lineWidth = 5;
  ctx.strokeStyle = ORANGE;
  ctx.stroke();
  ctx.setLineDash([]);
  ltr(ctx, () => {
    ctx.fillStyle = TEXT;
    let size = 104;
    ctx.font = `700 ${size}px ${MONO}`;
    while (ctx.measureText(d.code).width > W - 340 && size > 60) ctx.font = `700 ${(size -= 4)}px ${MONO}`;
    spaced(ctx, d.code, W / 2, 695 + size * 0.36, 6);
  });

  // When and what
  ctx.fillStyle = TEXT;
  ctx.font = `600 32px ${BODY}`;
  ctx.fillText(d.date, W / 2, 870);
  if (d.details) {
    ctx.fillStyle = MUTED;
    ctx.font = `400 30px ${BODY}`;
    ctx.fillText(fit(ctx, d.details, W - 220), W / 2, 920);
  }

  // How to follow it
  ctx.strokeStyle = '#e3e8ef';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(140, 970);
  ctx.lineTo(W - 140, 970);
  ctx.stroke();
  ctx.fillStyle = TEXT_2;
  ctx.font = `400 29px ${BODY}`;
  let y = 1030;
  for (const line of wrap(ctx, d.hint, W - 240)) {
    ctx.fillText(line, W / 2, y);
    y += 42;
  }
  ltr(ctx, () => {
    ctx.fillStyle = ORANGE;
    ctx.font = `700 31px ${BODY}`;
    ctx.fillText(fit(ctx, d.trackUrl, W - 200), W / 2, y + 8);
  });

  // Contact, under the card
  ctx.fillStyle = MUTED;
  ctx.font = `500 28px ${BODY}`;
  ctx.fillText(d.help, W / 2, 1268);
  ltr(ctx, () => {
    ctx.fillStyle = TEXT;
    ctx.font = `700 30px ${BODY}`;
    ctx.fillText(`☎ ${SITE.phoneDisplay}   ·   WhatsApp ${SITE.whatsappDisplay}`, W / 2, 1312);
  });

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'));
}

/**
 * Saves the picture: on a phone, the share sheet ("Enregistrer l’image", WhatsApp…);
 * on a computer, a download. Returns false if the visitor closed the share sheet.
 */
export async function saveImage(blob: Blob, filename: string): Promise<boolean> {
  const file = new File([blob], filename, { type: 'image/png' });
  const phone = matchMedia('(pointer: coarse)').matches;
  if (phone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return false;
      // Share refused for another reason: download instead
    }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

// ---------- Drawing helpers ----------

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Draws left-to-right content (code, phone numbers, logo) even on an Arabic card */
function ltr(ctx: CanvasRenderingContext2D, draw: () => void): void {
  const dir = ctx.direction;
  ctx.direction = 'ltr';
  draw();
  ctx.direction = dir;
}

/** Centred text with extra space between the letters */
function spaced(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, gap: number): void {
  const widths = [...text].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, w) => a + w, 0) + gap * (text.length - 1);
  const align = ctx.textAlign;
  ctx.textAlign = 'left';
  let x = cx - total / 2;
  [...text].forEach((ch, i) => {
    ctx.fillText(ch, x, y);
    x += widths[i] + gap;
  });
  ctx.textAlign = align;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Splits text into lines no wider than max */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Shortens text with "…" until it fits */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}
