/* Templates de carrossel. Cada template desenha um slide num canvas.
 * S = { ctx, W, H, slide:{label,title,body,kind}, i, n, c:{bg,fg,accent}, f:{title,body}, cfg, avatar, kind }
 */
(function () {
  const E = window.Engine;
  const { withAlpha, contrast, drawBlocks, text, drawProfile, drawSwipe, counter, rr } = E;

  function titleSize(kind, cover, cta, content) {
    return kind === 'cover' ? cover : kind === 'cta' ? cta : content;
  }

  /** Botão "Segue @perfil" no slide final. */
  function ctaPill(S, x, y, o = {}) {
    const ctx = S.ctx;
    const label = o.label || `Segue ${S.cfg.handle || ''}`.trim();
    const size = o.size || 34;
    ctx.save();
    ctx.font = `700 ${size}px ${E.fontStack(S.f.body)}`;
    const w = ctx.measureText(label).width + size * 1.6;
    const h = size * 2.1;
    const px = o.align === 'center' ? x - w / 2 : x;
    rr(ctx, px, y, w, h, h / 2);
    ctx.fillStyle = o.bg || S.c.accent;
    ctx.fill();
    ctx.restore();
    text(S, label, px + w / 2, y + h / 2 + 1, { size, weight: 700, color: o.color || contrast(o.bg || S.c.accent), align: 'center' });
    return h;
  }

  /** Desenha uma imagem com altura fixa; devolve a largura. */
  function drawImg(ctx, img, x, y, h, align) {
    if (!img) return 0;
    const w = (img.width / img.height) * h;
    const px = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.drawImage(img, px, y, w, h);
    return w;
  }

  const TEMPLATES = {
    radar: {
      name: 'Radar Diplomático',
      colors: { bg: '#020D2E', fg: '#FCF7ED', accent: '#F0A912' },
      fonts: { title: 'Playfair Display', body: 'Inter' },
      draw(S) {
        const { ctx, W, H, c, f, slide, kind, i, n } = S;
        const p = 90;
        const gold = c.accent;
        const goldLight = E.mix(gold, '#FFFFFF', 0.35);
        const goldDark = E.mix(gold, '#000000', 0.3);

        // fundo: azul profundo com luz central
        ctx.fillStyle = c.bg;
        ctx.fillRect(0, 0, W, H);
        const bg = ctx.createRadialGradient(W * 0.5, H * 0.38, 0, W * 0.5, H * 0.38, H * 0.85);
        bg.addColorStop(0, withAlpha(E.mix(c.bg, '#2B4C9B', 0.45), 1));
        bg.addColorStop(1, withAlpha(c.bg, 0));
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // radar decorativo (roda ao longo do carrossel)
        const cover = kind === 'cover';
        const rx = cover ? W * 0.5 : W * 0.9;
        const ry = cover ? H * 0.3 : H * 0.1;
        const R = cover ? W * 0.62 : W * 0.42;
        ctx.save();
        ctx.lineWidth = 2;
        for (let k = 1; k <= 4; k++) {
          ctx.beginPath();
          ctx.arc(rx, ry, (R * k) / 4, 0, Math.PI * 2);
          ctx.strokeStyle = withAlpha(gold, 0.05 + 0.03 * k);
          ctx.stroke();
        }
        ctx.strokeStyle = withAlpha(gold, 0.1);
        ctx.beginPath();
        ctx.moveTo(rx - R, ry); ctx.lineTo(rx + R, ry);
        ctx.moveTo(rx, ry - R); ctx.lineTo(rx, ry + R);
        ctx.stroke();
        // em slides de conteúdo o feixe varre só o quadrante de cima, para não tapar o texto
        const a0 = cover ? -0.35 : -Math.PI + 0.75 + (n > 1 ? (i / (n - 1)) * (Math.PI - 0.75) : 0.5);
        if (ctx.createConicGradient) {
          const cg = ctx.createConicGradient(a0 - 0.7, rx, ry);
          cg.addColorStop(0, withAlpha(gold, 0));
          cg.addColorStop(0.11, withAlpha(gold, cover ? 0.3 : 0.2));
          cg.addColorStop(0.111, withAlpha(gold, 0));
          cg.addColorStop(1, withAlpha(gold, 0));
          ctx.fillStyle = cg;
        } else ctx.fillStyle = withAlpha(gold, 0.12);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.arc(rx, ry, R, a0 - 0.7, a0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // linhas douradas em curva no fundo
        ctx.save();
        ctx.shadowColor = gold;
        ctx.shadowBlur = 18;
        for (const [y0, y1, cy, alpha, lw] of [[H * 0.9, H * 1.02, H * 0.82, 0.9, 3], [H * 0.95, H * 1.06, H * 0.88, 0.45, 2]]) {
          const lg = ctx.createLinearGradient(0, 0, W, 0);
          lg.addColorStop(0, withAlpha(gold, 0));
          lg.addColorStop(0.15, withAlpha(goldLight, alpha));
          lg.addColorStop(0.6, withAlpha(gold, alpha * 0.4));
          lg.addColorStop(1, withAlpha(gold, 0));
          ctx.strokeStyle = lg;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(-20, y0);
          ctx.quadraticCurveTo(W * 0.45, cy, W + 20, y1);
          ctx.stroke();
        }
        ctx.restore();

        const counterTxt = `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
        const goldLine = (x1, x2, y) => {
          const lg = ctx.createLinearGradient(x1, 0, x2, 0);
          lg.addColorStop(0, withAlpha(gold, 0));
          lg.addColorStop(0.5, withAlpha(gold, 0.9));
          lg.addColorStop(1, withAlpha(gold, 0));
          ctx.fillStyle = lg;
          ctx.fillRect(x1, y, x2 - x1, 2);
        };

        const labelBlock = { text: slide.label, family: 'Cinzel', weight: 700, size: 32, lh: 1.3, color: gold, upper: true };
        const titleBlock = (size) => ({ text: slide.title, family: f.title, weight: 700, size, lh: 1.12, color: c.fg, hlColor: gold, mt: 26 });
        const bodyBlock = { text: slide.body, family: f.body, weight: 400, size: 42, lh: 1.5, color: withAlpha(c.fg, 0.82), hlColor: goldLight, hlWeight: 700, mt: 40 };

        if (kind === 'cover' || kind === 'cta') {
          const logoImg = kind === 'cover' ? S.logo : S.emblem;
          const logoH = kind === 'cover' ? Math.min(H * 0.3, 400) : Math.min(H * 0.17, 230);
          const showPill = kind === 'cta' && S.cfg.handle;
          const top = p + 10;
          if (logoImg) drawImg(ctx, logoImg, W / 2, top, logoH, 'center');
          const boxTop = top + (logoImg ? logoH + 50 : 40);
          const r = drawBlocks(
            S,
            [labelBlock, titleBlock(kind === 'cover' ? 92 : 84), bodyBlock],
            { x: p, y: boxTop, w: W - 2 * p, h: H - boxTop - p - 110 },
            { valign: 'center', align: 'center', after: showPill ? 150 : 0 }
          );
          if (slide.label && r.textTop) goldLine(p, W - p, r.textTop - 30);
          if (showPill) ctaPill(S, W / 2, r.textBottom + 64, { align: 'center', bg: gold, color: c.bg, size: 36 });
          if (S.cfg.showProfile) text(S, S.cfg.handle, p, H - p, { size: 28, weight: 500, color: withAlpha(c.fg, 0.65) });
          if (kind === 'cover') drawSwipe(S, W - p, H - p, { size: 26, weight: 700, color: gold, family: 'Cinzel', upper: true, spacing: 3 });
          return;
        }

        // cabeçalho: emblema + nome da marca + contador
        const eh = 92;
        const ew = S.emblem ? drawImg(ctx, S.emblem, p, p - 20, eh) : 0;
        if (S.cfg.showProfile) {
          text(S, (S.cfg.name || '').toUpperCase(), p + ew + 22, p + 12, { size: 28, weight: 700, color: c.fg, family: 'Cinzel', spacing: 3 });
          text(S, S.cfg.handle, p + ew + 22, p + 50, { size: 24, weight: 500, color: withAlpha(c.fg, 0.6) });
        }
        if (S.cfg.numbers) text(S, counterTxt, W - p, p + 28, { size: 28, weight: 700, color: gold, align: 'right', family: 'Cinzel', spacing: 2 });
        goldLine(p, W - p, p + 100);

        const boxTop = p + 170;
        drawBlocks(S, [labelBlock, titleBlock(80), bodyBlock], { x: p, y: boxTop, w: W - 2 * p, h: H - boxTop - p - 120 }, { valign: 'center' });

        ctx.fillStyle = gold;
        ctx.fillRect(p, H - p - 4, 70, 6);
        drawSwipe(S, W - p, H - p, { size: 26, weight: 700, color: gold, family: 'Cinzel', upper: true, spacing: 3 });
      },
    },

    minimal: {
      name: 'Minimal',
      colors: { bg: '#F7F5F0', fg: '#141414', accent: '#E4572E' },
      fonts: { title: 'Inter', body: 'Inter' },
      draw(S) {
        const { ctx, W, H, c, f, slide, kind } = S;
        const p = 90;
        ctx.fillStyle = c.bg;
        ctx.fillRect(0, 0, W, H);

        if (S.cfg.showProfile) drawProfile(S, p, p - 6, { d: 68 });
        if (S.cfg.numbers) text(S, counter(S), W - p, p + 28, { size: 28, weight: 600, color: withAlpha(c.fg, 0.45), align: 'right' });

        const box = { x: p, y: p + 150, w: W - 2 * p, h: H - 2 * p - 270 };
        const showPill = kind === 'cta' && S.cfg.handle;
        const r = drawBlocks(
          S,
          [
            { text: slide.label, family: f.body, weight: 700, size: 30, lh: 1.3, color: c.accent, upper: true },
            { text: slide.title, family: f.title, weight: 800, size: titleSize(kind, 116, 96, 80), lh: 1.06, color: c.fg, hlColor: c.accent, mt: 28 },
            { text: slide.body, family: f.body, weight: 400, size: kind === 'cover' ? 44 : 42, lh: 1.42, color: withAlpha(c.fg, 0.78), hlColor: c.accent, hlWeight: 700, mt: 40 },
          ],
          box,
          { valign: 'center', after: showPill ? 140 : 0 }
        );
        if (showPill) ctaPill(S, p, r.textBottom + 60);

        ctx.fillStyle = c.accent;
        ctx.fillRect(p, H - p - 6, 90, 10);
        drawSwipe(S, W - p, H - p, { size: 28, color: withAlpha(c.fg, 0.6) });
      },
    },

    bloco: {
      name: 'Bloco',
      colors: { bg: '#FF4D2E', fg: '#FFFFFF', accent: '#111111' },
      fonts: { title: 'Montserrat', body: 'Inter' },
      draw(S) {
        const { ctx, W, H, c, f, slide, kind, i } = S;
        const p = 86;
        ctx.fillStyle = c.bg;
        ctx.fillRect(0, 0, W, H);

        // número gigante em contorno
        ctx.save();
        ctx.font = `900 520px ${E.fontStack(f.title)}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'alphabetic';
        ctx.lineWidth = 4;
        ctx.strokeStyle = withAlpha(c.fg, 0.22);
        ctx.strokeText(String(i + 1).padStart(2, '0'), W + 30, H * 0.42);
        ctx.restore();

        if (S.cfg.numbers) text(S, counter(S), p, p + 20, { size: 30, weight: 800, color: c.fg });
        if (S.cfg.showProfile) text(S, S.cfg.handle, W - p, p + 20, { size: 30, weight: 700, color: c.fg, align: 'right' });

        const box = { x: p, y: p + 120, w: W - 2 * p, h: H - 2 * p - 240 };
        drawBlocks(
          S,
          [
            { text: slide.label, family: f.body, weight: 800, size: 30, lh: 1.3, color: c.fg, upper: true, hlColor: c.accent },
            { text: slide.title, family: f.title, weight: 900, size: titleSize(kind, 128, 108, 88), lh: 1.0, color: c.fg, upper: true, hlColor: contrast(c.accent), hlBg: c.accent, mt: 26 },
            { text: slide.body, family: f.body, weight: 500, size: 42, lh: 1.4, color: c.fg, hlColor: c.fg, hlBg: withAlpha(c.accent, 0.35), hlWeight: 700, mt: 44 },
          ],
          box,
          { valign: kind === 'content' ? 'bottom' : 'center' }
        );

        ctx.fillStyle = c.fg;
        ctx.fillRect(p, H - p - 2, W - 2 * p, 4);
        if (kind === 'cta' && S.cfg.showProfile) text(S, S.cfg.name, p, H - p + 40 - 80, { size: 30, weight: 700, color: c.fg });
        drawSwipe(S, W - p, H - p - 50, { size: 30, weight: 800, color: c.fg, upper: true, spacing: 2 });
      },
    },

    post: {
      name: 'Post de texto',
      colors: { bg: '#FFFFFF', fg: '#0F1419', accent: '#1D9BF0' },
      fonts: { title: 'Inter', body: 'Inter' },
      draw(S) {
        const { ctx, W, H, c, f, slide, kind } = S;
        const p = 100;
        ctx.fillStyle = c.bg;
        ctx.fillRect(0, 0, W, H);

        const header = S.cfg.showProfile ? 170 : 0;
        const box = { x: p, y: p, w: W - 2 * p, h: H - 2 * p - 60 };
        const r = drawBlocks(
          S,
          [
            { text: slide.label, family: f.body, weight: 700, size: 34, lh: 1.3, color: c.accent },
            { text: slide.title, family: f.title, weight: 700, size: titleSize(kind, 72, 64, 58), lh: 1.22, color: c.fg, hlColor: c.accent, mt: 18 },
            { text: slide.body, family: f.body, weight: 400, size: kind === 'cover' ? 50 : 48, lh: 1.42, color: c.fg, hlColor: c.accent, hlWeight: 600, mt: 34 },
          ],
          box,
          { valign: 'center', before: header }
        );
        if (S.cfg.showProfile) drawProfile(S, p, r.top, { d: 112, nameSize: 44, handleSize: 38, handleColor: withAlpha(c.fg, 0.5) });

        if (S.cfg.numbers) text(S, counter(S), W - p, H - p + 10, { size: 30, weight: 500, color: withAlpha(c.fg, 0.4), align: 'right' });
        drawSwipe(S, p, H - p + 10, { size: 30, weight: 500, color: withAlpha(c.fg, 0.4), align: 'left' });
      },
    },

    neon: {
      name: 'Gradiente',
      colors: { bg: '#0B0B14', fg: '#FFFFFF', accent: '#8B5CFF' },
      fonts: { title: 'Space Grotesk', body: 'Inter' },
      draw(S) {
        const { ctx, W, H, c, f, slide, kind, i, n } = S;
        const p = 90;
        ctx.fillStyle = c.bg;
        ctx.fillRect(0, 0, W, H);

        // brilhos que se movem ao longo do carrossel
        const t = n > 1 ? i / (n - 1) : 0;
        const g1 = ctx.createRadialGradient(W * (0.95 - t * 0.6), H * 0.08, 0, W * (0.95 - t * 0.6), H * 0.08, W * 0.85);
        g1.addColorStop(0, withAlpha(c.accent, 0.75));
        g1.addColorStop(1, withAlpha(c.accent, 0));
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, W, H);
        const g2 = ctx.createRadialGradient(W * (0.05 + t * 0.5), H * 0.98, 0, W * (0.05 + t * 0.5), H * 0.98, W * 0.7);
        g2.addColorStop(0, withAlpha(c.accent, 0.35));
        g2.addColorStop(1, withAlpha(c.accent, 0));
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, W, H);

        // etiqueta com @
        if (S.cfg.showProfile && S.cfg.handle) {
          ctx.save();
          ctx.font = `500 28px ${E.fontStack(f.body)}`;
          const w = ctx.measureText(S.cfg.handle).width + 56;
          rr(ctx, p, p - 10, w, 60, 30);
          ctx.fillStyle = withAlpha(c.fg, 0.08);
          ctx.fill();
          ctx.strokeStyle = withAlpha(c.fg, 0.22);
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
          text(S, S.cfg.handle, p + 28, p + 21, { size: 28, weight: 500, color: c.fg });
        }
        if (S.cfg.numbers) text(S, counter(S), W - p, p + 21, { size: 28, weight: 500, color: withAlpha(c.fg, 0.6), align: 'right' });

        const box = { x: p, y: p + 120, w: W - 2 * p, h: H - 2 * p - 240 };
        const showPill = kind === 'cta' && S.cfg.handle;
        const r = drawBlocks(
          S,
          [
            { text: slide.label, family: f.body, weight: 600, size: 30, lh: 1.3, color: c.accent, upper: true },
            { text: slide.title, family: f.title, weight: 700, size: titleSize(kind, 112, 96, 80), lh: 1.05, color: c.fg, hlColor: c.accent, mt: 26 },
            { text: slide.body, family: f.body, weight: 400, size: 42, lh: 1.45, color: withAlpha(c.fg, 0.75), hlColor: c.fg, hlWeight: 700, mt: 40 },
          ],
          box,
          { valign: kind === 'content' ? 'bottom' : 'center', after: showPill ? 140 : 0 }
        );
        if (showPill) ctaPill(S, p, r.textBottom + 60, { bg: c.fg, color: c.bg });

        // pontos de progresso
        const dotY = H - p + 10;
        let x = p;
        for (let k = 0; k < n; k++) {
          const active = k === i;
          const w = active ? 44 : 14;
          rr(ctx, x, dotY - 7, w, 14, 7);
          ctx.fillStyle = active ? c.accent : withAlpha(c.fg, 0.3);
          ctx.fill();
          x += w + 10;
        }
        drawSwipe(S, W - p, dotY, { size: 28, color: withAlpha(c.fg, 0.7) });
      },
    },

    editorial: {
      name: 'Editorial',
      colors: { bg: '#F2ECE2', fg: '#1E1B18', accent: '#B4442E' },
      fonts: { title: 'DM Serif Display', body: 'Lora' },
      draw(S) {
        const { ctx, W, H, c, f, slide, kind, i } = S;
        const p = 90;
        ctx.fillStyle = c.bg;
        ctx.fillRect(0, 0, W, H);

        const sans = 'Inter';
        if (S.cfg.showProfile) text(S, S.cfg.name, p, p, { size: 24, weight: 600, color: c.fg, upper: true, spacing: 4, family: sans });
        if (S.cfg.numbers) text(S, `Nº ${String(i + 1).padStart(2, '0')}`, W - p, p, { size: 24, weight: 600, color: c.fg, align: 'right', spacing: 4, family: sans });
        ctx.fillStyle = c.fg;
        ctx.fillRect(p, p + 36, W - 2 * p, 2);
        ctx.fillRect(p, H - p - 36, W - 2 * p, 2);

        let top = p + 100;
        if (kind === 'content') {
          ctx.save();
          ctx.font = `400 200px ${E.fontStack(f.title)}`;
          ctx.fillStyle = c.accent;
          ctx.textBaseline = 'top';
          ctx.fillText(String(S.cfg.cover ? i : i + 1).padStart(2, '0'), p - 6, top - 20);
          ctx.restore();
          top += 210;
        }
        const box = { x: p, y: top, w: W - 2 * p, h: H - p - 90 - top };
        drawBlocks(
          S,
          [
            { text: slide.label, family: sans, weight: 600, size: 26, lh: 1.3, color: c.accent, upper: true },
            { text: slide.title, family: f.title, weight: 400, size: titleSize(kind, 124, 100, 84), lh: 1.04, color: c.fg, hlColor: c.accent, hlItalic: true, mt: 26 },
            { text: slide.body, family: f.body, weight: 400, size: 42, lh: 1.5, color: withAlpha(c.fg, 0.85), hlColor: c.accent, hlItalic: true, mt: 40 },
          ],
          box,
          { valign: kind === 'content' ? 'top' : 'center', align: kind === 'content' ? 'left' : 'center' }
        );

        if (S.cfg.showProfile) text(S, S.cfg.handle, p, H - p, { size: 24, weight: 500, color: c.fg, family: sans, spacing: 2 });
        drawSwipe(S, W - p, H - p, { size: 24, weight: 600, color: c.fg, family: sans, upper: true, spacing: 4 });
      },
    },

    split: {
      name: 'Dividido',
      colors: { bg: '#FFFFFF', fg: '#111111', accent: '#2E5BFF' },
      fonts: { title: 'Poppins', body: 'Poppins' },
      draw(S) {
        const { ctx, W, H, c, f, slide, kind } = S;
        const p = 86;
        const full = kind !== 'content';
        const bandH = full ? H : Math.round(H * 0.46);
        const onAccent = contrast(c.accent);

        ctx.fillStyle = c.bg;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = c.accent;
        ctx.fillRect(0, 0, W, bandH);

        if (S.cfg.numbers) text(S, counter(S), W - p, p, { size: 28, weight: 600, color: withAlpha(onAccent, 0.8), align: 'right' });
        if (S.cfg.showProfile) text(S, S.cfg.handle, p, p, { size: 28, weight: 600, color: withAlpha(onAccent, 0.8) });

        if (full) {
          const showPill = kind === 'cta' && S.cfg.handle;
          const r = drawBlocks(
            S,
            [
              { text: slide.label, family: f.body, weight: 600, size: 30, lh: 1.3, color: withAlpha(onAccent, 0.8), upper: true },
              { text: slide.title, family: f.title, weight: 800, size: titleSize(kind, 116, 96, 80), lh: 1.08, color: onAccent, hlColor: c.accent, hlBg: onAccent, mt: 26 },
              { text: slide.body, family: f.body, weight: 400, size: 42, lh: 1.45, color: withAlpha(onAccent, 0.85), hlColor: onAccent, hlWeight: 700, mt: 40 },
            ],
            { x: p, y: p + 100, w: W - 2 * p, h: H - 2 * p - 200 },
            { valign: 'center', after: showPill ? 140 : 0 }
          );
          if (showPill) ctaPill(S, p, r.textBottom + 60, { bg: onAccent, color: c.accent });
          drawSwipe(S, W - p, H - p, { size: 28, color: onAccent });
          return;
        }

        drawBlocks(
          S,
          [
            { text: slide.label, family: f.body, weight: 600, size: 28, lh: 1.3, color: withAlpha(onAccent, 0.8), upper: true },
            { text: slide.title, family: f.title, weight: 800, size: 80, lh: 1.08, color: onAccent, hlColor: c.accent, hlBg: onAccent, mt: 22 },
          ],
          { x: p, y: p + 80, w: W - 2 * p, h: bandH - p - 120 },
          { valign: 'bottom' }
        );
        drawBlocks(
          S,
          [{ text: slide.body, family: f.body, weight: 400, size: 44, lh: 1.5, color: c.fg, hlColor: c.accent, hlWeight: 700 }],
          { x: p, y: bandH + 70, w: W - 2 * p, h: H - bandH - 70 - p - 80 },
          { valign: 'top' }
        );
        if (S.cfg.showProfile) drawProfile(S, p, H - p - 44, { d: 56 });
        drawSwipe(S, W - p, H - p - 16, { size: 28, color: withAlpha(c.fg, 0.6) });
      },
    },
  };

  window.TEMPLATES = TEMPLATES;
})();
