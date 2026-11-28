/* Templates "Radar Diplomático" (guia de marca: Proposta de Identidade Visual).
 *
 * Estilo escuro e dourado: fundos azul-marinho / dourado, radar no fundo, R gigante.
 *
 * Layouts (escolhidos com "@layout" no início do slide):
 *   capa      etiquetas, título, subtítulo, botão e emblema em baixo à direita
 *   logo      cartão com o emblema, título e texto centrados, botão
 *   lista     título centrado e linhas numeradas em pílula
 *   texto     etiqueta, título grande e pontos com barra lateral
 *   destaque  cartão com emblema, título e texto, botão por baixo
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
  };

  function makeThemeOf(style) {
    const st = STYLES[style];
    return function themeOf(S) {
      if (S.slide.theme) return S.slide.theme;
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
    {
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
    return palette(S, 'azul');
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
    if (S.cfg.numbers && S.n > 1) text(S, `${S.i + 1}/${S.n}`, S.W - p, y, { size: 29, weight: 400, color: P.footer, align: 'right', family: 'Inter' });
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

  function note(S, P, str, mt, x, align) {
    if (!str) return null;
    return { h: 30, mt: mt || 0, draw: (y) => text(S, str, x != null ? x : S.W / 2, y + 15, { size: 22, weight: 400, color: withAlpha(P.title, 0.85), align: align || 'center', family: 'Inter' }) };
  }

  function emblemEl(S, P, h, mt) {
    const img = emblemFor(S, P);
    if (!img) return null;
    return { h, mt: mt || 0, draw: (y) => drawImg(S.ctx, img, S.W / 2, y, h, 'center') };
  }

  /** Cartão: azul sólido sobre dourado; azul profundo com contorno dourado sobre azul. */
  function card(S, P, x, y, w, h, r) {
    const ctx = S.ctx;
    const c = P.card;
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = c.fill;
    ctx.fill();
    if (c.stroke) {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = c.stroke;
      ctx.stroke();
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
          rr(ctx, x, y, w, r.h, 50);
          ctx.fillStyle = P.rowFill;
          ctx.fill();
          text(S, r.num, x + 70, y + r.h / 2 + 2, { size: 54, weight: 700, color: P.rowNum, family: S.f.title });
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
      const btn = button(S, P, slide.button, W / 2, 'center', 110);
      const em = emblemEl(S, inner, 210);
      const maxText = H - 125 - 190 - fixedH([btn]) - 2 * pad - (em ? em.h + 40 : 0);
      const txt = textEl(S, [titleBlock(S, inner, 76), bodyBlock(S, inner, slide.text || itemsAsText(slide), { mt: 32 })], cx + 60, cw - 120, 'center', maxText, em ? 40 : 0);
      const cardH = 2 * pad + fixedH([em, txt]) - (em ? 0 : txt ? txt.mt : 0);
      const cardEl = {
        h: cardH,
        draw(y) {
          card(S, P, cx, y, cw, cardH, 42);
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


  /* ---------- variações de organização ----------
   * Cada layout tem várias organizações possíveis, todas com a mesma paleta e elementos.
   * A primeira de cada lista é a original. */
  const capaEmblemBox = (S, img) => {
    const eh = Math.min(390, S.H * 0.29);
    const ew = (img.width / img.height) * eh;
    return { x: S.W - 42 - ew, y: S.H - 215 - eh, w: ew, h: eh };
  };

  const finalEmblemBox = (S, img) => {
    const eh = Math.min(290, S.H * 0.215);
    const ew = (img.width / img.height) * eh;
    return { x: S.W - 60 - ew, y: S.H - 200 - eh, w: ew, h: eh };
  };

  const VARIANTS = {
    capa: {
      classica: {
        draw: LAYOUTS.capa,
        radar(S, P, img) {
          const b = capaEmblemBox(S, img);
          return [b.x + b.w / 2, b.y + b.h * 0.45, S.W * 0.78, -Math.PI * 0.32];
        },
      },
      centrada: {
        // emblema em cima ao centro, tudo centrado por baixo
        draw(S, P) {
          const { W, H, slide } = S;
          const img = emblemFor(S, P);
          const eh = Math.min(300, H * 0.22);
          if (img) drawImg(S.ctx, img, W / 2, 105, eh, 'center');
          const top = img ? 105 + eh + 40 : 140;
          const tg = pills(S, P, slide.tags, W / 2, 'center');
          const btn = button(S, P, slide.button, W / 2, 'center', 48);
          const bodyEl = textEl(S, [bodyBlock(S, P, slide.text, { size: 31, mt: 0 })], 140, W - 280, 'center', 260, 34);
          const boxH = H - top - 190;
          const ttl = textEl(S, [titleBlock(S, P, 84)], 90, W - 180, 'center', boxH - fixedH([tg, btn, bodyEl]) - 30, tg ? 34 : 0);
          stack([tg, ttl, bodyEl, btn], { y: top, h: boxH }, 'center');
        },
        radar(S, P, img) {
          const eh = Math.min(300, S.H * 0.22);
          return [S.W / 2, 105 + eh * 0.45, S.W * 0.72, -Math.PI * 0.3];
        },
      },
      rodape: {
        // emblema pequeno em cima à direita, título grande assente em baixo
        draw(S, P) {
          const { W, H, slide } = S;
          const p = 86;
          const img = emblemFor(S, P);
          const eh = Math.min(250, H * 0.185);
          if (img) drawImg(S.ctx, img, W - 70, 110, eh, 'right');
          const top = 110 + (img ? eh : 0) + 40;
          const tg = pills(S, P, slide.tags, p, 'left');
          const btn = button(S, P, slide.button, p, 'left', 44);
          const bodyEl = textEl(S, [bodyBlock(S, P, slide.text, { size: 31, mt: 0 })], p, W - 2 * p - 120, 'left', 240, 36);
          const boxH = H - top - 190;
          const ttl = textEl(S, [titleBlock(S, P, 96, { lh: 1.08 })], p, W - 2 * p, 'left', boxH - fixedH([tg, btn, bodyEl]) - 30, tg ? 40 : 0);
          stack([tg, ttl, bodyEl, btn], { y: top, h: boxH }, 'bottom');
        },
        radar(S, P, img) {
          const eh = Math.min(250, S.H * 0.185);
          const ew = (img.width / img.height) * eh;
          return [S.W - 70 - ew / 2, 110 + eh * 0.45, S.W * 0.62, -Math.PI * 0.62];
        },
      },
    },

    logo: {
      'cartao-topo': { draw: LAYOUTS.logo },
      'cartao-base': {
        // texto em cima, cartão com o emblema em baixo
        draw(S, P) {
          const { W, H, slide } = S;
          const cx = 162;
          const cw = W - 2 * cx;
          const ch = Math.min(330, H * 0.25);
          const cy = H - 190 - ch;
          card(S, P, cx, cy, cw, ch, 34);
          const em = emblemFor(S, palette(S, P.card.inner));
          if (em) drawImg(S.ctx, em, W / 2, cy + ch * 0.14, ch * 0.72, 'center');
          const btn = button(S, P, slide.button, W / 2, 'center', 50);
          const boxY = 120;
          const boxH = cy - 50 - boxY;
          const txt = textEl(S, [titleBlock(S, P, 80), bodyBlock(S, P, slide.text || itemsAsText(slide), { mt: 28 })], 110, W - 220, 'center', boxH - fixedH([btn]));
          stack([txt, btn], { y: boxY, h: boxH }, 'center');
        },
      },
    },

    lista: {
      pilulas: { draw: LAYOUTS.lista },
      grelha: {
        // itens em grelha de 2 colunas (cartões)
        draw(S, P) {
          const { W, H, slide } = S;
          const items = slide.items || [];
          if (items.length < 2 || items.length > 6) return LAYOUTS.lista(S, P);
          const x = 90;
          const gap = 24;
          const cw = (W - 2 * x - gap) / 2;
          const ctx = S.ctx;
          const cells = items.map((it, k) => {
            const m = it.match(/^(\d{1,3})[.)]?\s+(.*)$/);
            const num = m ? m[1].padStart(2, '0') : String(k + 1).padStart(2, '0');
            const l = E.layoutBlock(ctx, { text: m ? m[2] : it, family: S.f.body, weight: 400, size: 29, lh: 1.4, color: P.rowText, hlColor: P.rowText, hlWeight: 700 }, cw - 76, 1);
            return { num, l };
          });
          const rowsH = [];
          for (let r = 0; r < cells.length; r += 2) {
            const h = Math.max(...cells.slice(r, r + 2).map((c) => c.l.height)) + 36 + 64 + 18 + 36;
            rowsH.push(h);
          }
          const grid = {
            h: rowsH.reduce((a, b) => a + b, 0) + gap * (rowsH.length - 1),
            mt: 70,
            draw(y) {
              cells.forEach((c, k) => {
                const r = Math.floor(k / 2);
                const cy = y + rowsH.slice(0, r).reduce((a, b) => a + b + gap, 0);
                // último item sozinho numa linha fica centrado
                const alone = k === cells.length - 1 && cells.length % 2 === 1;
                const cx = alone ? (W - cw) / 2 : x + (k % 2) * (cw + gap);
                rr(ctx, cx, cy, cw, rowsH[r], 30);
                ctx.fillStyle = P.rowFill;
                ctx.fill();
                text(S, c.num, cx + 38, cy + 36 + 32, { size: 64, weight: 700, italic: true, color: P.rowNum, family: S.f.title });
                E.paintFit(S, { ls: [c.l], total: c.l.height, s: 1 }, { x: cx + 38, w: cw - 76 }, cy + 36 + 64 + 18, 'left');
              });
            },
          };
          const btn = button(S, P, slide.button, W / 2, 'center', 70);
          const boxY = 110;
          const boxH = H - boxY - 170;
          const txt = textEl(S, [titleBlock(S, P, 80, { lh: 1.12 }), bodyBlock(S, P, slide.text, { mt: 26 })], 100, W - 200, 'center', boxH - fixedH([grid, btn]));
          stack([txt, grid, btn], { y: boxY, h: boxH }, 'center');
        },
      },
      cronologia: {
        // linha vertical com marcos numerados
        draw(S, P) {
          const { W, H, slide } = S;
          const items = slide.items || [];
          if (!items.length) return LAYOUTS.lista(S, P);
          const p = 100;
          const ctx = S.ctx;
          const tx = p + 100;
          const tw = W - tx - p;
          const ls = items.map((it) => E.layoutBlock(ctx, { text: it.replace(/^(\d{1,3})[.)]?\s+/, ''), family: S.f.body, weight: 400, size: 31, lh: 1.45, color: P.body, hlColor: P.strong, hlWeight: 700 }, tw, 1));
          const gap = 44;
          const line = {
            h: ls.reduce((a, l) => a + Math.max(56, l.height), 0) + gap * (ls.length - 1),
            mt: 70,
            draw(y) {
              const x0 = p + 28;
              const first = y + 28;
              let yy = y;
              const centers = ls.map((l) => {
                const c = yy + 28;
                yy += Math.max(56, l.height) + gap;
                return c;
              });
              ctx.fillStyle = withAlpha(P.bar, 0.6);
              ctx.fillRect(x0 - 1.5, first, 3, centers[centers.length - 1] - first);
              ls.forEach((l, k) => {
                ctx.beginPath();
                ctx.arc(x0, centers[k], 28, 0, Math.PI * 2);
                ctx.fillStyle = P.rowFill;
                ctx.fill();
                text(S, String(k + 1).padStart(2, '0'), x0, centers[k] + 1, { size: 22, weight: 700, color: P.rowNum, align: 'center', family: 'Inter' });
                E.paintFit(S, { ls: [l], total: l.height, s: 1 }, { x: tx, w: tw }, centers[k] - Math.min(l.height, 56) / 2, 'left');
              });
            },
          };
          const btn = button(S, P, slide.button, p, 'left', 70);
          const boxY = 120;
          const boxH = H - boxY - 180;
          const txt = textEl(S, [titleBlock(S, P, 84, { lh: 1.1 }), bodyBlock(S, P, slide.text, { mt: 26 })], p, W - 2 * p, 'left', boxH - fixedH([line, btn]));
          stack([txt, line, btn], { y: boxY, h: boxH }, 'center');
        },
      },
    },

    texto: {
      barras: { draw: LAYOUTS.texto },
      numeros: {
        // pontos com números grandes em itálico
        draw(S, P) {
          const { W, H, slide } = S;
          const items = slide.items || [];
          if (!items.length) return LAYOUTS.texto(S, P);
          const p = 108;
          const ctx = S.ctx;
          const t = pills(S, P, slide.tags, p, 'left');
          if (t) t.draw(122);
          const tx = p + 110;
          const tw = W - tx - p;
          const ls = items.map((it) => E.layoutBlock(ctx, { text: it, family: S.f.body, weight: 400, size: 30, lh: 1.45, color: P.body, hlColor: P.strong, hlWeight: 700 }, tw, 1));
          const gap = 38;
          const nums = {
            h: ls.reduce((a, l) => a + Math.max(64, l.height), 0) + gap * (ls.length - 1),
            mt: 60,
            draw(y) {
              ls.forEach((l, k) => {
                text(S, String(k + 1).padStart(2, '0'), p, y + 30, { size: 66, weight: 700, italic: true, color: P.bar, family: S.f.title });
                E.paintFit(S, { ls: [l], total: l.height, s: 1 }, { x: tx, w: tw }, y + 4, 'left');
                y += Math.max(64, l.height) + gap;
              });
            },
          };
          const btn = button(S, P, slide.button, p, 'left', 60);
          const boxY = 220;
          const boxH = H - boxY - 190;
          const txt = textEl(S, [titleBlock(S, P, 88, { lh: 1.1 }), bodyBlock(S, P, slide.text, { mt: 40 })], p, W - 2 * p, 'left', boxH - fixedH([nums, btn]));
          stack([txt, nums, btn], { y: boxY, h: boxH }, 'center');
        },
      },
      caixa: {
        // título por cima e o conteúdo dentro de um cartão
        draw(S, P) {
          const { W, H, slide } = S;
          const p = 100;
          const t = pills(S, P, slide.tags, p, 'left');
          if (t) t.draw(122);
          const inner = palette(S, P.card.inner);
          const pad = 54;
          const bx = p;
          const bw = W - 2 * p;
          const bars = barItems(S, inner, slide.items, bx + pad, bw - 2 * pad, 0, 520);
          const bodyIn = textEl(S, [bodyBlock(S, inner, slide.text, { mt: 0 })], bx + pad, bw - 2 * pad, 'left', 400, 0);
          const content = [bodyIn, bars && { ...bars, mt: bodyIn ? 34 : 0 }].filter(Boolean);
          if (!content.length) return LAYOUTS.texto(S, P);
          const boxEl = {
            h: fixedH(content) + 2 * pad,
            mt: 50,
            draw(y) {
              card(S, P, bx, y, bw, this.h, 36);
              stack(content, { y: y + pad, h: this.h - 2 * pad }, 'top');
            },
          };
          const btn = button(S, P, slide.button, W / 2, 'center', 56);
          const boxY = 220;
          const boxH = H - boxY - 190;
          const txt = textEl(S, [titleBlock(S, P, 88, { lh: 1.1 })], p, W - 2 * p, 'left', boxH - fixedH([boxEl, btn]));
          stack([txt, boxEl, btn], { y: boxY, h: boxH }, 'center');
        },
      },
    },

    destaque: {
      cartao: { draw: LAYOUTS.destaque },
      citacao: {
        // aspas gigantes, título como citação e texto como assinatura
        draw(S, P) {
          const { W, H, slide } = S;
          const p = 100;
          const quote = {
            h: 150,
            draw(y) {
              text(S, '“', p - 10, y + 120, { size: 300, weight: 700, color: P.bar, family: S.f.title, baseline: 'alphabetic' });
            },
          };
          const btn = button(S, P, slide.button, p, 'left', 64);
          const boxY = 140;
          const boxH = H - boxY - 200;
          const ttl = textEl(S, [titleBlock(S, P, 78, { lh: 1.16 })], p, W - 2 * p, 'left', boxH - fixedH([quote, btn]) - 200, 10);
          const sig = slide.text || itemsAsText(slide);
          const sigEl = sig
            ? (() => {
                const e = textEl(S, [bodyBlock(S, P, sig, { mt: 0, size: 30 })], p + 60, W - 2 * p - 60, 'left', 220, 44);
                if (!e) return null;
                return { ...e, draw: (y) => { S.ctx.fillStyle = P.bar; S.ctx.fillRect(p, y + 22, 40, 3); e.draw(y); } };
              })()
            : null;
          stack([quote, ttl, sigEl, btn], { y: boxY, h: boxH }, 'center');
        },
      },
    },

    final: {
      centrado: { draw: LAYOUTS.final },
      lateral: {
        // tudo alinhado à esquerda, emblema em baixo à direita (espelha a capa)
        draw(S, P) {
          const { W, H, slide } = S;
          const p = 86;
          const img = emblemFor(S, P);
          if (img) {
            const b = finalEmblemBox(S, img);
            drawImg(S.ctx, img, b.x + b.w, b.y, b.h, 'right');
          }
          const label = slide.tags && slide.tags.length ? slide.tags.join(' · ') : '';
          const lab = label ? { h: 34, draw: (y) => text(S, label, p, y + 17, { size: 25, weight: 600, color: P.title, spacing: 6, upper: true, family: 'Inter' }) } : null;
          const btn = button(S, P, slide.button, p, 'left', 56);
          const nt = note(S, P, slide.note, 24, p, 'left');
          const bodyEl = textEl(S, [bodyBlock(S, P, slide.text || itemsAsText(slide), { mt: 0 })], p, 560, 'left', 260, 34);
          const boxY = 150;
          const boxH = H - boxY - (img ? finalEmblemBox(S, img).h + 230 : 200);
          const ttl = textEl(S, [titleBlock(S, P, 84)], p, W - 2 * p - 40, 'left', boxH - fixedH([lab, bodyEl, btn, nt]), lab ? 34 : 0);
          stack([lab, ttl, bodyEl, btn, nt], { y: boxY, h: boxH }, 'center');
        },
        radar(S, P, img) {
          const b = finalEmblemBox(S, img);
          return [b.x + b.w / 2, b.y + b.h * 0.45, S.W * 0.7, -Math.PI * 0.32];
        },
      },
    },
  };

  /** Escolhe a organização: a pedida no texto (@lista grelha / @lista 2), senão uma
   *  variação por carrossel (igual para todos os slides do mesmo layout), senão a original. */
  function variantOf(S, layout) {
    const opts = VARIANTS[layout] || VARIANTS.texto;
    const names = Object.keys(opts);
    const want = (S.slide.variant || '').toLowerCase();
    if (want) {
      if (opts[want]) return want;
      const n = parseInt(want, 10);
      if (n >= 1 && n <= names.length) return names[n - 1];
    }
    const seed = S.cfg.varySeed | 0;
    if (!seed) return names[0];
    let h = (seed * 2654435761) >>> 0;
    for (const ch of layout) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    // mistura final para espalhar bem os bits
    h ^= h >>> 16;
    h = Math.imul(h, 0x45d9f3b) >>> 0;
    h ^= h >>> 16;
    h = Math.imul(h, 0x45d9f3b) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
    return names[h % names.length];
  }

  function makeRadar(style, name, colors) {
    const themeOf = makeThemeOf(style);
    return {
      name,
      style,
      colors,
      fonts: { title: 'Playfair Display', body: 'Inter' },
      layouts: Object.keys(LAYOUTS),
      variants: Object.fromEntries(Object.entries(VARIANTS).map(([k, v]) => [k, Object.keys(v)])),
      themeOf,
      layoutOf,
      variantOf: (S) => variantOf(S, layoutOf(S)),
      draw(S) {
        const P = palette(S, themeOf(S));
        background(S, P);
        const layout = VARIANTS[layoutOf(S)] ? layoutOf(S) : 'texto';
        const v = VARIANTS[layout][variantOf(S, layout)];
        const em = emblemFor(S, P);
        // o radar nasce do emblema quando o slide o mostra em destaque
        if (v.radar && em) radarDecor(S, P, ...v.radar(S, P, em));
        else radarDecor(S, P, S.W * 0.86, S.H * 0.15, S.W * 0.46);
        swoosh(S, P);
        brand(S, P);
        v.draw(S, P);
        footer(S, P);
      },
    };
  }

  const radar = makeRadar('A', 'Radar Diplomático', { bg: BRAND.navy, fg: BRAND.marfim, accent: BRAND.gold });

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

  window.TEMPLATES = { radar, radarClassico, ...window.TEMPLATES };
})();
