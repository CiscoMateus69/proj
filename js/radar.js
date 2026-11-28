/* Templates "Radar Diplomático" (guia de marca: Proposta de Identidade Visual).
 *
 * Estilo A — escuro e dourado: cara da marca, análises e destaques (fundos azul-marinho / dourado).
 * Estilo B — claro, areia e azul-aço: explicações e conceitos (fundos areia / azul-aço).
 *
 * Layouts (escolhidos com "@layout" no início do slide):
 *   capa      etiquetas, título, subtítulo, botão e emblema em baixo à direita
 *   logo      cartão com o emblema, título e texto centrados, botão
 *   lista     título centrado e linhas numeradas (pílulas no A, caixas de apoio no B)
 *   texto     etiqueta, título grande e pontos com barra lateral
 *   destaque  cartão (A) ou balão de destaque (B) com emblema, título e texto
 *   final     etiqueta espaçada, pergunta, texto, botão e fonte
 *
 * Os fundos alternam no padrão 1-2-2-1-1-2. "Inverter cores" troca tudo (cada carrossel novo inverte).
 */
(function () {
  const E = window.Engine;
  const { withAlpha, mix, rr, text, fontStack } = E;
  const { drawImg } = window.TemplateHelpers;

  // Paleta oficial
  const BRAND = { navy: '#07173A', gold: '#E0A82E', marfim: '#F7F3E8', ardosia: '#5B6575', areia: '#EADFC8', aco: '#1F4573' };

  const STYLES = {
    A: { pattern: ['azul', 'dourado', 'dourado', 'azul', 'azul', 'dourado'], dark: 'azul', light: 'dourado' },
    B: { pattern: ['areia', 'aco', 'aco', 'areia', 'areia', 'aco'], dark: 'aco', light: 'areia' },
  };
  // permite escrever "@lista azul"/"@lista dourado" também no Estilo B (e vice-versa)
  const EQUIV = { A: { areia: 'dourado', aco: 'azul' }, B: { azul: 'aco', dourado: 'areia' } };

  function makeThemeOf(style) {
    const st = STYLES[style];
    return function themeOf(S) {
      if (S.slide.theme) return EQUIV[style][S.slide.theme] || S.slide.theme;
      const t = st.pattern[S.i % st.pattern.length];
      return S.cfg.invert ? (t === st.dark ? st.light : st.dark) : t;
    };
  }

  function layoutOf(S) {
    const s = S.slide;
    if (s.layout) return s.layout;
    if (S.i === 0) return 'capa';
    if (S.n > 2 && S.i === S.n - 1) return 'final';
    if (s.items && s.items.length && !s.text) return 'lista';
    return 'texto';
  }

  /** Cores de cada fundo. As cores editáveis (S.c) mapeiam para as do estilo. */
  function palette(S, theme) {
    if (theme === 'azul' || theme === 'dourado') {
      const navy = S.c.bg, cream = S.c.fg, gold = S.c.accent;
      if (theme === 'azul') {
        return {
          theme, navy, cream, gold, light: false,
          bg: { type: 'solid', color: navy }, stripes: true, rAlpha: 0.07,
          ink: gold, inkK: 1, peak: 0.26, swoosh: gold, swooshK: 1, glow: true,
          title: cream, hl: gold, body: withAlpha(cream, 0.9), strong: cream,
          brand: gold, line: withAlpha(cream, 0.9), footer: cream,
          pillFill: gold, pillText: navy, bar: gold,
          rowFill: gold, rowNum: navy, rowText: navy,
          card: { fill: withAlpha('#000000', 0.38), stroke: gold, inner: 'azul' },
        };
      }
      return {
        theme, navy, cream, gold, light: true,
        bg: { type: 'gold' }, stripes: false, rAlpha: 0.3,
        ink: navy, inkK: 0.8, peak: 0.16, swoosh: navy, swooshK: 0.45, glow: false,
        title: navy, hl: navy, body: withAlpha(navy, 0.92), strong: navy,
        brand: navy, line: navy, footer: navy,
        pillFill: navy, pillText: cream, bar: navy,
        rowFill: navy, rowNum: cream, rowText: cream,
        card: { fill: navy, inner: 'azul' },
      };
    }
    // Estilo B
    const areia = S.c.bg, navy = S.c.fg, aco = S.c.accent;
    const marfim = BRAND.marfim, gold = BRAND.gold, ardosia = BRAND.ardosia;
    if (theme === 'aco') {
      return {
        theme, navy, cream: marfim, gold, aco, areia, light: false,
        bg: { type: 'solid', color: aco }, stripes: true, rAlpha: 0.07,
        ink: areia, inkK: 0.9, peak: 0.2, swoosh: areia, swooshK: 0.7, glow: false,
        title: marfim, hl: gold, body: withAlpha(marfim, 0.9), strong: marfim,
        brand: areia, line: withAlpha(marfim, 0.9), footer: marfim,
        pillFill: gold, pillText: navy, bar: gold,
        rowFill: marfim, rowNum: aco, rowText: navy, rowItalic: true,
        card: { fill: marfim, inner: 'cartaoB' },
      };
    }
    const base = {
      theme, navy, cream: marfim, gold, aco, areia, light: true,
      bg: { type: 'areia', color: areia }, stripes: false, rAlpha: 0.45,
      ink: aco, inkK: 0.8, peak: 0.13, swoosh: aco, swooshK: 0.5, glow: false,
      title: navy, hl: aco, body: mix(navy, ardosia, 0.55), strong: navy,
      brand: aco, line: navy, footer: navy,
      pillFill: aco, pillText: marfim, bar: aco,
      rowFill: marfim, rowBorder: withAlpha(aco, 0.28), rowNum: aco, rowText: navy, rowItalic: true,
      card: { fill: marfim, stroke: withAlpha(aco, 0.3), inner: 'cartaoB' },
    };
    if (theme === 'cartaoB') return { ...base, theme };
    return base;
  }

  /* ---------- fundo ---------- */
  function background(S, P) {
    const { ctx, W, H } = S;
    if (P.bg.type === 'gold') {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, mix(P.gold, '#FFFFFF', 0.5));
      g.addColorStop(0.55, mix(P.gold, '#B49B6B', 0.5));
      g.addColorStop(1, mix(P.gold, '#FFFFFF', 0.32));
      ctx.fillStyle = g;
    } else if (P.bg.type === 'areia') {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, mix(P.bg.color, BRAND.marfim, 0.55));
      g.addColorStop(0.6, P.bg.color);
      g.addColorStop(1, mix(P.bg.color, BRAND.marfim, 0.3));
      ctx.fillStyle = g;
    } else ctx.fillStyle = P.bg.color;
    ctx.fillRect(0, 0, W, H);
    if (P.stripes) {
      ctx.save();
      ctx.strokeStyle = withAlpha('#FFFFFF', 0.035);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = -H; x < W; x += 28) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x + H, H);
      }
      ctx.stroke();
      ctx.restore();
    }
    // "R" gigante (marca d'água)
    ctx.save();
    ctx.font = `700 ${Math.round(Math.min(H, W * 1.25) * 0.93)}px ${fontStack(S.f.title)}`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = withAlpha('#FFFFFF', P.rAlpha);
    ctx.fillText('R', W * 0.36, Math.min(H, W * 1.25) * 0.69);
    ctx.restore();
  }

  /** Radar no fundo: anéis, mira e feixe que roda ao longo do carrossel. */
  function radarDecor(S, P, cx, cy, R, fixedAngle) {
    const { ctx, i, n } = S;
    const ink = P.ink;
    const k0 = P.inkK;
    ctx.save();
    ctx.lineWidth = 2;
    for (let k = 1; k <= 4; k++) {
      ctx.beginPath();
      ctx.arc(cx, cy, (R * k) / 4, 0, Math.PI * 2);
      ctx.strokeStyle = withAlpha(ink, (0.05 + 0.03 * k) * k0);
      ctx.stroke();
    }
    ctx.strokeStyle = withAlpha(ink, 0.1 * k0);
    ctx.beginPath();
    ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
    ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
    ctx.stroke();
    // o feixe avança um pouco em cada slide
    const a0 = fixedAngle != null ? fixedAngle : -Math.PI * 0.85 + (n > 1 ? (i / (n - 1)) * Math.PI * 1.1 : 0.4);
    const sweep = 0.7;
    const peak = P.peak;
    if (ctx.createConicGradient) {
      const cg = ctx.createConicGradient(a0 - sweep, cx, cy);
      cg.addColorStop(0, withAlpha(ink, 0));
      cg.addColorStop(sweep / (Math.PI * 2), withAlpha(ink, peak));
      cg.addColorStop(sweep / (Math.PI * 2) + 0.001, withAlpha(ink, 0));
      cg.addColorStop(1, withAlpha(ink, 0));
      ctx.fillStyle = cg;
    } else ctx.fillStyle = withAlpha(ink, peak / 2);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, a0 - sweep, a0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Linhas em curva na base, como no banner da marca. */
  function swoosh(S, P) {
    const { ctx, W, H } = S;
    const c = P.swoosh;
    const light = P.glow ? mix(c, '#FFFFFF', 0.35) : c;
    const k = P.swooshK;
    ctx.save();
    if (P.glow) {
      ctx.shadowColor = c;
      ctx.shadowBlur = 18;
    }
    for (const [y0, y1, cy, alpha, lw] of [[H * 0.93, H * 1.02, H * 0.86, 0.9, 3], [H * 0.97, H * 1.06, H * 0.91, 0.45, 2]]) {
      const lg = ctx.createLinearGradient(0, 0, W, 0);
      lg.addColorStop(0, withAlpha(c, 0));
      lg.addColorStop(0.15, withAlpha(light, alpha * k));
      lg.addColorStop(0.6, withAlpha(c, alpha * 0.4 * k));
      lg.addColorStop(1, withAlpha(c, 0));
      ctx.strokeStyle = lg;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-20, y0);
      ctx.quadraticCurveTo(W * 0.45, cy, W + 20, y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  const emblemFor = (S, P) => (P.light ? S.emblemLight || S.emblem : S.emblem);

  function brand(S, P) {
    const name = (S.cfg.name || '').toUpperCase().replace(/\s+/g, '   ');
    text(S, name, S.W / 2 + 5, 46, { size: 19, weight: 600, color: P.brand, align: 'center', spacing: 10, family: 'Inter' });
  }

  function igIcon(ctx, x, y, s, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = s * 0.09;
    rr(ctx, x, y - s / 2, s, s, s * 0.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + s / 2, y, s * 0.23, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + s * 0.77, y - s * 0.27, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function footer(S, P) {
    const p = 86;
    const y = S.H - 104;
    if (S.cfg.showProfile && S.cfg.handle) {
      igIcon(S.ctx, p, y, 30, P.footer);
      text(S, S.cfg.handle, p + 46, y, { size: 29, weight: 400, color: P.footer, family: 'Inter' });
    }
    if (S.cfg.numbers) text(S, `${S.i + 1}/${S.n}`, S.W - p, y, { size: 29, weight: 400, color: P.footer, align: 'right', family: 'Inter' });
  }

  /* ---------- elementos ---------- */
  // Cada elemento: { h, mt, draw(y) }
  function stack(els, box, valign) {
    els = els.filter(Boolean);
    const total = els.reduce((a, e, i) => a + (i ? e.mt || 0 : 0) + e.h, 0);
    let y = box.y;
    if (valign === 'center') y = box.y + Math.max(0, (box.h - total) / 2);
    else if (valign === 'bottom') y = box.y + box.h - total;
    els.forEach((e, i) => {
      if (i) y += e.mt || 0;
      e.draw(y);
      y += e.h;
    });
    return y;
  }

  const fixedH = (els) => els.filter(Boolean).reduce((a, e) => a + (e.mt || 0) + e.h, 0);

  function textEl(S, blocks, x, w, align, maxH, mt) {
    const f = E.fit(S.ctx, blocks, w, maxH);
    if (!f.ls.length) return null;
    return { h: f.total, mt: mt || 0, draw: (y) => E.paintFit(S, f, { x, w }, y, align) };
  }

  function titleBlock(S, P, size, extra = {}) {
    return { text: S.slide.title, family: S.f.title, weight: 700, size, lh: 1.14, color: P.title, hlColor: P.hl, hlFamily: S.f.title, hlItalic: true, hlWeight: 700, ...extra };
  }

  function bodyBlock(S, P, txt, extra = {}) {
    return { text: txt, family: S.f.body, weight: 400, size: 30, lh: 1.5, color: P.body, hlColor: P.strong, hlWeight: 700, mt: 34, ...extra };
  }

  function pills(S, P, tags, x, align) {
    if (!tags || !tags.length) return null;
    const ctx = S.ctx;
    const size = 24;
    const h = 52;
    const font = `600 ${size}px ${fontStack('Inter')}`;
    ctx.font = font;
    const ws = tags.map((t) => ctx.measureText(t).width + 52);
    const total = ws.reduce((a, b) => a + b, 0) + 14 * (tags.length - 1);
    return {
      h,
      draw(y) {
        let px = align === 'center' ? x - total / 2 : x;
        tags.forEach((t, j) => {
          const filled = j === tags.length - 1;
          rr(ctx, px, y, ws[j], h, h / 2);
          if (filled) {
            ctx.fillStyle = P.pillFill;
            ctx.fill();
          } else {
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = P.line;
            ctx.stroke();
          }
          text(S, t, px + ws[j] / 2, y + h / 2 + 1, { size, weight: 600, color: filled ? P.pillText : P.title, align: 'center', family: 'Inter' });
          px += ws[j] + 14;
        });
      },
    };
  }

  function arrowIcon(ctx, x, y, s, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.5);
    ctx.lineTo(x, y + s * 0.15);
    ctx.lineTo(x + s, y + s * 0.15);
    ctx.moveTo(x + s * 0.7, y - s * 0.15);
    ctx.lineTo(x + s, y + s * 0.15);
    ctx.lineTo(x + s * 0.7, y + s * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  function button(S, P, btn, x, align, mt) {
    if (!btn || !(btn.bold || btn.rest)) return null;
    const ctx = S.ctx;
    const size = 28;
    ctx.font = `700 ${size}px ${fontStack('Inter')}`;
    const w1 = btn.bold ? ctx.measureText(btn.bold).width : 0;
    ctx.font = `400 ${size}px ${fontStack('Inter')}`;
    const w2 = btn.rest ? ctx.measureText(btn.rest).width : 0;
    const tw = Math.max(w1, w2);
    const two = btn.bold && btn.rest;
    const h = two ? 116 : 84;
    const w = Math.min(S.W - 172, 40 + 30 + 30 + tw + 46);
    return {
      h,
      mt: mt || 0,
      draw(y) {
        const px = align === 'center' ? x - w / 2 : x;
        rr(ctx, px, y, w, h, h / 2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = P.line;
        ctx.stroke();
        arrowIcon(ctx, px + 42, y + h / 2, 26, P.title);
        // no layout alinhado à esquerda o texto do botão também fica à esquerda
        const ta = align === 'center' ? 'center' : 'left';
        const cx = ta === 'center' ? px + 100 + tw / 2 : px + 100;
        if (two) {
          text(S, btn.bold, cx, y + h / 2 - 19, { size, weight: 700, color: P.title, align: ta, family: 'Inter' });
          text(S, btn.rest, cx, y + h / 2 + 19, { size, weight: 400, color: P.title, align: ta, family: 'Inter' });
        } else {
          text(S, btn.bold || btn.rest, cx, y + h / 2 + 1, { size, weight: btn.bold ? 700 : 400, color: P.title, align: ta, family: 'Inter' });
        }
      },
    };
  }

  function note(S, P, str, mt) {
    if (!str) return null;
    return { h: 30, mt: mt || 0, draw: (y) => text(S, str, S.W / 2, y + 15, { size: 22, weight: 400, color: withAlpha(P.title, 0.85), align: 'center', family: 'Inter' }) };
  }

  function emblemEl(S, P, h, mt) {
    const img = emblemFor(S, P);
    if (!img) return null;
    return { h, mt: mt || 0, draw: (y) => drawImg(S.ctx, img, S.W / 2, y, h, 'center') };
  }

  /** Cartão / caixa de apoio. Com tail=true desenha um balão de destaque (Estilo B). */
  function card(S, P, x, y, w, h, r, tail) {
    const ctx = S.ctx;
    const c = P.card;
    ctx.beginPath();
    rr(ctx, x, y, w, h, r);
    if (tail) {
      // bico do balão, em baixo à esquerda
      const tx = x + 110;
      ctx.moveTo(tx, y + h - 1);
      ctx.lineTo(tx - 10, y + h + 46);
      ctx.lineTo(tx + 56, y + h - 1);
      ctx.closePath();
    }
    ctx.fillStyle = c.fill;
    ctx.fill();
    if (c.stroke) {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = c.stroke;
      ctx.stroke();
      if (tail) {
        // esconde o contorno entre o balão e o bico
        ctx.fillStyle = c.fill;
        ctx.fillRect(x + 102, y + h - 6, 62, 8);
      }
    }
  }

  function rowItems(S, P, items, x, w, mt) {
    if (!items || !items.length) return null;
    const ctx = S.ctx;
    const textX = 190;
    const rows = items.map((it, k) => {
      const m = it.match(/^(\d{1,3})[.)]?\s+(.*)$/);
      const num = m ? m[1].padStart(2, '0') : String(k + 1).padStart(2, '0');
      const body = m ? m[2] : it;
      const l = E.layoutBlock(ctx, { text: body, family: S.f.body, weight: 400, size: 30, lh: 1.35, color: P.rowText, hlColor: P.rowText, hlWeight: 700 }, w - textX - 50, 1);
      return { num, l, h: Math.max(100, l.height + 40) };
    });
    const gap = 24;
    const total = rows.reduce((a, r) => a + r.h, 0) + gap * (rows.length - 1);
    return {
      h: total, mt: mt || 0,
      draw(y) {
        for (const r of rows) {
          rr(ctx, x, y, w, r.h, P.rowBorder || P.rowItalic ? 28 : 50);
          ctx.fillStyle = P.rowFill;
          ctx.fill();
          if (P.rowBorder) {
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = P.rowBorder;
            ctx.stroke();
          }
          text(S, r.num, x + 70, y + r.h / 2 + 2, { size: 54, weight: 700, italic: !!P.rowItalic, color: P.rowNum, family: S.f.title });
          E.paintFit(S, { ls: [r.l], total: r.l.height, s: 1 }, { x: x + textX, w: w - textX - 50 }, y + (r.h - r.l.height) / 2, 'left');
          y += r.h + gap;
        }
      },
    };
  }

  function barItems(S, P, items, x, w, mt, maxH) {
    if (!items || !items.length) return null;
    const ctx = S.ctx;
    let s = 1;
    let ls;
    const gap = 34;
    for (; s > 0.4; s *= 0.93) {
      ls = items.map((it) => E.layoutBlock(ctx, { text: it, family: S.f.body, weight: 400, size: 30, lh: 1.5, color: P.body, hlColor: P.strong, hlWeight: 700 }, w - 44, s));
      const tot = ls.reduce((a, l) => a + l.height, 0) + gap * s * (ls.length - 1);
      if (!maxH || tot <= maxH) break;
    }
    const total = ls.reduce((a, l) => a + l.height, 0) + gap * s * (ls.length - 1);
    return {
      h: total, mt: mt || 0,
      draw(y) {
        for (const l of ls) {
          ctx.fillStyle = P.bar;
          ctx.fillRect(x, y + 4, 4, l.height - 8);
          E.paintFit(S, { ls: [l], total: l.height, s: 1 }, { x: x + 44, w: w - 44 }, y, 'left');
          y += l.height + gap * s;
        }
      },
    };
  }

  /* ---------- layouts ---------- */
  const LAYOUTS = {
    capa(S, P) {
      const { W, H, slide } = S;
      const p = 86;
      const t = pills(S, P, slide.tags, p, 'left');
      if (t) t.draw(122);
      // emblema em baixo à direita (versão azul-marinho do logótipo sobre fundo claro)
      const capaEmblem = emblemFor(S, P);
      if (capaEmblem) {
        const eh = Math.min(390, H * 0.29);
        drawImg(S.ctx, capaEmblem, W - 42, H - 215 - eh, eh, 'right');
      }
      const colW = 540;
      const btn = button(S, P, slide.button, p, 'left', 48);
      const boxY = 220;
      const boxH = H - boxY - (S.emblem ? 260 : 200);
      // o título pode ocupar mais largura (fica acima do emblema); o texto fica numa coluna mais estreita
      const bodyEl = textEl(S, [bodyBlock(S, P, slide.text, { size: 31, mt: 0 })], p, colW, 'left', (boxH - fixedH([btn])) * 0.4, 40);
      const ttl = textEl(S, [titleBlock(S, P, 84)], p, W - 2 * p - 60, 'left', boxH - fixedH([btn, bodyEl]));
      stack([ttl, bodyEl, btn], { y: boxY, h: boxH }, 'center');
    },

    logo(S, P) {
      const { W, H, slide } = S;
      const cx = 162;
      const cy = 125;
      const cw = W - 2 * cx;
      const ch = Math.min(385, H * 0.29);
      card(S, P, cx, cy, cw, ch, 34);
      const em = emblemFor(S, palette(S, P.card.inner));
      if (em) drawImg(S.ctx, em, W / 2, cy + ch * 0.14, ch * 0.72, 'center');
      const btn = button(S, P, slide.button, W / 2, 'center', 56);
      const boxY = cy + ch + 50;
      const boxH = H - boxY - 170;
      const txt = textEl(S, [titleBlock(S, P, 76), bodyBlock(S, P, slide.text || itemsAsText(slide), { mt: 28 })], 110, W - 220, 'center', boxH - fixedH([btn]));
      stack([txt, btn], { y: boxY, h: boxH }, 'center');
    },

    lista(S, P) {
      const { W, H, slide } = S;
      const x = 101;
      const w = W - 2 * x;
      const rows = rowItems(S, P, slide.items, x, w, 80);
      const btn = button(S, P, slide.button, W / 2, 'center', 80);
      const boxY = 110;
      const boxH = H - boxY - 170;
      const txt = textEl(S, [titleBlock(S, P, 80, { lh: 1.12 }), bodyBlock(S, P, slide.text, { mt: 26 })], 100, W - 200, 'center', boxH - fixedH([rows, btn]));
      stack([txt, rows, btn], { y: boxY, h: boxH }, 'center');
    },

    texto(S, P) {
      const { W, H, slide } = S;
      const p = 108;
      const t = pills(S, P, slide.tags, p, 'left');
      if (t) t.draw(122);
      const btn = button(S, P, slide.button, p, 'left', 60);
      const boxY = 220;
      const boxH = H - boxY - 190;
      const bars = barItems(S, P, slide.items, p, W - 2 * p - 40, 56, boxH * 0.55);
      const txt = textEl(S, [titleBlock(S, P, 90, { lh: 1.1 }), bodyBlock(S, P, slide.text, { mt: 44 })], p, W - 2 * p, 'left', boxH - fixedH([bars, btn]));
      stack([txt, bars, btn], { y: boxY, h: boxH }, 'center');
    },

    destaque(S, P) {
      const { W, H, slide } = S;
      const cx = 115;
      const cw = W - 2 * cx;
      const pad = 66;
      const inner = palette(S, P.card.inner); // cores de texto do interior do cartão
      const balloon = P.card.inner === 'cartaoB';
      const btn = button(S, P, slide.button, W / 2, 'center', 110);
      const em = emblemEl(S, inner, 210);
      const maxText = H - 125 - 190 - fixedH([btn]) - 2 * pad - (em ? em.h + 40 : 0);
      const txt = textEl(S, [titleBlock(S, inner, 76), bodyBlock(S, inner, slide.text || itemsAsText(slide), { mt: 32 })], cx + 60, cw - 120, 'center', maxText, em ? 40 : 0);
      const cardH = 2 * pad + fixedH([em, txt]) - (em ? 0 : txt ? txt.mt : 0);
      const cardEl = {
        h: cardH,
        draw(y) {
          card(S, P, cx, y, cw, cardH, 42, balloon);
          stack([em, txt], { y: y + pad, h: cardH - 2 * pad }, 'top');
        },
      };
      stack([cardEl, btn], { y: 125, h: H - 125 - 190 }, 'center');
    },

    final(S, P) {
      const { W, H, slide } = S;
      const label = slide.tags && slide.tags.length ? slide.tags.join(' · ') : '';
      const lab = label ? { h: 34, draw: (y) => text(S, label, W / 2 + 3, y + 17, { size: 25, weight: 600, color: P.title, align: 'center', spacing: 6, upper: true, family: 'Inter' }) } : null;
      const btn = button(S, P, slide.button, W / 2, 'center', 110);
      const nt = note(S, P, slide.note, 26);
      const boxY = 110;
      const boxH = H - boxY - 230;
      const txt = textEl(S, [titleBlock(S, P, 78), bodyBlock(S, P, slide.text || itemsAsText(slide), { mt: 30 })], 100, W - 200, 'center', boxH - fixedH([lab, btn, nt]) - 40, lab ? 40 : 0);
      stack([lab, txt, btn, nt], { y: boxY, h: boxH }, 'center');
    },
  };

  function itemsAsText(slide) {
    return (slide.items || []).map((i) => '• ' + i).join('\n');
  }

  function makeRadar(style, name, colors) {
    const themeOf = makeThemeOf(style);
    return {
      name,
      style,
      colors,
      fonts: { title: 'Playfair Display', body: 'Inter' },
      layouts: Object.keys(LAYOUTS),
      themeOf,
      layoutOf,
      draw(S) {
        const P = palette(S, themeOf(S));
        background(S, P);
        const layout = layoutOf(S);
        const capaEm = emblemFor(S, P);
        if (layout === 'capa' && capaEm) {
          // na capa o radar nasce do emblema
          const eh = Math.min(390, S.H * 0.29);
          const ew = (capaEm.width / capaEm.height) * eh;
          radarDecor(S, P, S.W - 42 - ew / 2, S.H - 215 - eh * 0.55, S.W * 0.78, -Math.PI * 0.32);
        } else {
          radarDecor(S, P, S.W * 0.86, S.H * 0.15, S.W * 0.46);
        }
        swoosh(S, P);
        brand(S, P);
        (LAYOUTS[layout] || LAYOUTS.texto)(S, P);
        footer(S, P);
      },
    };
  }

  const radar = makeRadar('A', 'Radar · Estilo A', { bg: BRAND.navy, fg: BRAND.marfim, accent: BRAND.gold });
  const radarB = makeRadar('B', 'Radar · Estilo B', { bg: BRAND.areia, fg: BRAND.navy, accent: BRAND.aco });

  /* ---------- design anterior, mantido como opção ---------- */
  function titleSize(kind, cover, cta, content) {
    return kind === 'cover' ? cover : kind === 'cta' ? cta : content;
  }
  const { ctaPill, drawImg: _di } = window.TemplateHelpers;
  const { drawBlocks, drawSwipe, contrast } = E;

  const radarClassico = {
    // em fundo claro usa o logótipo azul-marinho e dourado
    draw(S) {
      if (E.luminance(S.c.bg) > 0.45) S = { ...S, logo: S.logoLight, emblem: S.emblemLight };
      this.drawInner(S);
    },
    name: 'Radar Clássico',
    colors: { bg: BRAND.navy, fg: BRAND.marfim, accent: BRAND.gold },
    fonts: { title: 'Playfair Display', body: 'Inter' },
    drawInner(S) {
      const { ctx, W, H, c, f, slide, kind, i, n } = S;
      const p = 90;
      const gold = c.accent;
      const goldLight = E.mix(gold, '#FFFFFF', 0.35);
      const goldDark = E.mix(gold, '#000000', 0.3);

      // fundo: azul profundo com luz central
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, W, H);
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.38, 0, W * 0.5, H * 0.38, H * 0.85);
      bg.addColorStop(0, withAlpha(E.luminance(c.bg) > 0.45 ? E.mix(c.bg, c.accent, 0.12) : E.mix(c.bg, '#2B4C9B', 0.45), 1));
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
  };

  window.TEMPLATES = { radar, radarB, radarClassico, ...window.TEMPLATES };
})();
