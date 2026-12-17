/**
 * Poker Deck Generator
 * Static, client-side deck customizer with SVG card rendering and PNG export.
 */
(() => {
  'use strict';

  // --------------------------------------------------
  // DATA
  // --------------------------------------------------
  const SUITS = [
    { id: 'spades',   name: 'Spades',   symbol: '♠', color: 'black' },
    { id: 'hearts',   name: 'Hearts',   symbol: '♥', color: 'red' },
    { id: 'clubs',    name: 'Clubs',    symbol: '♣', color: 'black' },
    { id: 'diamonds', name: 'Diamonds', symbol: '♦', color: 'red' }
  ];

  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const FACE_RANKS = ['J', 'Q', 'K'];

  const DEFAULT_FACE_CONFIG = {
    J: { label: 'Jack',  style: 'classic', image: null, perSuit: { spades: null, hearts: null, clubs: null, diamonds: null } },
    Q: { label: 'Queen', style: 'classic', image: null, perSuit: { spades: null, hearts: null, clubs: null, diamonds: null } },
    K: { label: 'King',  style: 'classic', image: null, perSuit: { spades: null, hearts: null, clubs: null, diamonds: null } }
  };

  // Pip layouts for number cards (rows of pips). Each pip: [xPct, yPct, invert]
  // Coordinates are in a 100x140 inner area (centered on card).
  const PIP_LAYOUTS = {
    'A':  [[50, 50, false]],
    '2':  [[50, 22, false], [50, 78, true]],
    '3':  [[50, 22, false], [50, 50, false], [50, 78, true]],
    '4':  [[32, 22, false], [68, 22, false], [32, 78, true], [68, 78, true]],
    '5':  [[32, 22, false], [68, 22, false], [50, 50, false], [32, 78, true], [68, 78, true]],
    '6':  [[32, 22, false], [68, 22, false], [32, 50, false], [68, 50, false], [32, 78, true], [68, 78, true]],
    '7':  [[32, 22, false], [68, 22, false], [32, 50, false], [68, 50, false], [50, 36, false], [32, 78, true], [68, 78, true]],
    '8':  [[32, 22, false], [68, 22, false], [32, 50, false], [68, 50, false], [50, 36, false], [32, 78, true], [68, 78, true], [50, 64, true]],
    '9':  [[32, 18, false], [68, 18, false], [32, 38, false], [68, 38, false], [50, 50, false], [32, 62, true], [68, 62, true], [32, 82, true], [68, 82, true]],
    '10': [[32, 18, false], [68, 18, false], [50, 32, false], [32, 38, false], [68, 38, false], [32, 62, true], [68, 62, true], [50, 68, true], [32, 82, true], [68, 82, true]]
  };

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------
  const state = {
    deckName: 'My Custom Deck',
    accentColor: '#1a4d3a',
    cardBg: '#fbf8f2',
    cardBgMode: '#fbf8f2', // '#fbf8f2' | '#ffffff' | '#111111' | 'transparent' | 'custom'
    numberStyle: 'classic',
    suitStyle: 'classic',
    indexSize: 22,
    blackSuitColor: '#1f2d2d',
    redSuitColor: '#c0392b',
    backStyle: 'classic',
    backColor: '#1a4d3a',
    backText: '',
    activeFace: 'J',
    faceScope: 'all',
    faces: clone(DEFAULT_FACE_CONFIG),
    previewFilter: 'all',
    cardSize: 130
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // --------------------------------------------------
  // DOM REFS
  // --------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const dom = {
    deckName: $('deck-name'),
    accentColor: $('accent-color'),
    accentColorValue: $('accent-color-value'),
    cardBgMode: $('card-bg-mode'),
    cardBgCustomWrap: $('card-bg-custom-wrap'),
    cardBg: $('card-bg'),
    cardBgValue: $('card-bg-value'),
    numberStyle: $('number-style'),
    indexSize: $('index-size'),
    suitStyle: $('suit-style'),
    blackSuitColor: $('black-suit-color'),
    blackSuitColorValue: $('black-suit-color-value'),
    redSuitColor: $('red-suit-color'),
    redSuitColorValue: $('red-suit-color-value'),
    backStyle: $('back-style'),
    backColor: $('back-color'),
    backColorValue: $('back-color-value'),
    backText: $('back-text'),
    faceTabs: Array.from(document.querySelectorAll('.face-tab')),
    faceLabel: $('face-label'),
    faceStyle: $('face-style'),
    faceImage: $('face-image'),
    faceImageClear: $('face-image-clear'),
    faceImageName: $('face-image-name'),
    faceScope: $('face-scope'),
    perSuitUploads: $('per-suit-uploads'),
    suitFileInputs: Array.from(document.querySelectorAll('.suit-file-input')),
    previewTitle: $('preview-title'),
    previewFilter: $('preview-filter'),
    previewCount: $('preview-count'),
    cardSize: $('card-size'),
    cardGrid: $('card-grid'),
    btnPrint: $('btn-print'),
    btnReset: $('btn-reset'),
    exportStage: $('export-stage')
  };

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------
  function getSuit(id) {
    return SUITS.find(s => s.id === id);
  }

  function suitColor(suit) {
    return suit.color === 'red' ? (state.redSuitColor || '#c0392b') : (state.blackSuitColor || '#1f2d2d');
  }

  function cardSurfaceFill() {
    // For transparent cards we keep a subtle paper fill for on-screen preview friendliness
    // but actual SVG uses transparent fill (handled in render functions).
    return state.cardBg === 'transparent' ? '#ffffff' : state.cardBg;
  }

  function panelFill() {
    // Used for small label backplates on face cards so they remain readable on dark/transparent cards.
    if (state.cardBg === 'transparent') return '#ffffff';
    return state.cardBg;
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string') return null;
    const m = hex.trim().match(/^#?([0-9a-f]{6})$/i);
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function isDark(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return false;
    // perceived luminance
    const l = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
    return l < 0.45;
  }

  function artPanelFill() {
    if (state.cardBg === 'transparent') return '#f7f3ea';
    if (isDark(state.cardBg)) return 'rgba(255,255,255,0.06)';
    return '#f7f3ea';
  }

  function artPanelFillStrong() {
    if (state.cardBg === 'transparent') return '#efeae0';
    if (isDark(state.cardBg)) return 'rgba(255,255,255,0.10)';
    return '#efeae0';
  }

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function fontFamilyForNumberStyle(style) {
    switch (style) {
      case 'modern':  return "'DM Sans', Arial, Helvetica, sans-serif";
      case 'elegant': return "'Playfair Display', Georgia, 'Times New Roman', serif";
      case 'rounded': return "'Trebuchet MS', 'DM Sans', Arial Rounded MT Bold, sans-serif";
      case 'classic':
      default:        return "'Cinzel', Georgia, 'Times New Roman', serif";
    }
  }

  function fontWeightForNumberStyle(style) {
    switch (style) {
      case 'modern': return 700;
      case 'rounded': return 700;
      case 'elegant': return 700;
      case 'classic':
      default: return 700;
    }
  }

  function suitFontSize(style, base) {
    switch (style) {
      case 'minimal': return base * 0.85;
      case 'bold': return base * 1.2;
      case 'classic':
      default: return base;
    }
  }

  function suitOpacity(style) {
    return style === 'minimal' ? 0.85 : 1;
  }

  function getFaceImage(rank, suitId) {
    const cfg = state.faces[rank];
    if (!cfg) return null;
    if (state.faceScope === 'per-suit' && cfg.perSuit && cfg.perSuit[suitId]) {
      return cfg.perSuit[suitId];
    }
    return cfg.image || null;
  }

  function getFaceLabel(rank) {
    return (state.faces[rank] && state.faces[rank].label) || rank;
  }

  function getFaceStyle(rank) {
    return (state.faces[rank] && state.faces[rank].style) || 'classic';
  }

  function truncate(str, n) {
    if (!str) return '';
    return str.length > n ? str.slice(0, n - 1) + '…' : str;
  }

  function fileToDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  function debounce(fn, ms) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  // --------------------------------------------------
  // SVG CARD RENDERING
  // --------------------------------------------------
  const CARD_W = 250;
  const CARD_H = 350;
  const CARD_R = 12;
  const SAFE = 14; // inner padding

  function cardDefs(idPrefix) {
    // Unique IDs per card to avoid conflicts when many SVGs are in the DOM
    return {
      clipId: `${idPrefix}-clip`,
      innerClipId: `${idPrefix}-inner`
    };
  }

  function renderCardSVG(rank, suit, options = {}) {
    const idPrefix = options.idPrefix || `card-${rank}-${suit.id}-${Math.random().toString(36).slice(2, 7)}`;
    const defs = cardDefs(idPrefix);
    const isFace = FACE_RANKS.includes(rank);
    const color = suitColor(suit);
    const bg = state.cardBg;
    const isTransparent = bg === 'transparent';
    const baseFill = isTransparent ? 'none' : bg;
    const borderStroke = isTransparent ? 'rgba(120,120,120,0.35)' : '#d8d0c2';
    const innerBorderStroke = isTransparent ? 'rgba(120,120,120,0.20)' : '#e8e1d5';
    const numberFont = fontFamilyForNumberStyle(state.numberStyle);
    const numberWeight = fontWeightForNumberStyle(state.numberStyle);
    const indexFontSize = Number(state.indexSize) || 22;
    const cornerSuitSize = suitFontSize(state.suitStyle, Math.max(12, Math.round(indexFontSize * 0.72)));
    const cornerSuitY = Math.round(indexFontSize * 1.18);
    const sOpacity = suitOpacity(state.suitStyle);

    const inner = isFace
      ? renderFaceArt(rank, suit, defs)
      : renderPipArt(rank, suit);

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_W} ${CARD_H}" width="${CARD_W}" height="${CARD_H}" role="img" aria-label="${rank} of ${suit.name}">
  <defs>
    <clipPath id="${defs.clipId}">
      <rect x="0" y="0" width="${CARD_W}" height="${CARD_H}" rx="${CARD_R}" ry="${CARD_R}"/>
    </clipPath>
    <clipPath id="${defs.innerClipId}">
      <rect x="36" y="38" width="${CARD_W - 72}" height="${CARD_H - 76}" rx="6" ry="6"/>
    </clipPath>
  </defs>
  <g clip-path="url(#${defs.clipId})">
    <!-- Card base -->
    <rect x="0" y="0" width="${CARD_W}" height="${CARD_H}" rx="${CARD_R}" ry="${CARD_R}" fill="${escapeXml(baseFill)}"/>
    <rect x="0.5" y="0.5" width="${CARD_W - 1}" height="${CARD_H - 1}" rx="${CARD_R - 0.5}" ry="${CARD_R - 0.5}" fill="none" stroke="${borderStroke}" stroke-width="1"/>
    <rect x="6" y="6" width="${CARD_W - 12}" height="${CARD_H - 12}" rx="8" ry="8" fill="none" stroke="${innerBorderStroke}" stroke-width="1"/>

    <!-- Top-left corner -->
    <g transform="translate(20, 20)">
      <text x="0" y="0" font-family="${escapeXml(numberFont)}" font-size="${indexFontSize}" font-weight="${numberWeight}" fill="${color}" text-anchor="middle" dominant-baseline="hanging">${escapeXml(rank)}</text>
      <text x="0" y="${cornerSuitY}" font-family="Georgia, 'Times New Roman', serif" font-size="${cornerSuitSize}" fill="${color}" text-anchor="middle" dominant-baseline="hanging" opacity="${sOpacity}">${suit.symbol}</text>
    </g>

    <!-- Bottom-right corner (rotated) -->
    <g transform="translate(${CARD_W - 20}, ${CARD_H - 20}) rotate(180)">
      <text x="0" y="0" font-family="${escapeXml(numberFont)}" font-size="${indexFontSize}" font-weight="${numberWeight}" fill="${color}" text-anchor="middle" dominant-baseline="hanging">${escapeXml(rank)}</text>
      <text x="0" y="${cornerSuitY}" font-family="Georgia, 'Times New Roman', serif" font-size="${cornerSuitSize}" fill="${color}" text-anchor="middle" dominant-baseline="hanging" opacity="${sOpacity}">${suit.symbol}</text>
    </g>

    <!-- Center art -->
    ${inner}
  </g>
</svg>`;
  }

  function renderPipArt(rank, suit) {
    const color = suitColor(suit);
    const layout = PIP_LAYOUTS[rank];
    if (!layout) return '';

    // Inner area where pips live
    const x0 = 44;
    const y0 = 48;
    const w = CARD_W - 88;
    const h = CARD_H - 96;

    const isAce = rank === 'A';
    const pipSize = isAce ? 72 : (rank === '2' || rank === '3' ? 30 : 26);
    const sOpacity = suitOpacity(state.suitStyle);

    let pips = '';
    for (const [px, py, invert] of layout) {
      const cx = x0 + (px / 100) * w;
      const cy = y0 + (py / 100) * h;
      const transform = invert ? ` translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) rotate(180)` : ` translate(${cx.toFixed(2)}, ${cy.toFixed(2)})`;
      // When inverted we already translated to center, so draw at 0,0
      if (invert) {
        pips += `<text x="0" y="0" font-family="Georgia, 'Times New Roman', serif" font-size="${pipSize}" fill="${color}" text-anchor="middle" dominant-baseline="central" opacity="${sOpacity}" transform="${transform}">${suit.symbol}</text>\n`;
      } else {
        pips += `<text x="${cx.toFixed(2)}" y="${cy.toFixed(2)}" font-family="Georgia, 'Times New Roman', serif" font-size="${pipSize}" fill="${color}" text-anchor="middle" dominant-baseline="central" opacity="${sOpacity}">${suit.symbol}</text>\n`;
      }
    }

    // Decorative line for ace
    let extra = '';
    if (isAce) {
      extra = `<text x="${CARD_W / 2}" y="${CARD_H - 52}" font-family="${escapeXml(fontFamilyForNumberStyle(state.numberStyle))}" font-size="9" font-weight="600" fill="${color}" text-anchor="middle" letter-spacing="3" opacity="0.45">${escapeXml(truncate(state.deckName, 18).toUpperCase())}</text>`;
    }

    return `<g class="pips">${pips}${extra}</g>`;
  }

  function renderFaceArt(rank, suit, defs) {
    const color = suitColor(suit);
    const accent = state.accentColor || '#1a4d3a';
    const faceStyle = getFaceStyle(rank);
    const label = getFaceLabel(rank);
    const image = getFaceImage(rank, suit.id);
    const numberFont = fontFamilyForNumberStyle(state.numberStyle);

    // Inner frame area
    const fx = 40;
    const fy = 42;
    const fw = CARD_W - 80;  // 170
    const fh = CARD_H - 84;  // 266
    const cx = CARD_W / 2;
    const cy = CARD_H / 2;

    // Common frame
    const frame = `
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="6" ry="6" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.55"/>
    <rect x="${fx + 4}" y="${fy + 4}" width="${fw - 8}" height="${fh - 8}" rx="4" ry="4" fill="none" stroke="${color}" stroke-width="0.6" opacity="0.25"/>`;

    // Corner suit marks inside frame
    const innerCorners = `
    <text x="${fx + 10}" y="${fy + 14}" font-family="Georgia, serif" font-size="14" fill="${color}" opacity="0.5">${suit.symbol}</text>
    <g transform="translate(${fx + fw - 10}, ${fy + fh - 14}) rotate(180)">
      <text x="0" y="0" font-family="Georgia, serif" font-size="14" fill="${color}" opacity="0.5">${suit.symbol}</text>
    </g>`;

    let content = '';

    if (image) {
      // Photo/portrait mode: show image inside frame with label banner
      content = renderPhotoFace(image, rank, suit, { fx, fy, fw, fh, cx, cy, color, accent, label, numberFont, frame, innerCorners, defs });
    } else {
      switch (faceStyle) {
        case 'portrait':
          content = renderPortraitPlaceholder(rank, suit, { fx, fy, fw, fh, cx, cy, color, accent, label, numberFont, frame, innerCorners });
          break;
        case 'minimal':
          content = renderMinimalFace(rank, suit, { fx, fy, fw, fh, cx, cy, color, accent, label, numberFont, frame, innerCorners });
          break;
        case 'banner':
          content = renderBannerFace(rank, suit, { fx, fy, fw, fh, cx, cy, color, accent, label, numberFont, frame, innerCorners });
          break;
        case 'classic':
        default:
          content = renderClassicFace(rank, suit, { fx, fy, fw, fh, cx, cy, color, accent, label, numberFont, frame, innerCorners });
          break;
      }
    }

    // Label at bottom of frame
    const plateFill = panelFill();
    const labelBlock = `
    <g>
      <rect x="${cx - 58}" y="${fy + fh - 28}" width="116" height="22" rx="3" fill="${escapeXml(plateFill)}" opacity="0.92"/>
      <rect x="${cx - 58}" y="${fy + fh - 28}" width="116" height="22" rx="3" fill="none" stroke="${color}" stroke-width="0.6" opacity="0.5"/>
      <text x="${cx}" y="${fy + fh - 14}" font-family="${escapeXml(numberFont)}" font-size="9.5" font-weight="700" fill="${color}" text-anchor="middle" dominant-baseline="central" letter-spacing="1.5">${escapeXml(truncate(label, 16).toUpperCase())}</text>
    </g>`;

    return `<g clip-path="url(#${defs.innerClipId})">
      ${content}
      ${labelBlock}
    </g>`;
  }

  function renderPhotoFace(image, rank, suit, ctx) {
    const { fx, fy, fw, fh, cx, cy, color, frame, innerCorners } = ctx;
    // A soft backing so transparent images look ok
    return `
      ${frame}
      <rect x="${fx + 5}" y="${fy + 5}" width="${fw - 10}" height="${fh - 10}" rx="4" fill="${escapeXml(artPanelFillStrong())}"/>
      <image href="${escapeXml(image)}" x="${fx + 5}" y="${fy + 5}" width="${fw - 10}" height="${fh - 10}" preserveAspectRatio="xMidYMid slice"/>
      <!-- subtle frame edge -->
      <rect x="${fx + 5}" y="${fy + 5}" width="${fw - 10}" height="${fh - 10}" rx="4" fill="none" stroke="${color}" stroke-width="0.5" opacity="0.25"/>
      <!-- bottom fade for label readability -->
      <rect x="${fx + 5}" y="${fy + fh - 55}" width="${fw - 10}" height="50" rx="4" fill="${escapeXml(panelFill())}" opacity="0.55"/>
      ${innerCorners}
      <g transform="translate(${cx}, ${fy + 22})">
        <text x="0" y="0" font-family="Georgia, serif" font-size="16" fill="#ffffff" text-anchor="middle" dominant-baseline="hanging" opacity="0.95" style="paint-order:stroke;stroke:${color};stroke-width:3px;stroke-linejoin:round;">${suit.symbol}</text>
      </g>
    `;
  }

  function renderPortraitPlaceholder(rank, suit, ctx) {
    const { fx, fy, fw, fh, cx, cy, color, numberFont, frame, innerCorners } = ctx;
    const initial = (rank || '?').charAt(0);
    return `
      ${frame}
      <rect x="${fx + 5}" y="${fy + 5}" width="${fw - 10}" height="${fh - 10}" rx="4" fill="${escapeXml(artPanelFillStrong())}"/>
      <!-- portrait silhouette placeholder -->
      <circle cx="${cx}" cy="${cy - 28}" r="38" fill="${color}" opacity="0.08"/>
      <circle cx="${cx}" cy="${cy - 34}" r="18" fill="${color}" opacity="0.18"/>
      <ellipse cx="${cx}" cy="${cy + 22}" rx="32" ry="26" fill="${color}" opacity="0.14"/>
      <circle cx="${cx}" cy="${cy - 28}" r="38" fill="none" stroke="${color}" stroke-width="1" opacity="0.3"/>
      <text x="${cx}" y="${cy + 70}" font-family="${escapeXml(numberFont)}" font-size="38" font-weight="700" fill="${color}" text-anchor="middle" dominant-baseline="central" opacity="0.25">${escapeXml(initial)}</text>
      <text x="${cx}" y="${fy + 26}" font-family="Georgia, serif" font-size="18" fill="${color}" text-anchor="middle" opacity="0.5">${suit.symbol}</text>
      <text x="${cx}" y="${fy + fh - 44}" font-family="${escapeXml(numberFont)}" font-size="8" fill="${color}" text-anchor="middle" letter-spacing="2" opacity="0.45">UPLOAD A PHOTO</text>
      ${innerCorners}
    `;
  }

  function renderClassicFace(rank, suit, ctx) {
    const { fx, fy, fw, fh, cx, cy, color, numberFont, frame, innerCorners } = ctx;
    const initial = (ctx.label || rank).charAt(0).toUpperCase();
    const crown = rank === 'K'
      ? renderCrown(cx, cy - 78, color)
      : (rank === 'Q' ? renderTiara(cx, cy - 76, color) : renderCap(cx, cy - 74, color));

    return `
      ${frame}
      <rect x="${fx + 5}" y="${fy + 5}" width="${fw - 10}" height="${fh - 10}" rx="4" fill="${escapeXml(artPanelFill())}"/>
      <!-- Decorative panel -->
      <rect x="${cx - 48}" y="${cy - 60}" width="96" height="130" rx="48" fill="${color}" opacity="0.04"/>
      <rect x="${cx - 48}" y="${cy - 60}" width="96" height="130" rx="48" fill="none" stroke="${color}" stroke-width="0.8" opacity="0.25"/>
      ${crown}
      <!-- Monogram circle -->
      <circle cx="${cx}" cy="${cy + 2}" r="34" fill="${escapeXml(panelFill())}" stroke="${color}" stroke-width="1.2" opacity="1"/>
      <circle cx="${cx}" cy="${cy + 2}" r="29" fill="none" stroke="${color}" stroke-width="0.6" opacity="0.4"/>
      <text x="${cx}" y="${cy + 4}" font-family="${escapeXml(numberFont)}" font-size="34" font-weight="700" fill="${color}" text-anchor="middle" dominant-baseline="central">${escapeXml(initial)}</text>
      <!-- Suit ornaments -->
      <text x="${cx}" y="${cy + 56}" font-family="Georgia, serif" font-size="28" fill="${color}" text-anchor="middle" dominant-baseline="central">${suit.symbol}</text>
      <line x1="${cx - 30}" y1="${cy - 48}" x2="${cx + 30}" y2="${cy - 48}" stroke="${color}" stroke-width="0.6" opacity="0.35"/>
      <line x1="${cx - 30}" y1="${cy + 78}" x2="${cx + 30}" y2="${cy + 78}" stroke="${color}" stroke-width="0.6" opacity="0.35"/>
      <!-- Small side suits -->
      <text x="${cx - 34}" y="${cy + 2}" font-family="Georgia, serif" font-size="12" fill="${color}" text-anchor="middle" dominant-baseline="central" opacity="0.45">${suit.symbol}</text>
      <text x="${cx + 34}" y="${cy + 2}" font-family="Georgia, serif" font-size="12" fill="${color}" text-anchor="middle" dominant-baseline="central" opacity="0.45">${suit.symbol}</text>
      ${innerCorners}
    `;
  }

  function renderMinimalFace(rank, suit, ctx) {
    const { fx, fy, fw, fh, cx, cy, color, numberFont, frame, innerCorners } = ctx;
    const initial = (ctx.label || rank).charAt(0).toUpperCase();
    return `
      ${frame}
      <rect x="${fx + 5}" y="${fy + 5}" width="${fw - 10}" height="${fh - 10}" rx="4" fill="${escapeXml(artPanelFill())}"/>
      <line x1="${cx}" y1="${fy + 30}" x2="${cx}" y2="${cy - 58}" stroke="${color}" stroke-width="0.8" opacity="0.25"/>
      <line x1="${cx}" y1="${cy + 60}" x2="${cx}" y2="${fy + fh - 36}" stroke="${color}" stroke-width="0.8" opacity="0.25"/>
      <text x="${cx}" y="${cy - 8}" font-family="${escapeXml(numberFont)}" font-size="72" font-weight="700" fill="${color}" text-anchor="middle" dominant-baseline="central" opacity="0.9">${escapeXml(initial)}</text>
      <text x="${cx}" y="${cy + 46}" font-family="Georgia, serif" font-size="30" fill="${color}" text-anchor="middle" dominant-baseline="central">${suit.symbol}</text>
      <text x="${cx}" y="${fy + 28}" font-family="Georgia, serif" font-size="14" fill="${color}" text-anchor="middle" opacity="0.45">${suit.symbol}</text>
      <g transform="translate(${cx}, ${fy + fh - 38}) rotate(180)">
        <text x="0" y="0" font-family="Georgia, serif" font-size="14" fill="${color}" text-anchor="middle" opacity="0.45">${suit.symbol}</text>
      </g>
      ${innerCorners}
    `;
  }

  function renderBannerFace(rank, suit, ctx) {
    const { fx, fy, fw, fh, cx, cy, color, numberFont, frame, innerCorners } = ctx;
    const initial = (ctx.label || rank).charAt(0).toUpperCase();
    return `
      ${frame}
      <rect x="${fx + 5}" y="${fy + 5}" width="${fw - 10}" height="${fh - 10}" rx="4" fill="${escapeXml(artPanelFill())}"/>
      <!-- Diamond background motif -->
      <g opacity="0.06" fill="${color}">
        <polygon points="${cx},${cy - 90} ${cx + 55},${cy} ${cx},${cy + 90} ${cx - 55},${cy}"/>
      </g>
      <polygon points="${cx},${cy - 90} ${cx + 55},${cy} ${cx},${cy + 90} ${cx - 55},${cy}" fill="none" stroke="${color}" stroke-width="0.8" opacity="0.25"/>
      <polygon points="${cx},${cy - 70} ${cx + 42},${cy} ${cx},${cy + 70} ${cx - 42},${cy}" fill="none" stroke="${color}" stroke-width="0.6" opacity="0.2"/>

      <!-- Banner -->
      <path d="M${cx - 62} ${cy + 48} L${cx - 48} ${cy + 38} H${cx + 48} L${cx + 62} ${cy + 48} L${cx + 48} ${cy + 58} H${cx - 48} Z" fill="${color}" opacity="0.1" stroke="${color}" stroke-width="0.8"/>
      <text x="${cx}" y="${cy - 2}" font-family="${escapeXml(numberFont)}" font-size="64" font-weight="700" fill="${color}" text-anchor="middle" dominant-baseline="central">${escapeXml(initial)}</text>
      <text x="${cx}" y="${cy - 58}" font-family="Georgia, serif" font-size="20" fill="${color}" text-anchor="middle" dominant-baseline="central">${suit.symbol}</text>
      <text x="${cx}" y="${cy + 72}" font-family="Georgia, serif" font-size="20" fill="${color}" text-anchor="middle" dominant-baseline="central">${suit.symbol}</text>
      ${innerCorners}
    `;
  }

  function renderCrown(cx, y, color) {
    return `
    <g transform="translate(${cx}, ${y})">
      <path d="M-28,18 L-22,-2 L-10,10 L0,-14 L10,10 L22,-2 L28,18 Z" fill="${color}" opacity="0.12" stroke="${color}" stroke-width="1" stroke-linejoin="round"/>
      <rect x="-28" y="18" width="56" height="6" rx="2" fill="${color}" opacity="0.18" stroke="${color}" stroke-width="0.8"/>
      <circle cx="-22" cy="-4" r="2" fill="${color}" opacity="0.6"/>
      <circle cx="0" cy="-16" r="2.5" fill="${color}" opacity="0.6"/>
      <circle cx="22" cy="-4" r="2" fill="${color}" opacity="0.6"/>
    </g>`;
  }

  function renderTiara(cx, y, color) {
    return `
    <g transform="translate(${cx}, ${y})">
      <path d="M-26,18 Q-20,-5 0,-12 Q20,-5 26,18 Z" fill="${color}" opacity="0.10" stroke="${color}" stroke-width="1" stroke-linejoin="round"/>
      <path d="M-18,16 Q-12,2 0,-4 Q12,2 18,16" fill="none" stroke="${color}" stroke-width="0.7" opacity="0.5"/>
      <circle cx="0" cy="-12" r="2.5" fill="${color}" opacity="0.6"/>
      <circle cx="-14" cy="-1" r="1.8" fill="${color}" opacity="0.45"/>
      <circle cx="14" cy="-1" r="1.8" fill="${color}" opacity="0.45"/>
      <rect x="-28" y="18" width="56" height="5" rx="2" fill="${color}" opacity="0.15" stroke="${color}" stroke-width="0.8"/>
    </g>`;
  }

  function renderCap(cx, y, color) {
    return `
    <g transform="translate(${cx}, ${y})">
      <path d="M-24,18 L-18,0 L0,-10 L18,0 L24,18 Z" fill="${color}" opacity="0.10" stroke="${color}" stroke-width="1" stroke-linejoin="round"/>
      <path d="M0,-10 L0,18" stroke="${color}" stroke-width="0.7" opacity="0.35"/>
      <circle cx="0" cy="-10" r="2.5" fill="${color}" opacity="0.6"/>
      <rect x="-26" y="18" width="52" height="5" rx="2" fill="${color}" opacity="0.15" stroke="${color}" stroke-width="0.8"/>
    </g>`;
  }

  // --------------------------------------------------
  // CARD BACK RENDERING
  // --------------------------------------------------
  function renderBackSVG(options = {}) {
    const idPrefix = options.idPrefix || `back-${Math.random().toString(36).slice(2, 7)}`;
    const backColor = state.backColor || '#1a4d3a';
    const bg = state.cardBg;
    const isTransparent = bg === 'transparent';
    const baseFill = isTransparent ? 'none' : bg;
    const borderStroke = isTransparent ? 'rgba(120,120,120,0.35)' : '#d8d0c2';
    const pattern = state.backStyle;
    const text = (state.backText || '').trim();

    let patternContent = '';
    const innerX = 18;
    const innerY = 18;
    const innerW = CARD_W - 36;
    const innerH = CARD_H - 36;

    if (pattern === 'classic') {
      patternContent = `
        <defs>
          <pattern id="${idPrefix}-cross" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="10" stroke="#ffffff" stroke-width="0.8" opacity="0.35"/>
            <line x1="0" y1="0" x2="10" y2="0" stroke="#ffffff" stroke-width="0.8" opacity="0.35"/>
          </pattern>
          <pattern id="${idPrefix}-cross2" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <line x1="0" y1="0" x2="0" y2="10" stroke="#ffffff" stroke-width="0.5" opacity="0.20"/>
          </pattern>
        </defs>
        <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="6" fill="${escapeXml(backColor)}"/>
        <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="6" fill="url(#${idPrefix}-cross)"/>
        <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="6" fill="url(#${idPrefix}-cross2)"/>
        <rect x="${innerX + 8}" y="${innerY + 8}" width="${innerW - 16}" height="${innerH - 16}" rx="4" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.55"/>
        <rect x="${innerX + 14}" y="${innerY + 14}" width="${innerW - 28}" height="${innerH - 28}" rx="3" fill="none" stroke="#ffffff" stroke-width="0.6" opacity="0.3"/>
      `;
    } else if (pattern === 'diamonds') {
      patternContent = `
        <defs>
          <pattern id="${idPrefix}-diam" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
            <polygon points="10,1 19,10 10,19 1,10" fill="none" stroke="#ffffff" stroke-width="0.7" opacity="0.35"/>
            <polygon points="10,6 14,10 10,14 6,10" fill="#ffffff" opacity="0.08"/>
          </pattern>
        </defs>
        <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="6" fill="${escapeXml(backColor)}"/>
        <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="6" fill="url(#${idPrefix}-diam)"/>
        <rect x="${innerX + 8}" y="${innerY + 8}" width="${innerW - 16}" height="${innerH - 16}" rx="4" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.6"/>
      `;
    } else if (pattern === 'minimal') {
      patternContent = `
        <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="6" fill="${escapeXml(backColor)}"/>
        <rect x="${innerX + 10}" y="${innerY + 10}" width="${innerW - 20}" height="${innerH - 20}" rx="4" fill="none" stroke="#ffffff" stroke-width="1.2" opacity="0.75"/>
        <rect x="${innerX + 16}" y="${innerY + 16}" width="${innerW - 32}" height="${innerH - 32}" rx="2" fill="none" stroke="#ffffff" stroke-width="0.5" opacity="0.35"/>
        <line x1="${CARD_W / 2}" y1="${innerY + 28}" x2="${CARD_W / 2}" y2="${CARD_H / 2 - 38}" stroke="#ffffff" stroke-width="0.6" opacity="0.3"/>
        <line x1="${CARD_W / 2}" y1="${CARD_H / 2 + 38}" x2="${CARD_W / 2}" y2="${innerY + innerH - 28}" stroke="#ffffff" stroke-width="0.6" opacity="0.3"/>
      `;
    } else { // solid
      patternContent = `
        <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="6" fill="${escapeXml(backColor)}"/>
        <rect x="${innerX + 10}" y="${innerY + 10}" width="${innerW - 20}" height="${innerH - 20}" rx="4" fill="none" stroke="#ffffff" stroke-width="0.8" opacity="0.35"/>
      `;
    }

    const centerEmblem = `
      <circle cx="${CARD_W / 2}" cy="${CARD_H / 2}" r="34" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.7"/>
      <circle cx="${CARD_W / 2}" cy="${CARD_H / 2}" r="28" fill="none" stroke="#ffffff" stroke-width="0.5" opacity="0.35"/>
      <text x="${CARD_W / 2}" y="${CARD_H / 2 - 4}" font-family="Georgia, 'Times New Roman', serif" font-size="22" fill="#ffffff" text-anchor="middle" dominant-baseline="central" opacity="0.92">♠</text>
      <text x="${CARD_W / 2 - 18}" y="${CARD_H / 2 + 12}" font-family="Georgia, 'Times New Roman', serif" font-size="11" fill="#ffffff" text-anchor="middle" dominant-baseline="central" opacity="0.75">♥</text>
      <text x="${CARD_W / 2}" y="${CARD_H / 2 + 18}" font-family="Georgia, 'Times New Roman', serif" font-size="11" fill="#ffffff" text-anchor="middle" dominant-baseline="central" opacity="0.75">♣</text>
      <text x="${CARD_W / 2 + 18}" y="${CARD_H / 2 + 12}" font-family="Georgia, 'Times New Roman', serif" font-size="11" fill="#ffffff" text-anchor="middle" dominant-baseline="central" opacity="0.75">♦</text>
    `;

    const textBlock = text ? `
      <text x="${CARD_W / 2}" y="${CARD_H / 2 + 56}" font-family="${escapeXml(fontFamilyForNumberStyle(state.numberStyle))}" font-size="9" font-weight="700" fill="#ffffff" text-anchor="middle" letter-spacing="2.5" opacity="0.85">${escapeXml(truncate(text, 24).toUpperCase())}</text>
    ` : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_W} ${CARD_H}" width="${CARD_W}" height="${CARD_H}" role="img" aria-label="Card back">
  <defs>
    <clipPath id="${idPrefix}-clip">
      <rect x="0" y="0" width="${CARD_W}" height="${CARD_H}" rx="${CARD_R}" ry="${CARD_R}"/>
    </clipPath>
  </defs>
  <g clip-path="url(#${idPrefix}-clip)">
    <rect x="0" y="0" width="${CARD_W}" height="${CARD_H}" rx="${CARD_R}" ry="${CARD_R}" fill="${escapeXml(baseFill)}"/>
    <rect x="0.5" y="0.5" width="${CARD_W - 1}" height="${CARD_H - 1}" rx="${CARD_R - 0.5}" ry="${CARD_R - 0.5}" fill="none" stroke="${borderStroke}" stroke-width="1"/>
    ${patternContent}
    ${centerEmblem}
    ${textBlock}
  </g>
</svg>`;
  }


  // --------------------------------------------------
  // DECK BUILDING
  // --------------------------------------------------
  function buildDeck() {
    const cards = [];
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({ rank, suit });
      }
    }
    return cards;
  }

  function getFilteredCards() {
    const filter = state.previewFilter;
    const deck = buildDeck();

    if (filter === 'all') return deck;
    if (filter === 'faces') return deck.filter(c => FACE_RANKS.includes(c.rank));
    if (filter === 'aces') return deck.filter(c => c.rank === 'A');
    if (filter === 'numbers') return deck.filter(c => !FACE_RANKS.includes(c.rank) && c.rank !== 'A');
    if (filter === 'back') return [];
    // suit filter
    const suit = SUITS.find(s => s.id === filter);
    if (suit) return deck.filter(c => c.suit.id === suit.id);
    return deck;
  }

  // --------------------------------------------------
  // RENDERING
  // --------------------------------------------------
  function render() {
    const cards = getFilteredCards();
    const filter = state.previewFilter;
    const grid = dom.cardGrid;
    grid.innerHTML = '';

    grid.style.setProperty('--card-w', state.cardSize + 'px');

    if (filter === 'back') {
      grid.appendChild(createCardItem({
        label: 'Card Back',
        svg: renderBackSVG({ idPrefix: 'preview-back' }),
        filename: 'card-back.png'
      }));
      dom.previewCount.textContent = '1 card back';
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const card of cards) {
      const label = `${card.rank} of ${card.suit.name}`;
      const shortLabel = `${card.rank}${card.suit.symbol}`;
      const idPrefix = `p-${card.rank}-${card.suit.id}`;
      const svg = renderCardSVG(card.rank, card.suit, { idPrefix });
      fragment.appendChild(createCardItem({
        label: shortLabel,
        aria: label,
        svg,
        filename: `card-${card.rank}-${card.suit.id}.png`
      }));
    }
    grid.appendChild(fragment);

    const count = cards.length;
    dom.previewCount.textContent = count + (count === 1 ? ' card' : ' cards');
  }

  function createCardItem({ label, aria, svg, filename }) {
    const item = document.createElement('div');
    item.className = 'card-item';

    const btn = document.createElement('button');
    btn.className = 'card-thumb';
    btn.type = 'button';
    btn.title = `Download ${aria || label} as PNG`;
    btn.setAttribute('aria-label', `Download ${aria || label} as PNG`);
    btn.innerHTML = svg;
    btn.addEventListener('click', () => downloadCardSVG(svg, filename));

    const caption = document.createElement('div');
    caption.className = 'card-caption';
    caption.textContent = label;

    const hint = document.createElement('div');
    hint.className = 'card-download-hint';
    hint.textContent = 'Download PNG';

    item.appendChild(btn);
    item.appendChild(caption);
    item.appendChild(hint);
    return item;
  }

  const renderDebounced = debounce(render, 60);

  // --------------------------------------------------
  // EXPORT / DOWNLOAD
  // --------------------------------------------------
  function downloadCardSVG(svgString, filename) {
    // Render at high resolution for a nice print-quality PNG
    const scale = 3;
    const width = CARD_W * scale;
    const height = CARD_H * scale;
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.decoding = 'async';
    img.onload = function () {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      // Keep transparency when card background is transparent; otherwise use a white base.
      if (state.cardBg !== 'transparent') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) return;
        triggerDownload(blob, filename);
      }, 'image/png');
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      // Fallback: download the SVG directly
      triggerDownload(svgBlob, filename.replace(/\.png$/i, '.svg'));
    };
    img.src = url;
  }

  function triggerDownload(blob, filename) {
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printDeck() {
    // Print the current view. If showing a filtered subset, confirm-free: print what the user sees.
    // For the "full deck" experience, the user can select "Full deck (52)".
    // If they are on a specific filter (like backs), we respect it.
    window.print();
  }


  // --------------------------------------------------
  // UI WIRING
  // --------------------------------------------------
  function syncFaceEditor() {
    const rank = state.activeFace;
    const cfg = state.faces[rank];
    dom.faceLabel.value = cfg.label;
    dom.faceStyle.value = cfg.style;
    dom.faceImage.value = '';
    dom.faceImageName.textContent = cfg.image
      ? 'Custom image loaded. It will be used for this face card.'
      : 'No image selected. The built-in style will be used.';

    // Per-suit inputs
    dom.suitFileInputs.forEach(input => {
      const suitId = input.getAttribute('data-suit');
      // We can't set file input values programmatically; just leave them.
      // Show a small indicator via title.
      const has = cfg.perSuit && cfg.perSuit[suitId];
      input.title = has ? 'Custom image loaded for this suit' : 'No image selected';
    });

    dom.faceScope.value = state.faceScope;
    dom.perSuitUploads.classList.toggle('visible', state.faceScope === 'per-suit');
  }

  function setActiveFace(rank) {
    state.activeFace = rank;
    dom.faceTabs.forEach(tab => {
      const isActive = tab.getAttribute('data-face') === rank;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
      tab.setAttribute('tabindex', isActive ? '0' : '-1');
    });
    syncFaceEditor();
  }

  function bindEvents() {
    // Deck name
    dom.deckName.addEventListener('input', (e) => {
      state.deckName = e.target.value || 'My Custom Deck';
      dom.previewTitle.textContent = state.deckName;
      // Only re-render when showing aces (ace shows deck name) or always is fine (cheap)
      renderDebounced();
    });

    // Accent color
    dom.accentColor.addEventListener('input', (e) => {
      state.accentColor = e.target.value;
      dom.accentColorValue.textContent = e.target.value;
      renderDebounced();
    });

    // Card background mode
    dom.cardBgMode.addEventListener('change', (e) => {
      const mode = e.target.value;
      state.cardBgMode = mode;
      if (mode === 'custom') {
        dom.cardBgCustomWrap.style.display = 'block';
        state.cardBg = dom.cardBg.value;
      } else {
        dom.cardBgCustomWrap.style.display = 'none';
        state.cardBg = mode; // hex or 'transparent'
      }
      render();
    });

    // Custom card bg
    dom.cardBg.addEventListener('input', (e) => {
      state.cardBg = e.target.value;
      state.cardBgMode = 'custom';
      dom.cardBgValue.textContent = e.target.value;
      renderDebounced();
    });

    // Number style
    dom.numberStyle.addEventListener('change', (e) => {
      state.numberStyle = e.target.value;
      render();
    });

    // Index size
    dom.indexSize.addEventListener('change', (e) => {
      state.indexSize = parseInt(e.target.value, 10) || 22;
      render();
    });

    // Suit style
    dom.suitStyle.addEventListener('change', (e) => {
      state.suitStyle = e.target.value;
      render();
    });

    // Suit colors
    dom.blackSuitColor.addEventListener('input', (e) => {
      state.blackSuitColor = e.target.value;
      dom.blackSuitColorValue.textContent = e.target.value;
      renderDebounced();
    });
    dom.redSuitColor.addEventListener('input', (e) => {
      state.redSuitColor = e.target.value;
      dom.redSuitColorValue.textContent = e.target.value;
      renderDebounced();
    });

    // Back style
    dom.backStyle.addEventListener('change', (e) => {
      state.backStyle = e.target.value;
      render();
    });

    // Back color
    dom.backColor.addEventListener('input', (e) => {
      state.backColor = e.target.value;
      dom.backColorValue.textContent = e.target.value;
      renderDebounced();
    });

    // Back text
    dom.backText.addEventListener('input', (e) => {
      state.backText = e.target.value;
      renderDebounced();
    });

    // Face tabs
    dom.faceTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        setActiveFace(tab.getAttribute('data-face'));
      });
      tab.addEventListener('keydown', (e) => {
        const order = ['J', 'Q', 'K'];
        const idx = order.indexOf(state.activeFace);
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setActiveFace(order[(idx + 1) % order.length]);
          dom.faceTabs.find(t => t.getAttribute('data-face') === state.activeFace).focus();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setActiveFace(order[(idx - 1 + order.length) % order.length]);
          dom.faceTabs.find(t => t.getAttribute('data-face') === state.activeFace).focus();
        }
      });
    });

    // Face label
    dom.faceLabel.addEventListener('input', (e) => {
      state.faces[state.activeFace].label = e.target.value;
      renderDebounced();
    });

    // Face style
    dom.faceStyle.addEventListener('change', (e) => {
      state.faces[state.activeFace].style = e.target.value;
      render();
    });

    // Face image upload
    dom.faceImage.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const dataUrl = await fileToDataURL(file);
        state.faces[state.activeFace].image = dataUrl;
        dom.faceImageName.textContent = `Loaded: ${file.name}`;
        render();
      } catch (err) {
        console.error(err);
        dom.faceImageName.textContent = 'Could not load image. Please try another file.';
      }
    });

    // Face image clear
    dom.faceImageClear.addEventListener('click', () => {
      state.faces[state.activeFace].image = null;
      dom.faceImage.value = '';
      dom.faceImageName.textContent = 'No image selected. The built-in style will be used.';
      render();
    });

    // Scope
    dom.faceScope.addEventListener('change', (e) => {
      state.faceScope = e.target.value;
      dom.perSuitUploads.classList.toggle('visible', state.faceScope === 'per-suit');
      render();
    });

    // Per-suit uploads
    dom.suitFileInputs.forEach(input => {
      input.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        const suitId = input.getAttribute('data-suit');
        if (!file) return;
        try {
          const dataUrl = await fileToDataURL(file);
          state.faces[state.activeFace].perSuit[suitId] = dataUrl;
          input.title = `Loaded: ${file.name}`;
          render();
        } catch (err) {
          console.error(err);
          input.title = 'Could not load image.';
        }
      });
    });

    // Preview filter
    dom.previewFilter.addEventListener('change', (e) => {
      state.previewFilter = e.target.value;
      render();
    });

    // Card size
    dom.cardSize.addEventListener('input', (e) => {
      state.cardSize = parseInt(e.target.value, 10) || 130;
      dom.cardGrid.style.setProperty('--card-w', state.cardSize + 'px');
    });

    // Print
    dom.btnPrint.addEventListener('click', printDeck);

    // Reset
    dom.btnReset.addEventListener('click', () => {
      if (!confirm('Reset all settings and images to defaults?')) return;
      resetState();
      syncUIFromState();
      render();
    });
  }

  function resetState() {
    state.deckName = 'My Custom Deck';
    state.accentColor = '#1a4d3a';
    state.cardBg = '#fbf8f2';
    state.cardBgMode = '#fbf8f2';
    state.numberStyle = 'classic';
    state.suitStyle = 'classic';
    state.indexSize = 22;
    state.blackSuitColor = '#1f2d2d';
    state.redSuitColor = '#c0392b';
    state.backStyle = 'classic';
    state.backColor = '#1a4d3a';
    state.backText = '';
    state.activeFace = 'J';
    state.faceScope = 'all';
    state.faces = clone(DEFAULT_FACE_CONFIG);
    state.previewFilter = 'all';
    state.cardSize = 130;
  }

  function syncUIFromState() {
    dom.deckName.value = state.deckName;
    dom.previewTitle.textContent = state.deckName;
    dom.accentColor.value = state.accentColor;
    dom.accentColorValue.textContent = state.accentColor;

    dom.cardBgMode.value = state.cardBgMode;
    dom.cardBgCustomWrap.style.display = state.cardBgMode === 'custom' ? 'block' : 'none';
    dom.cardBg.value = (state.cardBgMode === 'custom') ? state.cardBg : '#fbf8f2';
    dom.cardBgValue.textContent = dom.cardBg.value;

    dom.numberStyle.value = state.numberStyle;
    dom.indexSize.value = String(state.indexSize);
    dom.suitStyle.value = state.suitStyle;

    dom.blackSuitColor.value = state.blackSuitColor;
    dom.blackSuitColorValue.textContent = state.blackSuitColor;
    dom.redSuitColor.value = state.redSuitColor;
    dom.redSuitColorValue.textContent = state.redSuitColor;

    dom.backStyle.value = state.backStyle;
    dom.backColor.value = state.backColor;
    dom.backColorValue.textContent = state.backColor;
    dom.backText.value = state.backText;
    dom.previewFilter.value = state.previewFilter;
    dom.cardSize.value = state.cardSize;
    dom.cardGrid.style.setProperty('--card-w', state.cardSize + 'px');
    dom.suitFileInputs.forEach(input => { input.value = ''; input.title = ''; });
    setActiveFace(state.activeFace);
  }

  // --------------------------------------------------
  // INIT
  // --------------------------------------------------
  function init() {
    bindEvents();
    syncUIFromState();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
