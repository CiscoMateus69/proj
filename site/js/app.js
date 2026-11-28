/* Lógica da aplicação: estado, interpretação do texto, pré-visualização e exportação. */
(function () {
  const TEMPLATES = window.TEMPLATES;
  const STORAGE_KEY = 'carrossel-studio-v4';
  const FONTS = ['Source Serif 4', 'Inter', 'Cinzel', 'Space Grotesk', 'Montserrat', 'Poppins', 'Bebas Neue', 'Playfair Display', 'DM Serif Display', 'Lora'];
  const FORMATS = { '4:5': [1080, 1350], '1:1': [1080, 1080], '9:16': [1080, 1920] };
  // Só combinações da paleta oficial (o guia de marca pede para evitar cores néon/vibrantes)
  const PALETTES = [
    { bg: '#07173A', fg: '#F7F3E8', accent: '#E0A82E' }, // azul-marinho + marfim + dourado (oficial)
    { bg: '#F7F3E8', fg: '#07173A', accent: '#E0A82E' }, // marfim + azul-marinho + dourado
  ];

  const SAMPLE = `@capa
## Geopolítica | Explicado
# Porque é que o poder tem de **ser dividido?**
A separação de poderes explicada em 5 passos, com rigor e sem complicações.
> Deslize | e perceba como funciona
---
@logo
# Quem faz as leis
# **não deve julgar sozinho**
Quando o mesmo órgão cria, aplica e julga, nada trava o abuso de poder. Este foi o ponto de partida da ideia.
> Deslize | e veja a solução
---
@lista
# Como se divide
# **o poder?**
- **Legislativo** · cria as leis
- **Executivo** · governa e aplica
- **Judicial** · interpreta e julga
- **Controlo** · poderes que se limitam
> Guarde este post | para consultar mais tarde
---
@texto
## A origem
# Uma ideia
# **com história**
- Já existia na Antiguidade clássica.
- Locke desenvolveu-a em Inglaterra.
- Montesquieu sistematizou-a em **O Espírito das Leis**, em 1748.
---
@destaque
# Cada poder
# **limita os outros**
É o sistema de freios e contrapesos. Cada Estado organiza esta relação à sua maneira.
> Partilhe | com quem gosta de política
---
@final
## Para pensar
# Onde o equilíbrio entre poderes
# **é mais frágil?**
Deixe a sua perspetiva nos comentários.
> Responda e marque alguém | que goste de geopolítica
Fonte: Montesquieu, O Espírito das Leis (1748)`;

  const SKELETON = `@capa
## Tema | Explicado
# Pergunta de capa **em destaque?**
Subtítulo curto que explica o que vem a seguir.
> Deslize | e perceba como funciona
---
@logo
# Primeira ideia
# **em itálico**
Texto de apoio.
> Deslize | e veja a solução
---
@lista
# Título da
# **lista?**
- **Ponto um** · explicação
- **Ponto dois** · explicação
- **Ponto três** · explicação
> Guarde este post | para consultar mais tarde
---
@texto
## Contexto
# Título
# **com destaque**
- Primeiro facto.
- Segundo facto.
---
@destaque
# Mensagem
# **principal**
Frase que resume a ideia.
> Partilhe | com quem gosta de política
---
@final
## Para pensar
# Pergunta para
# **os comentários?**
Deixe a sua perspetiva nos comentários.
> Responda e marque alguém | que goste de geopolítica
Fonte: autor, obra (ano)`;

  const DEFAULTS = {
    text: SAMPLE,
    template: 'radar',
    format: '4:5',
    colors: { ...TEMPLATES.radar.colors },
    fonts: { ...TEMPLATES.radar.fonts },
    name: 'Radar Diplomático',
    handle: '@radardiplomatico',
    invert: false,
    varySeed: 0,
    prompt: '',
    legenda: '',
    codigo: '',
    avatar: null,
    logo: null,
    cover: true,
    cta: true,
    numbers: true,
    swipe: true,
    showProfile: true,
  };

  let state = load();
  let avatarImg = null;
  let logoImg = null;
  let emblemImg = null;
  let logoLightImg = null;
  let emblemLightImg = null;
  const brandImgs = { logo: null, emblem: null, logoLight: null, emblemLight: null };

  function loadImage(src) {
    return new Promise((res) => {
      if (!src) return res(null);
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = src;
    });
  }

  async function loadBrand() {
    const A = window.BRAND_ASSETS || {};
    [brandImgs.logo, brandImgs.emblem, brandImgs.logoLight, brandImgs.emblemLight] = await Promise.all(
      [A.logo, A.emblem, A.logoLight, A.emblemLight].map(loadImage)
    );
  }

  async function loadLogo() {
    const custom = await loadImage(state.logo);
    logoImg = custom || brandImgs.logo;
    emblemImg = custom || brandImgs.emblem;
    // versão para fundo claro (azul-marinho e dourado)
    logoLightImg = custom || brandImgs.logoLight || logoImg;
    emblemLightImg = custom || brandImgs.emblemLight || emblemImg;
    const prev = document.querySelector('#logo-preview');
    if (prev) prev.style.backgroundImage = logoImg ? `url(${logoImg.src})` : '';
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s && TEMPLATES[s.template]) return { ...DEFAULTS, ...s, colors: { ...DEFAULTS.colors, ...s.colors }, fonts: { ...DEFAULTS.fonts, ...s.fonts } };
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULTS));
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // foto demasiado grande para o localStorage: guarda o resto
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, avatar: null }));
      } catch (e2) {}
    }
  }

  /* ---------- Texto -> slides ---------- */
  const LAYOUT_NAMES = { capa: 'capa', logo: 'logo', lista: 'lista', texto: 'texto', destaque: 'destaque', final: 'final', cta: 'final', cover: 'capa' };
  const THEME_NAMES = { azul: 'azul', navy: 'azul', escuro: 'azul', dourado: 'dourado', ouro: 'dourado', gold: 'dourado', claro: 'dourado' };

  function parseSlides(raw) {
    const blocks = raw
      .replace(/\r/g, '')
      .split(/\n[ \t]*-{3,}[ \t]*(?:\n|$)/)
      .map((b) => b.replace(/^\n+|\s+$/g, ''))
      .filter((b) => b.trim());
    const explicit = /^#\s+/m.test(raw);
    return blocks.map((block) => {
      const s = { layout: '', theme: '', variant: '', label: '', tags: [], title: '', body: '', text: '', items: [], button: null, note: '' };
      const titles = [];
      const body = [];
      let lines = block.split('\n');
      for (const l of lines) {
        const t = l.trim();
        let m;
        if (t.startsWith('@') && !s.layout && !s.theme && !titles.length && !body.length) {
          // @layout [cor] [organização]  ex.: "@lista dourado grelha" ou "@capa 2"
          for (const w of t.slice(1).split(/\s+/).filter(Boolean).map((x) => x.toLowerCase())) {
            if (!s.layout && LAYOUT_NAMES[w]) s.layout = LAYOUT_NAMES[w];
            else if (THEME_NAMES[w]) s.theme = THEME_NAMES[w];
            else s.variant = w;
          }
        } else if (/^##\s+/.test(t) && !s.tags.length) {
          s.tags = t.replace(/^##\s+/, '').split('|').map((x) => x.trim()).filter(Boolean);
        } else if (/^#\s+/.test(t)) {
          titles.push(t.replace(/^#\s+/, ''));
        } else if ((m = t.match(/^>\s*(.*)$/))) {
          const [bold, ...rest] = m[1].split('|');
          s.button = { bold: bold.trim(), rest: rest.join('|').trim() };
        } else if (/^fonte\s*:/i.test(t)) {
          s.note = t;
        } else body.push(l);
      }
      if (!explicit && !titles.length) {
        const k = body.findIndex((x) => x.trim());
        if (k >= 0) titles.push(body.splice(k, 1)[0].trim());
      }
      s.title = titles.join('\n');
      s.label = s.tags.join(' · ');
      s.body = body.join('\n').replace(/^\n+|\s+$/g, '');
      const isItem = (x) => /^\s*([-*•]|\d{1,3}[.)])\s+/.test(x);
      s.items = body.filter(isItem).map((x) => x.replace(/^\s*[-*•]\s+/, '').trim());
      s.text = body.filter((x) => !isItem(x)).join('\n').replace(/^\n+|\s+$/g, '');
      return s;
    });
  }

  function buildSlides() {
    const slides = parseSlides(state.text);
    const n = slides.length;
    slides.forEach((s, i) => {
      s.kind = 'content';
      if (s.layout === 'capa' || (state.cover && i === 0 && !s.layout)) s.kind = 'cover';
      else if (s.layout === 'final' || (state.cta && n > 2 && i === n - 1 && !s.layout)) s.kind = 'cta';
    });
    return slides;
  }

  /* ---------- Fontes ---------- */
  const loadedFonts = new Set();
  async function ensureFonts(families) {
    if (!document.fonts) return;
    const todo = [...new Set(families)].filter((f) => !loadedFonts.has(f));
    if (!todo.length) return;
    const loads = [];
    for (const f of todo) for (const w of ['400', '600', '700', '800', 'italic 400', 'italic 600', 'italic 700']) loads.push(document.fonts.load(`${w} 40px "${f}"`).catch(() => {}));
    await Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 3000))]);
    todo.forEach((f) => loadedFonts.add(f));
  }

  /* ---------- Desenho ---------- */
  function drawSlide(canvas, slides, i, opts = {}) {
    const [W, H] = FORMATS[state.format];
    const scale = opts.scale || 1;
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const tpl = TEMPLATES[opts.template || state.template];
    const S = {
      ctx, W, H, i, n: slides.length,
      slide: slides[i], kind: slides[i].kind,
      c: opts.colors || state.colors,
      f: opts.fonts || state.fonts,
      cfg: state,
      avatar: avatarImg,
      logo: logoImg,
      emblem: emblemImg,
      logoLight: logoLightImg,
      emblemLight: emblemLightImg,
    };
    ctx.clearRect(0, 0, W, H);
    tpl.draw(S);
  }

  const $ = (s) => document.querySelector(s);
  const strip = $('#strip');

  let renderTimer = null;
  function scheduleRender(delay = 120) {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(render, delay);
  }

  async function render() {
    save();
    const families = [state.fonts.title, state.fonts.body, 'Inter', 'Cinzel', 'Playfair Display'];
    Object.values(TEMPLATES).forEach((t) => families.push(t.fonts.title, t.fonts.body));
    await ensureFonts(families);

    const slides = buildSlides();
    $('#count').textContent = slides.length ? `${slides.length} slide${slides.length > 1 ? 's' : ''}` : '';
    $('#btn-zip').disabled = !slides.length;

    if (!slides.length) {
      strip.innerHTML = '<p class="empty">Escreve ou cola texto no separador “Texto” para gerar o carrossel.</p>';
    } else {
      if (strip.querySelector('.empty')) strip.innerHTML = '';
      while (strip.children.length > slides.length) strip.lastChild.remove();
      while (strip.children.length < slides.length) strip.appendChild(makeCard());
      slides.forEach((s, i) => {
        const card = strip.children[i];
        drawSlide(card.querySelector('canvas'), slides, i);
        const tpl = TEMPLATES[state.template];
        let kind = s.kind === 'cover' ? 'Capa' : s.kind === 'cta' ? 'Final' : 'Conteúdo';
        if (tpl.layoutOf) {
          const S = { slide: s, i, n: slides.length, cfg: state };
          kind = `${tpl.layoutOf(S)} · ${tpl.variantOf ? tpl.variantOf(S) + ' · ' : ''}${tpl.themeOf(S)}`;
        }
        card.querySelector('.slide-meta span').innerHTML = `<b>${i + 1}</b> · ${kind}`;
        card.dataset.index = i;
      });
    }
    renderTemplateThumbs(slides);
  }

  function makeCard() {
    const div = document.createElement('div');
    div.className = 'slide';
    div.innerHTML = '<canvas></canvas><div class="slide-meta"><span></span><button class="btn small">PNG</button></div>';
    div.querySelector('button').addEventListener('click', () => {
      const i = +div.dataset.index;
      div.querySelector('canvas').toBlob((b) => download(b, `slide-${String(i + 1).padStart(2, '0')}.png`), 'image/png');
    });
    return div;
  }

  function renderTemplateThumbs(slides) {
    const wrap = $('#templates');
    if (!wrap.children.length) {
      for (const [key, t] of Object.entries(TEMPLATES)) {
        const b = document.createElement('button');
        b.className = 'tpl';
        b.dataset.tpl = key;
        b.innerHTML = `<canvas></canvas><span>${t.name}</span>`;
        b.addEventListener('click', () => {
          state.template = key;
          state.colors = { ...t.colors };
          state.fonts = { ...t.fonts };
          syncControls();
          scheduleRender(0);
        });
        wrap.appendChild(b);
      }
    }
    const demo = slides.length ? slides : [{ title: 'Título', body: '', label: '', kind: 'cover' }];
    for (const b of wrap.children) {
      const key = b.dataset.tpl;
      const t = TEMPLATES[key];
      const active = key === state.template;
      b.classList.toggle('active', active);
      drawSlide(b.querySelector('canvas'), demo, 0, {
        scale: 0.2,
        template: key,
        colors: active ? state.colors : t.colors,
        fonts: active ? state.fonts : t.fonts,
      });
    }
  }

  /* ---------- Exportação ---------- */
  // Dentro do Claude a página não pode descarregar diretamente: usa a capacidade "downloads".
  let downloadsCap = null;
  try {
    if (window.claude && typeof window.claude.use === 'function') {
      window.claude.use('downloads').then((d) => { downloadsCap = d; }).catch(() => {});
    }
  } catch (e) {}

  async function download(blob, name) {
    if (downloadsCap) {
      try {
        await downloadsCap.save({ filename: name, data: blob });
        toast(`“${name}” guardado.`);
      } catch (e) {
        const code = e && e.code;
        if (code === 'declined') return;
        if (code === 'rate_limited') toast('Já há um pedido de descarga aberto. Tenta de novo daqui a pouco.');
        else if (code === 'host_unavailable') toast('Esta app não consegue guardar ficheiros. Abre a plataforma no navegador ou no computador.');
        else if (code === 'extension_not_enabled') toast('Este formato não está disponível aqui. Descarrega os slides um a um em PNG.');
        else toast('Não foi possível guardar o ficheiro.');
      }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------- Avisos ---------- */
  let toastTimer = null;
  function toast(msg, action) {
    const el = $('#toast');
    el.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = msg;
    el.appendChild(span);
    if (action) {
      const b = document.createElement('button');
      b.className = 'btn small';
      b.textContent = action.label;
      b.addEventListener('click', () => { action.run(); el.hidden = true; });
      el.appendChild(b);
    }
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, action ? 9000 : 4000);
  }

  async function downloadZip() {
    const btn = $('#btn-zip');
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = 'A preparar…';
    try {
      await render();
      const files = [];
      for (const card of strip.querySelectorAll('.slide')) {
        const canvas = card.querySelector('canvas');
        const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
        files.push({ name: `slide-${String(+card.dataset.index + 1).padStart(2, '0')}.png`, data: new Uint8Array(await blob.arrayBuffer()) });
      }
      const slug = (parseSlides(state.text)[0]?.title || 'carrossel')
        .replace(/\*\*/g, '')
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'carrossel';
      download(window.makeZip(files), `${slug}.zip`);
    } finally {
      btn.textContent = old;
      btn.disabled = false;
    }
  }

  /** Sorteia uma organização nova, diferente da atual (se o template tiver variações). */
  function newSeed() {
    const tpl = TEMPLATES[state.template];
    const slides = buildSlides();
    const signature = (seed) =>
      tpl.variantOf ? slides.map((s, i) => tpl.variantOf({ slide: s, i, n: slides.length, cfg: { ...state, varySeed: seed } })).join('|') : String(seed);
    const current = signature(state.varySeed);
    let n = state.varySeed;
    for (let tries = 0; tries < 30; tries++) {
      n = 1 + Math.floor(Math.random() * 99999);
      if (n !== state.varySeed && signature(n) !== current) break;
    }
    return n;
  }


  /* ---------- Criar: texto ou pedido -> carrossel ---------- */

  /** Converte a resposta da IA (JSON) na sintaxe do editor. */
  function toSyntax(r) {
    const clean = (x) => String(x || '').replace(/\r/g, '').trim();
    return r.slides
      .map((sl) => {
        const L = [`@${sl.layout || 'texto'}`];
        const tags = (sl.etiquetas || []).map((t) => clean(t).replace(/\|/g, '/')).filter(Boolean);
        if (tags.length) L.push(`## ${tags.join(' | ')}`);
        for (const t of clean(sl.titulo).split('\n').filter((x) => x.trim())) L.push(`# ${t.trim()}`);
        // linhas do texto não podem começar por símbolos da sintaxe
        if (clean(sl.texto)) for (const t of clean(sl.texto).split('\n')) L.push(t.replace(/^\s*([#@>]|-{3,})/, '​$1'));
        for (const it of sl.itens || []) if (clean(it)) L.push(`- ${clean(it).replace(/\n+/g, ' ')}`);
        const b1 = clean(sl.botao_negrito).replace(/\|/g, '/');
        const b2 = clean(sl.botao_resto).replace(/\|/g, '/');
        if (b1 || b2) L.push(`> ${b1}${b2 ? ' | ' + b2 : ''}`);
        const f = clean(sl.fonte);
        if (f) L.push(/^fonte\s*:/i.test(f) ? f : `Fonte: ${f}`);
        return L.filter((x, i) => x !== '' || i > 0).join('\n').replace(/\n{3,}/g, '\n\n');
      })
      .join('\n---\n');
  }

  /** Organização simples sem IA: parágrafos viram slides. */
  function organizarLocal(texto, tipo) {
    const paras = texto.replace(/\r/g, '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    if (!paras.length) return '';
    const sentences = (p) => p.match(/[^.!?…]+[.!?…]+["»”]?|[^.!?…]+$/g) || [p];
    const hl = (t) => {
      const w = t.trim().split(/\s+/);
      if (w.length < 4) return t.trim();
      const k = Math.max(2, Math.round(w.length / 3));
      return `${w.slice(0, -k).join(' ')} **${w.slice(-k).join(' ')}**`;
    };
    const split = (p) => {
      const lines = p.split('\n').map((l) => l.trim()).filter(Boolean);
      const items = lines.filter((l) => /^([-*•]|\d+[.)])\s+/.test(l)).map((l) => l.replace(/^([-*•]|\d+[.)])\s+/, ''));
      const rest = lines.filter((l) => !/^([-*•]|\d+[.)])\s+/.test(l)).join(' ');
      const ss = sentences(rest).map((x) => x.trim()).filter(Boolean);
      let title = ss[0] || items.shift() || '';
      let body = ss.slice(1).join(' ');
      if (title.length > 90) { body = title + (body ? ' ' + body : ''); title = title.split(/[,:;—-]/)[0].slice(0, 70); }
      return { title: title.replace(/[.]+$/, ''), body: body.slice(0, 260), items: items.slice(0, 5) };
    };
    const one = tipo === 'post' || paras.length === 1;
    const parts = one ? [paras.join('\n')] : paras.slice(0, 9);
    const out = parts.map((p, i) => {
      const { title, body, items } = split(p);
      const last = !one && i === parts.length - 1 && parts.length > 2;
      const layout = i === 0 ? 'capa' : last ? 'final' : items.length ? 'lista' : i === 1 ? 'logo' : 'texto';
      const L = [`@${layout}`, `# ${hl(title)}`];
      if (body) L.push(body);
      for (const it of items) L.push(`- ${it}`);
      if (i === 0) L.push(one ? '> Guarde este post | para consultar mais tarde' : '> Deslize | e perceba como funciona');
      if (last) L.push('Deixe a sua perspetiva nos comentários.', '> Partilhe | com quem gosta de política');
      return L.join('\n');
    });
    return out.join('\n---\n');
  }

  function setStatus(msg, kind) {
    const el = $('#g-status');
    el.textContent = msg || '';
    el.className = 'status' + (kind ? ' ' + kind : '');
  }

  /** Aplica um carrossel novo: inverte as cores e sorteia a organização (com Desfazer). */
  function aplicarNovo(texto, legenda) {
    const before = JSON.stringify({ text: state.text, invert: state.invert, varySeed: state.varySeed, legenda: state.legenda });
    state.text = texto;
    state.legenda = legenda || '';
    state.invert = !state.invert;
    state.varySeed = newSeed();
    syncControls();
    showLegenda();
    scheduleRender(0);
    if (window.matchMedia('(max-width: 860px)').matches) window.scrollTo({ top: 0, behavior: 'smooth' });
    toast('Carrossel criado. Pode afinar o texto no separador “Editar”.', {
      label: 'Desfazer',
      run: () => { Object.assign(state, JSON.parse(before)); syncControls(); showLegenda(); scheduleRender(0); },
    });
  }

  function showLegenda() {
    $('#legenda-box').hidden = !state.legenda;
    $('#legenda').value = state.legenda || '';
  }

  async function gerarIA() {
    const texto = $('#prompt').value.trim();
    if (!texto) {
      setStatus('Escreva ou cole um texto primeiro.', 'erro');
      $('#prompt').focus();
      return;
    }
    const tipo = $('#g-tipo').value;
    const slides = parseInt($('#g-slides').value, 10) || null;
    const btn = $('#btn-gerar');
    btn.disabled = true;
    btn.classList.add('loading');
    setStatus('A analisar o texto e a organizar os slides… pode demorar até um minuto.');
    try {
      const headers = { 'content-type': 'application/json' };
      if (state.codigo) headers['x-codigo-acesso'] = state.codigo;
      let res;
      try {
        res = await fetch('/api/gerar', { method: 'POST', headers, body: JSON.stringify({ texto, tipo, slides }) });
      } catch (e) {
        res = null;
      }
      const ct = res && res.headers.get('content-type') || '';
      if (!res || !ct.includes('application/json')) {
        // sem servidor (ex.: ficheiro aberto no computador): organiza sem IA
        aplicarNovo(organizarLocal(texto, tipo), '');
        setStatus('A IA só funciona no site publicado. Organizei o texto automaticamente, sem IA.', 'erro');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        if (data.codigo === 'codigo_acesso') {
          $('#codigo-wrap').hidden = false;
          $('#g-codigo').focus();
        }
        setStatus(data.erro || 'Não foi possível criar o carrossel.', 'erro');
        return;
      }
      aplicarNovo(toSyntax(data), data.legenda);
      setStatus(data.tipo === 'post' ? 'Post criado.' : `Carrossel criado com ${data.slides.length} slides.`, 'ok');
    } finally {
      btn.disabled = false;
      btn.classList.remove('loading');
    }
  }

  /* ---------- Controlos ---------- */
  function loadAvatar() {
    const prev = $('#avatar-preview');
    if (!state.avatar) {
      avatarImg = null;
      prev.style.backgroundImage = '';
      return Promise.resolve();
    }
    prev.style.backgroundImage = `url(${state.avatar})`;
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => { avatarImg = img; res(); };
      img.onerror = () => { avatarImg = null; res(); };
      img.src = state.avatar;
    });
  }

  function resizeImage(file, max = 400) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const r = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * r);
        c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        res(c.toDataURL('image/png'));
      };
      img.onerror = rej;
      img.src = URL.createObjectURL(file);
    });
  }

  const checks = { 'o-invert': 'invert', 'o-cover': 'cover', 'o-cta': 'cta', 'o-numbers': 'numbers', 'o-swipe': 'swipe', 'o-profile': 'showProfile' };

  function syncControls() {
    $('#text').value = state.text;
    $('#c-bg').value = state.colors.bg;
    $('#c-fg').value = state.colors.fg;
    $('#c-accent').value = state.colors.accent;
    $('#f-title').value = state.fonts.title;
    $('#f-body').value = state.fonts.body;
    $('#p-name').value = state.name;
    $('#p-handle').value = state.handle;
    for (const [id, key] of Object.entries(checks)) $('#' + id).checked = !!state[key];
    $('#scheme').textContent = state.invert ? 'Começa em dourado' : 'Começa em azul';
    $('#vary-state').textContent = state.varySeed ? `Organização variada (nº ${state.varySeed})` : 'Organização original';
    document.querySelectorAll('#formats button').forEach((b) => b.classList.toggle('active', b.dataset.format === state.format));
  }

  function init() {
    // tabs
    document.querySelectorAll('.tabs button').forEach((b) =>
      b.addEventListener('click', () => {
        document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('active', x === b));
        document.querySelectorAll('.tab').forEach((t) => (t.hidden = t.id !== 'tab-' + b.dataset.tab));
      })
    );

    for (const sel of ['#f-title', '#f-body']) $(sel).innerHTML = FONTS.map((f) => `<option>${f}</option>`).join('');

    $('#palettes').innerHTML = PALETTES.map((p, i) => `<button class="pal" data-i="${i}" title="Aplicar paleta"><i style="background:${p.bg}"></i><i style="background:${p.fg}"></i><i style="background:${p.accent}"></i></button>`).join('');
    $('#palettes').addEventListener('click', (e) => {
      const b = e.target.closest('.pal');
      if (!b) return;
      state.colors = { ...PALETTES[+b.dataset.i] };
      syncControls();
      scheduleRender(0);
    });

    $('#text').addEventListener('input', (e) => { state.text = e.target.value; scheduleRender(); });
    $('#btn-sample').addEventListener('click', () => { state.text = SAMPLE; syncControls(); scheduleRender(0); });
    $('#btn-clear').addEventListener('click', () => { state.text = ''; syncControls(); scheduleRender(0); $('#text').focus(); });

    for (const k of ['bg', 'fg', 'accent']) $('#c-' + k).addEventListener('input', (e) => { state.colors[k] = e.target.value; scheduleRender(30); });
    $('#btn-reset-colors').addEventListener('click', () => { state.colors = { ...TEMPLATES[state.template].colors }; syncControls(); scheduleRender(0); });

    $('#f-title').addEventListener('change', (e) => { state.fonts.title = e.target.value; scheduleRender(0); });
    $('#f-body').addEventListener('change', (e) => { state.fonts.body = e.target.value; scheduleRender(0); });

    document.querySelectorAll('#formats button').forEach((b) =>
      b.addEventListener('click', () => { state.format = b.dataset.format; syncControls(); scheduleRender(0); })
    );
    for (const [id, key] of Object.entries(checks)) $('#' + id).addEventListener('change', (e) => { state[key] = e.target.checked; scheduleRender(0); });

    $('#p-name').addEventListener('input', (e) => { state.name = e.target.value; scheduleRender(); });
    $('#p-handle').addEventListener('input', (e) => { state.handle = e.target.value; scheduleRender(); });
    $('#p-avatar').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      state.avatar = await resizeImage(file);
      await loadAvatar();
      scheduleRender(0);
    });
    $('#btn-avatar-clear').addEventListener('click', async () => {
      state.avatar = null;
      $('#p-avatar').value = '';
      await loadAvatar();
      scheduleRender(0);
    });

    $('#p-logo').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      state.logo = await resizeImage(file, 1200);
      await loadLogo();
      scheduleRender(0);
    });
    $('#btn-logo-clear').addEventListener('click', async () => {
      state.logo = null;
      $('#p-logo').value = '';
      await loadLogo();
      scheduleRender(0);
    });

    $('#btn-zip').addEventListener('click', downloadZip);
    $('#prompt').value = state.prompt || '';
    $('#prompt').addEventListener('input', (e) => { state.prompt = e.target.value; save(); });
    $('#g-codigo').value = state.codigo || '';
    $('#g-codigo').addEventListener('input', (e) => { state.codigo = e.target.value.trim(); save(); });
    if (state.codigo) $('#codigo-wrap').hidden = false;
    $('#btn-gerar').addEventListener('click', gerarIA);
    $('#prompt').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) gerarIA(); });
    $('#btn-local').addEventListener('click', () => {
      const texto = $('#prompt').value.trim();
      if (!texto) { setStatus('Escreva ou cole um texto primeiro.', 'erro'); return; }
      aplicarNovo(organizarLocal(texto, $('#g-tipo').value), '');
      setStatus('Organizado automaticamente, sem IA.', 'ok');
    });
    $('#btn-copiar').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(state.legenda || '');
        toast('Legenda copiada.');
      } catch (e) {
        $('#legenda').select();
        toast('Selecione e copie a legenda manualmente.');
      }
    });
    showLegenda();
    $('#btn-vary').addEventListener('click', () => { state.varySeed = newSeed(); syncControls(); scheduleRender(0); });
    $('#btn-vary2').addEventListener('click', () => { state.varySeed = newSeed(); syncControls(); scheduleRender(0); });
    $('#btn-original').addEventListener('click', () => { state.varySeed = 0; syncControls(); scheduleRender(0); });
    $('#btn-new').addEventListener('click', () => {
      // limpa a caixa "Criar"; as cores invertem e a organização muda quando o carrossel novo for criado
      const before = { prompt: state.prompt, legenda: state.legenda };
      state.prompt = '';
      state.legenda = '';
      $('#prompt').value = '';
      showLegenda();
      setStatus('');
      save();
      document.querySelector('.tabs button[data-tab="criar"]').click();
      $('#prompt').focus();
      toast('Pronto para um carrossel novo: cole o texto e carregue em “Criar com IA”.', {
        label: 'Desfazer',
        run: () => { Object.assign(state, before); $('#prompt').value = state.prompt; showLegenda(); save(); },
      });
    });

    syncControls();
    Promise.all([loadAvatar(), loadBrand().then(loadLogo)]).then(() => render());
  }

  // API simples para automatizar (ex.: gerar a partir de outro script)
  window.CarrosselStudio = {
    setText(t) { state.text = t; syncControls(); return render(); },
    setTemplate(k) { if (!TEMPLATES[k]) return; state.template = k; state.colors = { ...TEMPLATES[k].colors }; state.fonts = { ...TEMPLATES[k].fonts }; syncControls(); return render(); },
    get state() { return state; },
    parseSlides,
  };

  init();
})();
