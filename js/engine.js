/* Motor de desenho: texto rico (**destaque**), quebra de linhas e ajuste automático. */
(function () {
  const SERIF = ['Playfair Display', 'DM Serif Display', 'Lora', 'Cinzel'];

  function fontStack(f) {
    return `"${f}", ${SERIF.includes(f) ? 'Georgia, serif' : 'system-ui, -apple-system, "Segoe UI", sans-serif'}`;
  }

  function hexToRgb(hex) {
    let h = (hex || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function withAlpha(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  function mix(a, b, t) {
    const A = hexToRgb(a);
    const B = hexToRgb(b);
    return '#' + A.map((v, k) => Math.round(v + (B[k] - v) * t).toString(16).padStart(2, '0')).join('');
  }

  function luminance(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /** Cor de texto legível sobre um fundo. */
  function contrast(hex) {
    return luminance(hex) > 0.4 ? '#111111' : '#FFFFFF';
  }

  function initials(name) {
    return (name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase();
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** "texto **destaque** texto" -> [{t, hl}] */
  function parseRich(text) {
    const out = [];
    let hl = false;
    text.split('**').forEach((seg, i) => {
      if (i > 0) hl = !hl;
      if (seg) out.push({ t: seg, hl });
    });
    return out;
  }

  function layoutBlock(ctx, b, maxW, s) {
    const size = b.size * s;
    const lineH = size * (b.lh || 1.2);
    const fam = fontStack(b.family);
    const it = b.italic ? 'italic ' : '';
    const fN = `${it}${b.weight || 400} ${size}px ${fam}`;
    const fH = `${b.hlItalic ? 'italic ' : it}${b.hlWeight || b.weight || 400} ${size}px ${b.hlFamily ? fontStack(b.hlFamily) : fam}`;
    const text = b.upper ? b.text.toUpperCase() : b.text;
    const lines = [];
    let tooWide = false;

    ctx.font = fN;
    const spaceW = ctx.measureText(' ').width;

    for (let para of text.split('\n')) {
      if (!para.trim()) {
        if (lines.length) lines.push({ gap: true, h: lineH * 0.45 });
        continue;
      }
      para = para.replace(/^\s*[-*•]\s+/, '•  ').replace(/^\s*(\d+)[.)]\s+/, '$1. ');

      const words = [];
      let cur = null;
      for (const r of parseRich(para)) {
        for (const pc of r.t.split(/(\s+)/)) {
          if (pc === '') continue;
          if (/^\s+$/.test(pc)) {
            cur = null;
            continue;
          }
          if (!cur) {
            cur = { runs: [], w: 0 };
            words.push(cur);
          }
          ctx.font = r.hl ? fH : fN;
          const w = ctx.measureText(pc).width;
          cur.runs.push({ t: pc, hl: r.hl, w });
          cur.w += w;
        }
      }

      let line = { runs: [], w: 0 };
      for (const wd of words) {
        if (wd.w > maxW) tooWide = true;
        if (line.runs.length && line.w + spaceW + wd.w > maxW) {
          lines.push({ runs: line.runs, w: line.w, h: lineH });
          line = { runs: [], w: 0 };
        }
        if (line.runs.length) {
          const prev = line.runs[line.runs.length - 1];
          line.runs.push({ t: ' ', hl: prev.hl && wd.runs[0].hl, w: spaceW, space: true });
          line.w += spaceW;
        }
        for (const r of wd.runs) line.runs.push(r);
        line.w += wd.w;
      }
      if (line.runs.length) lines.push({ runs: line.runs, w: line.w, h: lineH });
    }
    while (lines.length && lines[lines.length - 1].gap) lines.pop();
    const height = lines.reduce((a, l) => a + l.h, 0);
    return { b, lines, height, size, fN, fH, lineH, tooWide };
  }

  function fitBlocks(ctx, blocks, maxW, maxH) {
    let res;
    for (let s = 1; s >= 0.2; s *= 0.94) {
      const ls = blocks.map((b) => layoutBlock(ctx, b, maxW, s));
      let total = 0;
      ls.forEach((l, i) => {
        if (i > 0) total += (l.b.mt || 0) * s;
        total += l.height;
      });
      res = { ls, total, s };
      if (total <= maxH && !ls.some((l) => l.tooWide)) break;
    }
    return res;
  }

  /**
   * Desenha blocos de texto dentro de uma caixa, encolhendo-os até caberem.
   * opt: { align: left|center|right, valign: top|center|bottom, before, after }
   * before/after: altura reservada antes/depois do texto (para cabeçalhos, botões...).
   */
  /** Pinta um resultado de fitBlocks a partir de y. Devolve o y final. */
  function paintFit(S, fit, box, y, align) {
    const ctx = S.ctx;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    fit.ls.forEach((l, i) => {
      if (i > 0) y += (l.b.mt || 0) * fit.s;
      for (const ln of l.lines) {
        if (ln.gap) {
          y += ln.h;
          continue;
        }
        let x0 = box.x;
        if (align === 'center') x0 = box.x + (box.w - ln.w) / 2;
        else if (align === 'right') x0 = box.x + box.w - ln.w;
        const mid = y + ln.h / 2 + l.size * 0.03;

        if (l.b.hlBg) {
          let x = x0;
          ctx.fillStyle = l.b.hlBg;
          const bh = Math.min(ln.h, l.size * 1.12);
          for (const r of ln.runs) {
            if (r.hl) ctx.fillRect(x - 2, mid - bh / 2, r.w + 4, bh);
            x += r.w;
          }
        }
        let x = x0;
        for (const r of ln.runs) {
          if (!r.space) {
            ctx.font = r.hl ? l.fH : l.fN;
            ctx.fillStyle = r.hl ? l.b.hlColor || l.b.color : l.b.color;
            ctx.fillText(r.t, x, mid);
          }
          x += r.w;
        }
        y += ln.h;
      }
    });
    ctx.restore();
    return y;
  }

  /** Mede e ajusta blocos (sem desenhar). */
  function fit(ctx, blocks, w, maxH) {
    blocks = blocks.filter((b) => b && b.text && b.text.trim());
    return blocks.length ? fitBlocks(ctx, blocks, w, maxH) : { ls: [], total: 0, s: 1 };
  }

  /**
   * Desenha blocos de texto dentro de uma caixa, encolhendo-os até caberem.
   * opt: { align: left|center|right, valign: top|center|bottom, before, after }
   * before/after: altura reservada antes/depois do texto (para cabeçalhos, botões...).
   */
  function drawBlocks(S, blocks, box, opt = {}) {
    const before = opt.before || 0;
    const after = opt.after || 0;
    const f = fit(S.ctx, blocks, box.w, box.h - before - after);
    const totalH = before + f.total + after;
    let y = box.y;
    if (opt.valign === 'center') y = box.y + (box.h - totalH) / 2;
    else if (opt.valign === 'bottom') y = box.y + box.h - totalH;
    const top = y;
    y += before;
    const textTop = y;
    y = paintFit(S, f, box, y, opt.align);
    return { top, textTop, textBottom: y, bottom: y + after, scale: f.s };
  }

  function text(S, str, x, y, o = {}) {
    const ctx = S.ctx;
    ctx.save();
    ctx.font = `${o.italic ? 'italic ' : ''}${o.weight || 500} ${o.size || 28}px ${fontStack(o.family || S.f.body)}`;
    ctx.fillStyle = o.color || S.c.fg;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = (o.spacing || 0) + 'px';
    const s = o.upper ? String(str).toUpperCase() : String(str);
    ctx.fillText(s, x, y);
    const w = ctx.measureText(s).width;
    ctx.restore();
    return w;
  }

  function drawAvatar(S, x, y, d, ring) {
    const ctx = S.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
    ctx.closePath();
    if (S.avatar) {
      ctx.save();
      ctx.clip();
      const img = S.avatar;
      const r = Math.max(d / img.width, d / img.height);
      const iw = img.width * r;
      const ih = img.height * r;
      ctx.drawImage(img, x + (d - iw) / 2, y + (d - ih) / 2, iw, ih);
      ctx.restore();
    } else {
      ctx.fillStyle = S.c.accent;
      ctx.fill();
      ctx.fillStyle = contrast(S.c.accent);
      ctx.font = `700 ${d * 0.4}px ${fontStack(S.f.body)}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(initials(S.cfg.name), x + d / 2, y + d / 2 + d * 0.03);
    }
    if (ring) {
      ctx.beginPath();
      ctx.arc(x + d / 2, y + d / 2, d / 2 + 3, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = ring;
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Avatar + nome + @ lado a lado. */
  function drawProfile(S, x, y, o = {}) {
    const d = o.d || 64;
    drawAvatar(S, x, y, d, o.ring);
    const tx = x + d + d * 0.28;
    text(S, S.cfg.name || '', tx, y + d * 0.3, { size: o.nameSize || d * 0.44, weight: 700, color: o.nameColor || S.c.fg });
    text(S, S.cfg.handle || '', tx, y + d * 0.76, { size: o.handleSize || d * 0.38, weight: 400, color: o.handleColor || withAlpha(S.c.fg, 0.55) });
  }

  function drawSwipe(S, x, y, o = {}) {
    if (!S.cfg.swipe || S.i >= S.n - 1) return;
    const ctx = S.ctx;
    const size = o.size || 28;
    const color = o.color || S.c.fg;
    const label = o.label || 'Deslize';
    const arrowW = size * 1.3;
    ctx.save();
    ctx.font = `${o.weight || 600} ${size}px ${fontStack(o.family || S.f.body)}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = (o.spacing || 0) + 'px';
    const lbl = o.upper ? label.toUpperCase() : label;
    const tw = ctx.measureText(lbl).width;
    const total = tw + size * 0.5 + arrowW;
    const sx = o.align === 'left' ? x : x - total;
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(lbl, sx, y);
    const ax = sx + tw + size * 0.5;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, size * 0.1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, y);
    ctx.lineTo(ax + arrowW, y);
    ctx.moveTo(ax + arrowW - size * 0.4, y - size * 0.4);
    ctx.lineTo(ax + arrowW, y);
    ctx.lineTo(ax + arrowW - size * 0.4, y + size * 0.4);
    ctx.stroke();
    ctx.restore();
  }

  function counter(S) {
    return `${S.i + 1}/${S.n}`;
  }

  window.Engine = { fit, paintFit, layoutBlock, fontStack, withAlpha, mix, contrast, luminance, initials, rr, drawBlocks, text, drawAvatar, drawProfile, drawSwipe, counter };
})();
