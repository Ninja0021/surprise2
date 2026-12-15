import * as THREE from 'three';

/**
 * Builds high-DPI multi-page Unicode texture atlases (512x78px per phrase slot)
 * so zoomed-in multilingual text remains print-sharp across all 403+ languages.
 */
export function buildMultilingualAtlas(languages, maxPages = 6) {
  const PAGE_SIZE = 2048;
  const COLS = 4;
  const ROWS = 26;
  const SLOTS_PER_PAGE = COLS * ROWS; // 104 ultra-crisp slots per 2048x2048 page
  const CELL_W = PAGE_SIZE / COLS; // 512px
  const CELL_H = PAGE_SIZE / ROWS; // ~78.77px

  const pageCount = Math.min(maxPages, Math.max(1, Math.ceil(languages.length / SLOTS_PER_PAGE)));
  const textures = [];
  const entries = [];

  const FONT_FAMILY =
    '"Noto Sans", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Arabic", ' +
    '"Noto Sans SC", "Noto Sans JP", "Noto Sans KR", "Apple Symbols", ' +
    '"Segoe UI Symbol", "Noto Sans Egyptian Hieroglyphs", system-ui, sans-serif';

  for (let p = 0; p < pageCount; p++) {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_SIZE;
    canvas.height = PAGE_SIZE;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, PAGE_SIZE, PAGE_SIZE);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';

    const startIdx = p * SLOTS_PER_PAGE;
    const endIdx = Math.min(languages.length, startIdx + SLOTS_PER_PAGE);

    for (let i = startIdx; i < endIdx; i++) {
      const localIdx = i - startIdx;
      const col = localIdx % COLS;
      const row = Math.floor(localIdx / COLS);

      const x0 = col * CELL_W;
      const y0 = row * CELL_H;
      const cx = x0 + CELL_W * 0.5;
      const cy = y0 + CELL_H * 0.52;

      const phrase = languages[i].text;
      let fontSize = 50;
      ctx.font = `600 ${fontSize}px ${FONT_FAMILY}`;
      let measured = ctx.measureText(phrase).width;

      const maxDrawWidth = CELL_W - 28;
      if (measured > maxDrawWidth && measured > 0) {
        fontSize = Math.max(20, Math.floor(fontSize * (maxDrawWidth / measured)));
        ctx.font = `600 ${fontSize}px ${FONT_FAMILY}`;
        measured = ctx.measureText(phrase).width;
      }

      ctx.fillText(phrase, cx, cy);

      const padX = 10;
      const padY = 6;
      const boxW = Math.min(CELL_W - 4, measured + padX * 2);
      const boxH = CELL_H - padY * 2;

      const u0 = (cx - boxW * 0.5) / PAGE_SIZE;
      const uW = boxW / PAGE_SIZE;
      const vTop = 1.0 - (y0 + padY) / PAGE_SIZE;
      const vH = boxH / PAGE_SIZE;
      const v0 = vTop - vH;

      entries.push({
        langIndex: i,
        page: p,
        u0,
        v0,
        uW,
        vH,
        aspect: Math.max(1.1, boxW / boxH)
      });
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = true;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.needsUpdate = true;
    textures.push(texture);
  }

  while (textures.length < maxPages) {
    const dummyCanvas = document.createElement('canvas');
    dummyCanvas.width = 4;
    dummyCanvas.height = 4;
    textures.push(new THREE.CanvasTexture(dummyCanvas));
  }

  return {
    textures,
    entries,
    pageCount,
    dispose() {
      textures.forEach((t) => t.dispose());
    }
  };
}
