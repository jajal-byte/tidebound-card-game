import { PALETTE, SUIT_META } from './config.js';
import { doesCardDrown } from './tide-flood.js';

/**
 * Trace a rounded rectangle path cleanly on any Canvas2D context.
 */
export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Draw procedural Canvas2D suit emblem centered at (cx, cy) with given diameter `size`.
 */
export function drawSuitIcon(ctx, suitId, cx, cy, size, colorOverride = null) {
  const meta = SUIT_META[suitId];
  if (!meta) return;
  const color = colorOverride ?? meta.color;
  const r = size * 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (suitId === 'shells') {
    // Scalloped spiral shell fan
    ctx.beginPath();
    ctx.moveTo(0, r * 0.85);
    ctx.bezierCurveTo(-r * 0.95, r * 0.5, -r * 1.05, -r * 0.35, -r * 0.45, -r * 0.78);
    ctx.quadraticCurveTo(0, -r * 1.02, r * 0.45, -r * 0.78);
    ctx.bezierCurveTo(r * 1.05, -r * 0.35, r * 0.95, r * 0.5, 0, r * 0.85);
    ctx.closePath();
    ctx.fill();

    // Inner cream ribs + spiral whorl
    ctx.strokeStyle = PALETTE.creamSoft;
    ctx.lineWidth = Math.max(1.4, size * 0.065);
    for (const angle of [-0.45, -0.15, 0.15, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(0, r * 0.7);
      ctx.lineTo(Math.sin(angle) * r * 0.72, -Math.cos(angle) * r * 0.65);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, r * 0.22, r * 0.24, 0, Math.PI * 1.65);
    ctx.stroke();
  } else if (suitId === 'anchors') {
    // Ring, crossbar, shank, and sweeping flukes
    const lw = Math.max(2, size * 0.12);
    ctx.lineWidth = lw;

    // Top ring
    ctx.beginPath();
    ctx.arc(0, -r * 0.66, r * 0.22, 0, Math.PI * 2);
    ctx.stroke();

    // Vertical shank
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.44);
    ctx.lineTo(0, r * 0.72);
    ctx.stroke();

    // Horizontal stock crossbar
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.22);
    ctx.lineTo(r * 0.48, -r * 0.22);
    ctx.stroke();

    // Curved bottom arms
    ctx.beginPath();
    ctx.arc(0, r * 0.18, r * 0.68, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();

    // Left and right fluke arrowheads
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * r * 0.66, r * 0.42);
      ctx.lineTo(dir * r * 0.86, r * 0.12);
      ctx.lineTo(dir * r * 0.44, r * 0.24);
      ctx.closePath();
      ctx.fill();
    }
  } else if (suitId === 'lanterns') {
    // Hanging ring, cap, glowing cage, and base
    const lw = Math.max(1.6, size * 0.08);
    ctx.lineWidth = lw;

    // Top ring
    ctx.beginPath();
    ctx.arc(0, -r * 0.76, r * 0.16, 0, Math.PI * 2);
    ctx.stroke();

    // Cap dome
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.46);
    ctx.quadraticCurveTo(0, -r * 0.72, r * 0.48, -r * 0.46);
    ctx.closePath();
    ctx.fill();

    // Lantern glass housing
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.44);
    ctx.lineTo(r * 0.44, -r * 0.44);
    ctx.lineTo(r * 0.34, r * 0.56);
    ctx.lineTo(-r * 0.34, r * 0.56);
    ctx.closePath();
    ctx.fill();

    // Inner bright flame cutout
    ctx.fillStyle = PALETTE.creamSoft;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.26);
    ctx.bezierCurveTo(r * 0.28, r * 0.02, r * 0.22, r * 0.4, 0, r * 0.42);
    ctx.bezierCurveTo(-r * 0.22, r * 0.4, -r * 0.28, r * 0.02, 0, -r * 0.26);
    ctx.closePath();
    ctx.fill();

    // Base plinth
    ctx.fillStyle = color;
    ctx.fillRect(-r * 0.5, r * 0.56, r, r * 0.22);
  } else if (suitId === 'storms') {
    // Bold jagged lightning bolt
    ctx.beginPath();
    ctx.moveTo(r * 0.18, -r * 0.92);
    ctx.lineTo(-r * 0.54, r * 0.04);
    ctx.lineTo(-r * 0.04, r * 0.04);
    ctx.lineTo(-r * 0.26, r * 0.94);
    ctx.lineTo(r * 0.58, -r * 0.08);
    ctx.lineTo(r * 0.06, -r * 0.08);
    ctx.closePath();
    ctx.fill();

    // Subtle cream lightning highlight ridge
    ctx.strokeStyle = PALETTE.creamSoft;
    ctx.lineWidth = Math.max(1.2, size * 0.05);
    ctx.beginPath();
    ctx.moveTo(r * 0.08, -r * 0.62);
    ctx.lineTo(-r * 0.28, -r * 0.08);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw a single TIDEBOUND playing card at (x, y) with width w and height h.
 * Options control trump highlight (gold), legal/illegal state, hover raise, and waterline drown overlay (coral).
 */
export function drawCard(ctx, card, rect, options = {}) {
  if (!card) return;
  const {
    isTrump = false,
    isLegal = true,
    hovered = false,
    dimIllegal = false,
    tide = 2,
    captain = null,
    showWaterline = true,
    keyHint = null,
    leadBadge = false,
    winnerBadge = false,
  } = options;

  const { x, y: baseY, w, h } = rect;
  const y = hovered ? baseY - 16 : baseY;
  const compact = w < 94;
  const meta = SUIT_META[card.suit];
  const radius = Math.max(7, Math.round(w * 0.09));

  ctx.save();
  if (dimIllegal && !isLegal) {
    ctx.globalAlpha = 0.44;
  }

  // Drop shadow
  ctx.fillStyle = hovered ? 'rgba(7, 46, 51, 0.48)' : 'rgba(7, 46, 51, 0.30)';
  roundRectPath(ctx, x + 2, y + (hovered ? 10 : 5), w, h, radius);
  ctx.fill();

  // Outer Trump gold aura (strictly reserved for trump)
  if (isTrump) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = compact ? 3 : 4;
    roundRectPath(ctx, x - 2, y - 2, w + 4, h + 4, radius + 2);
    ctx.stroke();
  } else if (hovered && isLegal) {
    ctx.strokeStyle = PALETTE.seafoam;
    ctx.lineWidth = 3;
    roundRectPath(ctx, x - 2, y - 2, w + 4, h + 4, radius + 2);
    ctx.stroke();
  }

  // Cream paper card body
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = PALETTE.creamPaper;
  ctx.fill();

  // Clip interior elements to card outline
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  // Subtle suit tint panel in center
  ctx.fillStyle = meta.tint;
  ctx.fillRect(x + 4, y + h * 0.16, w - 8, h * 0.64);

  // Bottom power-word banner
  const barH = compact ? Math.round(h * 0.2) : Math.round(h * 0.185);
  ctx.fillStyle = meta.color;
  ctx.fillRect(x, y + h - barH, w, barH);

  // Corner value + mini icon (top-left)
  const cornerValSize = compact ? Math.round(h * 0.185) : Math.round(h * 0.165);
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = `800 ${cornerValSize}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(card.value), x + (compact ? 6 : 8), y + (compact ? 4 : 6));

  if (!compact) {
    drawSuitIcon(ctx, card.suit, x + 16, y + cornerValSize + 15, 16);
  } else {
    drawSuitIcon(ctx, card.suit, x + w - 14, y + 14, 15);
  }

  // Top-right badges: Gold TRUMP badge or Teal BUOY badge
  if (isTrump) {
    const bw = compact ? 38 : 52;
    const bh = compact ? 15 : 19;
    const bx = compact ? x + 5 : x + w - bw - 6;
    const by = compact ? y + cornerValSize + 5 : y + 7;
    roundRectPath(ctx, bx, by, bw, bh, 4);
    ctx.fillStyle = PALETTE.gold;
    ctx.fill();
    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = `800 ${compact ? 9.5 : 11}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TRUMP', bx + bw * 0.5, by + bh * 0.54);
  } else if (card.isBuoy) {
    const bw = compact ? 38 : 48;
    const bh = compact ? 15 : 19;
    const bx = compact ? x + 5 : x + w - bw - 6;
    const by = compact ? y + cornerValSize + 5 : y + 7;
    roundRectPath(ctx, bx, by, bw, bh, 4);
    ctx.fillStyle = PALETTE.deepTeal;
    ctx.fill();
    ctx.fillStyle = PALETTE.creamSoft;
    ctx.font = `800 ${compact ? 9.5 : 11}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BUOY', bx + bw * 0.5, by + bh * 0.54);
  }

  // Center procedural suit shape + big center value + suit name
  if (compact) {
    drawSuitIcon(ctx, card.suit, x + w * 0.5, y + h * 0.43, w * 0.38);
    // Bold center value medallion
    const pillW = Math.round(w * 0.44);
    const pillH = Math.round(h * 0.22);
    const px = x + (w - pillW) * 0.5;
    const py = y + h * 0.54;
    roundRectPath(ctx, px, py, pillW, pillH, 6);
    ctx.fillStyle = 'rgba(251, 245, 232, 0.92)';
    ctx.fill();
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = `800 ${Math.round(h * 0.175)}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(card.value), x + w * 0.5, py + pillH * 0.54);
  } else {
    drawSuitIcon(ctx, card.suit, x + w * 0.5, y + h * 0.33, w * 0.38);

    // Big readable center value badge
    const pillW = Math.round(w * 0.46);
    const pillH = Math.round(h * 0.21);
    const px = x + (w - pillW) * 0.5;
    const py = y + h * 0.47;
    roundRectPath(ctx, px, py, pillW, pillH, 8);
    ctx.fillStyle = 'rgba(251, 245, 232, 0.94)';
    ctx.fill();
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = `800 ${Math.round(h * 0.195)}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(card.value), x + w * 0.5, py + pillH * 0.54);

    // Suit name above power banner
    ctx.fillStyle = meta.color;
    ctx.font = `800 ${Math.round(h * 0.08)}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.name.toUpperCase(), x + w * 0.5, y + h - barH - 11);
  }

  // Power word text in bottom bar
  ctx.fillStyle = PALETTE.creamSoft;
  ctx.font = `800 ${compact ? Math.round(h * 0.105) : Math.round(h * 0.095)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const powerText = !compact && card.isBuoy && isTrump ? `BUOY · ${meta.powerWord}` : meta.powerWord;
  ctx.fillText(powerText, x + w * 0.5, y + h - barH * 0.5 + 1);

  // Waterline overlay cutting cards threatened on current/next tide rise
  if (showWaterline && doesCardDrown(card, tide + 1, captain)) {
    const alreadyUnder = card.value < tide;
    const cutY = y + h * (alreadyUnder ? 0.42 : 0.58);
    const waveAmp = compact ? 3 : 4;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 2, cutY);
    for (let sx = 0; sx <= w + 4; sx += 8) {
      const wy = cutY + Math.sin((sx / w) * Math.PI * 3) * waveAmp;
      ctx.lineTo(x + sx, wy);
    }
    ctx.lineTo(x + w + 2, y + h + 2);
    ctx.lineTo(x - 2, y + h + 2);
    ctx.closePath();
    ctx.fillStyle = alreadyUnder ? 'rgba(13, 79, 87, 0.46)' : 'rgba(13, 79, 87, 0.34)';
    ctx.fill();
    ctx.fillStyle = alreadyUnder ? 'rgba(224, 79, 68, 0.28)' : 'rgba(224, 79, 68, 0.18)';
    ctx.fill();

    // Coral waterline crest
    ctx.beginPath();
    ctx.moveTo(x - 2, cutY);
    for (let sx = 0; sx <= w + 4; sx += 6) {
      const wy = cutY + Math.sin((sx / w) * Math.PI * 3) * waveAmp;
      ctx.lineTo(x + sx, wy);
    }
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = compact ? 2.4 : 3.2;
    ctx.stroke();

    // Coral -1HP (or -2HP vs Rook) badge
    const drownDmg = captain?.playerDrownDamage && options.isPlayerCard ? captain.playerDrownDamage : 1;
    const badgeW = compact ? 42 : 52;
    const badgeH = compact ? 18 : 22;
    const badgeX = x + w - badgeW - (compact ? 3 : 5);
    const badgeY = cutY - badgeH * 0.55;
    roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 5);
    ctx.fillStyle = PALETTE.coral;
    ctx.fill();
    ctx.strokeStyle = PALETTE.creamSoft;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = PALETTE.creamSoft;
    ctx.font = `800 ${compact ? 11 : 12.5}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`-${drownDmg}HP`, badgeX + badgeW * 0.5, badgeY + badgeH * 0.54);
    ctx.restore();
  }

  ctx.restore(); // End clip

  // Card outline border
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = isTrump ? PALETTE.gold : PALETTE.borderInk;
  ctx.lineWidth = isTrump ? 2.6 : 1.8;
  ctx.stroke();

  // Optional Lead / Winner / KeyHint tags outside clip
  if (leadBadge) {
    roundRectPath(ctx, x + w * 0.5 - 24, y - 11, 48, 18, 5);
    ctx.fillStyle = PALETTE.deepTeal;
    ctx.fill();
    ctx.strokeStyle = PALETTE.creamPaper;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.creamSoft;
    ctx.font = '800 10px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LEAD', x + w * 0.5, y - 2);
  }

  if (winnerBadge) {
    roundRectPath(ctx, x + w * 0.5 - 30, y + h - 8, 60, 19, 5);
    ctx.fillStyle = isTrump ? PALETTE.gold : PALETTE.deepTeal;
    ctx.fill();
    ctx.fillStyle = isTrump ? PALETTE.inkDark : PALETTE.creamSoft;
    ctx.font = '800 10px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WINNER', x + w * 0.5, y + h + 2);
  }

  if (keyHint !== null && keyHint !== undefined) {
    const kw = 22;
    const kh = 18;
    const kx = x + w * 0.5 - kw * 0.5;
    const ky = baseY + h + 6;
    roundRectPath(ctx, kx, ky, kw, kh, 4);
    ctx.fillStyle = isLegal ? PALETTE.deepTeal : PALETTE.abyssalTeal;
    ctx.fill();
    ctx.strokeStyle = isLegal ? PALETTE.seafoam : PALETTE.inkMuted;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.creamSoft;
    ctx.font = '800 11px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(keyHint), kx + kw * 0.5, ky + kh * 0.54);
  }

  ctx.restore();
}
