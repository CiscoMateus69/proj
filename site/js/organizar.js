/* Organizador automático (sem IA, gratuito, corre no navegador).
 * Recebe um texto colado e devolve-o na sintaxe dos slides:
 * capa → slides de conteúdo (logo, lista, texto, destaque) → final, mais uma sugestão de legenda.
 */
(function () {
  const MAX_SLIDES = 10;

  const isItem = (l) => /^([-*•–]|\d{1,2}[.)º])\s+/.test(l);
  const stripItem = (l) => l.replace(/^([-*•–]|\d{1,2}[.)º])\s+/, '').trim();
  const stripMd = (l) => l.replace(/^#{1,6}\s+/, '').replace(/\*\*/g, '').replace(/^\s*>\s?/, '').trim();

  /** Linha curta, sem pontuação final, que parece um título de secção. */
  function isHeading(l) {
    if (/^#{1,6}\s+/.test(l)) return true;
    return l.length >= 3 && l.length <= 80 && !/[.,;:!]$/.test(l) && !isItem(l) && /^[\p{Lu}0-9«“"¿¡]/u.test(l) && l.split(/\s+/).length <= 12;
  }

  function sentences(p) {
    // separa frases sem partir abreviaturas comuns nem números (ex.: "art. 5.º", "1.º", "EUA.")
    const safe = p.replace(/\b(Sr|Sra|Dr|Dra|art|n|p|pp|ex|etc|vs|Prof|Eng)\.(?=\s)/gi, '$1․').replace(/(\d)\.(\d)/g, '$1․$2');
    const parts = safe.match(/[^.!?…]+(?:[.!?…]+["»”')]*|$)/g) || [safe];
    return parts.map((s) => s.replace(/․/g, '.').trim()).filter(Boolean);
  }

  /** Destaca o fim do título (fica em itálico dourado no template). */
  function highlight(t) {
    t = t.replace(/\*\*/g, '').trim().replace(/[.;:]+$/, '');
    const w = t.split(/\s+/);
    if (w.length < 4) return t;
    const k = Math.min(4, Math.max(2, Math.round(w.length / 3)));
    return `${w.slice(0, -k).join(' ')} **${w.slice(-k).join(' ')}**`;
  }

  /** Divide uma frase longa em título + resto. */
  function splitTitle(s) {
    if (s.length <= 85) return { title: s, rest: '' };
    const m = s.match(/^(.{25,85}?)(?::|\s[—–-]\s|,\s)(.+)$/);
    if (m) return { title: m[1].trim(), rest: m[2].trim().replace(/^\p{Ll}/u, (c) => c.toUpperCase()) };
    return { title: '', rest: s };
  }

  function plainSentence(t) {
    const x = t.replace(/\*\*/g, '').replace(/…$/, '').trim();
    return /[.!?…:]$/.test(x) ? x : x + '.';
  }

  function shortTitle(s) {
    const w = s.replace(/[.!?…]+$/, '').split(/\s+/);
    return w.length <= 9 ? w.join(' ') : w.slice(0, 8).join(' ') + '…';
  }

  function topicTag(text) {
    const t = text.toLowerCase();
    if (/\b(onu|nações unidas|união europeia|nato|otan|g7|g20|unesco|oms|mercosul|cplp|banco mundial|fmi)\b/.test(t)) return 'Organizações';
    if (/guerra|conflito|militar|fronteira|territ[óo]ri|sanç|armament|invas|ofensiva|cessar-fogo/.test(t)) return 'Geopolítica';
    if (/diplomac|embaixad|tratado|acordo|negocia|cimeira|cimeira|ministro dos negócios estrangeiros|relações bilaterais/.test(t)) return 'Diplomacia';
    return 'Relações Internacionais';
  }

  /** Lê o texto e agrupa em blocos { heading, sentences[], items[] }. */
  function parseBlocks(texto) {
    const paras = texto.replace(/\r/g, '').split(/\n\s*\n/).map((p) => p.split('\n').map((l) => l.trim()).filter(Boolean)).filter((p) => p.length);
    const blocks = [];
    let pendingHeading = '';
    let fonte = '';
    for (const lines of paras) {
      const rest = [];
      for (const l of lines) {
        if (/^fontes?\s*:/i.test(l)) fonte = l.replace(/^fontes?\s*:\s*/i, 'Fonte: ');
        else rest.push(l);
      }
      if (!rest.length) continue;
      let heading = '';
      if (rest.length === 1 && isHeading(rest[0]) && !/[?]$/.test(rest[0])) {
        // dois títulos seguidos: o primeiro fica como slide próprio (ex.: título principal na capa)
        if (pendingHeading) blocks.push({ heading: pendingHeading, sentences: [], items: [] });
        pendingHeading = stripMd(rest[0]);
        continue;
      }
      if (rest.length > 1 && isHeading(rest[0])) heading = stripMd(rest.shift());
      const items = rest.filter(isItem).map((l) => stripMd(stripItem(l)));
      const prose = rest.filter((l) => !isItem(l)).map(stripMd).join(' ');
      blocks.push({ heading: heading || pendingHeading, sentences: sentences(prose), items });
      pendingHeading = '';
    }
    if (pendingHeading) blocks.push({ heading: pendingHeading, sentences: [], items: [] });
    return { blocks, fonte };
  }

  /** Agrupa frases em pedaços até `limit` caracteres. */
  function chunk(ss, limit) {
    const out = [];
    let cur = [];
    let len = 0;
    for (const s of ss) {
      if (cur.length && len + s.length > limit) {
        out.push(cur);
        cur = [];
        len = 0;
      }
      cur.push(s);
      len += s.length + 1;
    }
    if (cur.length) out.push(cur);
    // uma última frase curta sozinha junta-se ao pedaço anterior
    if (out.length > 1 && out[out.length - 1].length === 1 && out[out.length - 1][0].length < 170) {
      out[out.length - 2].push(...out.pop());
    }
    return out;
  }

  function build(texto, opts) {
    const { blocks, fonte } = parseBlocks(texto);
    if (!blocks.length) return null;
    const tag = topicTag(texto);
    const one = opts.tipo === 'post';

    // ---- capa ----
    const first = blocks[0];
    let capaTitle = first.heading;
    let capaRest = first.sentences.slice();
    if (!capaTitle) {
      const s0 = capaRest[0] || '';
      // "O Conselho de Segurança é o órgão..." -> "O que é o Conselho de Segurança?" (a frase fica no texto)
      const def = s0.match(/^(O|A|Os|As)\s+(.{3,70}?)\s+(é|são)\s+(?:o|a|os|as|um|uma|uns|umas)\s/);
      if (def) capaTitle = `O que ${def[3]} ${def[1].toLowerCase()} **${def[2]}?**`;
    }
    if (!capaTitle) {
      const s0 = capaRest.shift() || first.items[0] || '';
      const st = splitTitle(s0);
      capaTitle = st.title || shortTitle(s0);
      if (st.rest && st.title) capaRest.unshift(st.rest);
      else if (!st.title) capaRest.unshift(s0);
    }
    // o resto do 1.º bloco: até ~200 caracteres ficam na capa, o resto passa a um slide
    const capaBody = [];
    let used = 0;
    while (capaRest.length && used + capaRest[0].length <= 200) {
      used += capaRest[0].length + 1;
      capaBody.push(capaRest.shift());
    }
    if (capaRest.length || first.items.length) blocks.splice(1, 0, { heading: '', sentences: capaRest, items: first.items });

    const capa = {
      layout: 'capa',
      tags: [tag, 'Explicado'],
      title: capaTitle.includes('**') ? capaTitle : highlight(capaTitle),
      body: capaBody.join(' '),
      button: one ? 'Guarde este post | para consultar mais tarde' : 'Deslize | e perceba como funciona',
    };
    if (one) {
      return { slides: [{ ...capa, tags: [tag], note: fonte }], tag };
    }

    // ---- conteúdo ----
    const middle = blocks.slice(1).filter((b) => b.sentences.length || b.items.length || b.heading);
    // pergunta no fim do texto vira o slide final
    let finalQ = '';
    const lastB = middle[middle.length - 1];
    if (lastB && !lastB.items.length && lastB.sentences.length && /\?["»”]?$/.test(lastB.sentences[lastB.sentences.length - 1])) {
      finalQ = lastB.sentences.pop();
      if (!lastB.sentences.length && !lastB.heading) middle.pop();
    }

    const target = opts.slides ? Math.max(3, Math.min(MAX_SLIDES, opts.slides)) : null;
    const totalChars = middle.reduce((a, b) => a + b.sentences.join(' ').length + b.items.join(' ').length, 0);
    let limit = 230;
    if (target) limit = Math.max(140, Math.min(420, totalChars / Math.max(1, target - 2)));

    let content;
    for (let tries = 0; tries < 8; tries++) {
      content = [];
      for (const b of middle) {
        if (b.items.length >= 2) {
          const intro = b.sentences.join(' ');
          const groups = [];
          for (let i = 0; i < b.items.length; i += 5) groups.push(b.items.slice(i, i + 5));
          groups.forEach((g, gi) => {
            content.push({
              layout: 'lista',
              title: b.heading || (intro && intro.length <= 90 ? intro : gi ? 'E ainda' : 'Os pontos principais'),
              body: intro && intro.length > 90 && gi === 0 ? intro : '',
              items: g.map((it) => (it.includes('**') ? it : it.replace(/^([^:–—-]{2,40})\s*[:–—-]\s+/, '**$1** · '))),
            });
          });
          continue;
        }
        const ss = b.sentences.concat(b.items);
        const groups = chunk(ss, limit);
        groups.forEach((g, gi) => {
          let title = gi === 0 ? b.heading : '';
          let rest = g.slice();
          if (!title) {
            const st = splitTitle(rest[0]);
            if (st.title) {
              // frase longa com uma pausa natural: início vira título, o resto fica no texto
              title = st.title;
              rest.shift();
              if (st.rest) rest.unshift(st.rest);
            } else if (rest[0].length <= 140) {
              // frase inteira como título (o template ajusta o tamanho)
              title = rest.shift();
            } else {
              title = shortTitle(rest[0]);
            }
          }
          const quote = rest.length <= 1 && /[«“"]/.test(g.join(' '));
          const shortSentences = rest.length >= 3 && rest.every((x) => x.length <= 120);
          content.push({
            layout: quote || (!rest.length && title) ? 'destaque' : 'texto',
            title,
            body: shortSentences ? '' : rest.join(' '),
            items: shortSentences ? rest : [],
            // texto original deste slide, para juntar slides sem cortar nem repetir frases
            src: (gi === 0 && b.heading ? plainSentence(b.heading) + ' ' : '') + g.join(' '),
          });
        });
      }
      if (content.length + 2 <= (target || MAX_SLIDES)) break;
      limit *= 1.3;
    }
    // se houver slides a mais (ou mais do que os pedidos), junta os pares vizinhos mais curtos
    const maxContent = Math.max(1, (target || MAX_SLIDES) - 2);
    const plain = plainSentence;
    const size = (c) => c.title.length + c.body.length + c.items.join('').length;
    while (content.length > maxContent) {
      let best = 0;
      for (let i = 1; i < content.length - 1; i++) {
        if (size(content[i]) + size(content[i + 1]) < size(content[best]) + size(content[best + 1])) best = i;
      }
      const a = content[best];
      const b = content.splice(best + 1, 1)[0];
      if (a.layout === 'lista' && b.layout === 'lista') {
        a.items = a.items.concat(b.items).slice(0, 6);
      } else {
        // junta pelo texto original: o título de a mantém-se, o resto de a e todo o b passam ao corpo
        const aRest = a.src && a.src.startsWith(a.title.replace(/\*\*/g, '')) ? a.src.slice(a.title.replace(/\*\*/g, '').length).replace(/^[\s,;:—–-]+/, '').replace(/^\p{Ll}/u, (c) => c.toUpperCase()) : [a.body, a.items.join(' ')].filter(Boolean).join(' ');
        a.body = [aRest, b.src || [plain(b.title), b.body, b.items.join(' ')].filter(Boolean).join(' ')].filter(Boolean).join(' ').replace(/\*\*/g, '');
        a.src = [a.src, b.src].filter(Boolean).join(' ');
        a.items = [];
        a.layout = 'texto';
      }
    }

    // títulos com destaque; um slide curto logo a seguir à capa usa o layout "logo"
    content.forEach((c, i) => {
      if (!c.title.includes('**')) c.title = highlight(c.title);
      if (i === 0 && c.layout === 'texto' && !c.items.length && c.body.length <= 220) c.layout = 'logo';
    });
    // variedade: um slide curto entre dois slides de texto passa a destaque
    content.forEach((c, i) => {
      const prev = content[i - 1];
      if (i > 0 && c.layout === 'texto' && !c.items.length && c.body.length <= 150 && prev && prev.layout === 'texto') c.layout = 'destaque';
    });
    // botão "Guarde este post" a meio
    if (content.length >= 2) content[Math.floor(content.length * 0.6)].button = 'Guarde este post | para consultar mais tarde';

    const final = {
      layout: 'final',
      tags: ['Para pensar'],
      title: finalQ ? highlight(finalQ) : 'E você, o que **pensa sobre isto?**',
      body: 'Deixe a sua perspetiva nos comentários.',
      button: 'Partilhe | com quem gosta de política',
      note: fonte,
    };
    return { slides: [capa, ...content, final], tag };
  }


  /* ---------- Modo "texto já dividido em slides" (ex.: "SLIDE 2 — O QUE ESTÁ EM JOGO?") ---------- */
  const MARKER = /^\s*(?:#+\s*)?(?:slide|diapositivo|p[aá]gina|card|tela|cart[aã]o)\s*(\d{1,2})\s*(?:[—–:\-.|)]\s*(.*))?$/i;
  const GENERIC = /^(capa|introdu[cç][aã]o|conclus[aã]o|resumo|final|fecho|encerramento|intera[cç][aã]o|pergunta|cta|chamada (?:à|a) a[cç][aã]o|coment[aá]rios|para pensar)$/i;

  /** "A ESTRATÉGIA DOS ESTADOS UNIDOS" -> "A estratégia dos Estados Unidos" (nomes próprios tal como no texto). */
  function makeCaseFixer(fullText) {
    const proper = new Map();
    const acronyms = new Set();
    for (const line of fullText.split('\n')) {
      if (line === line.toUpperCase()) continue; // linhas em maiúsculas não contam
      const words = line.split(/[^\p{L}\p{N}'-]+/u);
      words.forEach((w, i) => {
        if (!w) return;
        if (w.length >= 2 && w === w.toUpperCase() && /\p{L}/u.test(w)) acronyms.add(w);
        else if (i > 0 && /^\p{Lu}\p{Ll}/u.test(w)) proper.set(w.toLowerCase(), w);
      });
    }
    return (t) => {
      if (!t || t !== t.toUpperCase() || !/\p{Lu}{3}/u.test(t)) return t;
      const out = t.toLowerCase().replace(/[\p{L}\p{N}'-]+/gu, (w) => {
        const up = w.toUpperCase();
        if (acronyms.has(up)) return up;
        return proper.get(w) || w;
      });
      return out.replace(/^([^\p{L}]*)(\p{Ll})/u, (m, a, b) => a + b.toUpperCase());
    };
  }

  function buildExplicit(texto) {
    const lines = texto.replace(/\r/g, '').split('\n');
    const sections = [];
    for (const raw of lines) {
      const m = raw.match(MARKER);
      if (m) sections.push({ label: (m[2] || '').trim(), lines: [] });
      else if (sections.length) sections[sections.length - 1].lines.push(raw);
    }
    if (sections.length < 2) return null;

    const fix = makeCaseFixer(texto);
    const tag = topicTag(texto);
    const plural = /\b(vossa|vosso|vossas|vossos|deixem|vocês|partilhem|comentem|digam)\b/i.test(texto);
    const B = plural
      ? { swipe: 'Deslizem | e percebam como funciona', save: 'Guardem este post | para consultar mais tarde', share: 'Partilhem | com quem gosta de política', ask: 'E na vossa **opinião?**' }
      : { swipe: 'Deslize | e perceba como funciona', save: 'Guarde este post | para consultar mais tarde', share: 'Partilhe | com quem gosta de política', ask: 'E na sua **opinião?**' };
    let fonte = '';

    const slides = sections.map((sec, i) => {
      // parágrafos e itens de lista
      const paras = [];
      const items = [];
      let cur = [];
      const flush = () => { if (cur.length) paras.push(cur.join(' ')); cur = []; };
      for (const l0 of sec.lines) {
        const l = l0.trim();
        if (!l) { flush(); continue; }
        if (/^fontes?\s*:/i.test(l)) { fonte = l.replace(/^fontes?\s*:\s*/i, 'Fonte: '); continue; }
        if (/^radar\s+diplom[aá]tico$/i.test(l)) { flush(); continue; } // o nome já está no cabeçalho
        if (isItem(l)) { flush(); items.push(stripMd(stripItem(l)).replace(/[.;]$/, '')); continue; }
        cur.push(stripMd(l));
      }
      flush();

      const label = fix(stripMd(sec.label));
      const generic = !label || GENERIC.test(label);
      const last = i === sections.length - 1;
      const isCover = i === 0 || /^capa$/i.test(label);
      const question = paras.find((p) => /\?["»”]?$/.test(p) && p.length > 25);
      const isFinal = !isCover && (/intera|pergunta|coment|cta|chamada|para pensar/i.test(label) || (last && question));

      if (isCover) {
        let title = '';
        const rest = paras.slice();
        if (rest.length && rest[0].length <= 90 && !/[.]$/.test(rest[0])) title = fix(rest.shift());
        else if (!generic) title = label;
        else title = fix(sentences(rest[0] || '')[0] || '');
        if (rest.length && title === fix(rest[0])) rest.shift();
        return { layout: 'capa', tags: [tag, 'Explicado'], title: highlight(title), body: rest.join('\n\n'), button: B.swipe };
      }

      if (isFinal) {
        let q = question || '';
        const others = paras.filter((p) => p !== q).map(fix);
        const short = q && q.length <= 110;
        // o título já pergunta "E na vossa opinião?": tira essa abertura da pergunta
        if (!short) q = q.replace(/^(na (vossa|sua) opini[aã]o|e para (vocês|você)|e (vocês|você)),?\s*/i, '').replace(/^\p{Ll}/u, (c) => c.toUpperCase());
        return {
          layout: 'final',
          tags: ['Para pensar'],
          title: short ? highlight(q) : B.ask,
          body: [short ? '' : q, ...others].filter(Boolean).join('\n\n') || (plural ? 'Deixem a vossa opinião nos comentários.' : 'Deixe a sua perspetiva nos comentários.'),
          button: B.share,
        };
      }

      // título: a etiqueta do slide (se não for genérica) ou a primeira frase
      let title = generic ? '' : label;
      let body = paras.map(fix);
      if (!title) {
        const first = sentences(body[0] || '');
        title = first.shift() || '';
        body[0] = first.join(' ');
        body = body.filter(Boolean);
      }
      if (items.length >= 2) {
        return { layout: 'lista', title: highlight(title), body: body.join('\n\n'), items };
      }
      // conclusão: frase forte em destaque
      if (/^conclus/i.test(sec.label)) return { layout: 'destaque', title: highlight(title), body: body.join('\n\n'), items: [] };
      // três ou mais parágrafos curtos: pontos com barra; senão texto corrido
      if (body.length >= 3 && body.every((p) => p.length <= 180)) return { layout: 'texto', title: highlight(title), body: '', items: body };
      return { layout: 'texto', title: highlight(title), body: body.join('\n\n'), items };
    });

    // o slide final tem de existir; um slide curto logo a seguir à capa usa o emblema
    if (slides.length > 1 && slides[1].layout === 'texto' && !slides[1].items.length && slides[1].body.length <= 260) slides[1].layout = 'logo';
    // variedade: um slide de texto curto entre dois de texto passa a destaque
    slides.forEach((c, i) => {
      const prev = slides[i - 1];
      if (i > 1 && c.layout === 'texto' && !c.items.length && c.body.length <= 200 && prev && prev.layout === 'texto') c.layout = 'destaque';
    });
    const mid = slides.filter((c) => !['capa', 'final'].includes(c.layout));
    if (mid.length >= 2) mid[Math.floor(mid.length * 0.6)].button = B.save;
    if (fonte) slides[slides.length - 1].note = fonte;
    return { slides, tag, plural };
  }

  function toSyntax(slides) {
    return slides
      .map((s) => {
        const L = [`@${s.layout}`];
        if (s.tags && s.tags.length) L.push(`## ${s.tags.join(' | ')}`);
        L.push(`# ${s.title}`);
        if (s.body) for (const line of s.body.split('\n')) L.push(line.replace(/^\s*([#@>*•]|-|\d+[.)])/, '\u200B$1'));
        for (const it of s.items || []) L.push(`- ${it}`);
        if (s.button) L.push(`> ${s.button}`);
        if (s.note) L.push(s.note);
        return L.join('\n');
      })
      .join('\n---\n');
  }

  function legenda(texto, tag, plural) {
    const firstPara = texto.replace(/\r/g, '').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').replace(/^#+\s*/, '').trim()).find((p) => p.length > 40) || '';
    const resumo = sentences(firstPara).slice(0, 2).join(' ');
    const tags = ['#RadarDiplomático', '#RelaçõesInternacionais', '#' + tag.replace(/\s+/g, ''), '#Atualidade'];
    return [resumo, plural ? 'Deslizem para ver o essencial e deixem a vossa opinião nos comentários.' : 'Deslize para ver o essencial e deixe a sua perspetiva nos comentários.', [...new Set(tags)].join(' ')].filter(Boolean).join('\n\n');
  }

  /** API pública: texto colado → { text, legenda, aviso } */
  function criar(texto, opts = {}) {
    texto = String(texto || '').trim();
    if (!texto) return { erro: 'Cole um texto primeiro.' };
    // já vem na sintaxe dos slides? usa tal como está
    if (/^@(capa|logo|lista|texto|destaque|final)\b/m.test(texto)) return { text: texto, legenda: '' };
    // texto já dividido em slides ("SLIDE 1 — ...")? respeita essa divisão
    const ex = buildExplicit(texto);
    if (ex) return { text: toSyntax(ex.slides), legenda: legenda(texto.replace(new RegExp(MARKER.source, 'gim'), ''), ex.tag, ex.plural), slides: ex.slides.length };
    const palavras = texto.split(/\s+/).length;
    if (palavras < 12) {
      return { erro: 'O texto é muito curto. Cole o texto completo (um artigo, notas ou um rascunho com algumas frases) e a plataforma organiza-o em slides.' };
    }
    const r = build(texto, opts);
    if (!r) return { erro: 'Não encontrei texto para organizar.' };
    return { text: toSyntax(r.slides), legenda: legenda(texto, r.tag), slides: r.slides.length };
  }

  window.Organizar = { criar };
})();
