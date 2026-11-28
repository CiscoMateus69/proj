# Carrossel Studio

Plataforma web para transformar texto em **carrosséis para o Instagram**. Colas o texto, escolhes o template e descarregas os slides em PNG (1080 px de largura, prontos a publicar).

## Como usar

Abre o `site/index.html` no navegador (não precisa de instalar nada).

### Publicar no Cloudflare Pages

O site é estático: tudo o que é publicado está na pasta `site/` (o resto do repositório — documentação, logótipos originais — não fica público).

1. Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** e escolhe este repositório.
2. Configuração da build:
   - **Production branch:** o branch com o site
   - **Framework preset:** None
   - **Build command:** *(vazio)*
   - **Build output directory:** `site`
3. **Save and Deploy**. Cada push para esse branch publica uma nova versão.

1. **Texto**: cola o conteúdo do carrossel.
2. **Design**: escolhe o template, o formato, as cores e as fontes.
3. **Perfil**: nome, @ e foto/logótipo.
4. Clica em **PNG** em cada slide, ou em **Descarregar tudo (.zip)**.

### Como escrever o texto (template Radar Diplomático)

```
@capa
## Geopolítica | Explicado
# Porque é que o poder tem de **ser dividido?**
A separação de poderes explicada em 5 passos.
> Deslize | e perceba como funciona
---
@lista
# Como se divide
# **o poder?**
- **Legislativo** · cria as leis
- **Executivo** · governa e aplica
> Guarde este post | para consultar mais tarde
---
@final
## Para pensar
# Pergunta **final?**
Deixe a sua perspetiva nos comentários.
> Responda e marque alguém | que goste de geopolítica
Fonte: Autor, Obra (ano)
```

- `---` separa slides
- `@capa` `@logo` `@lista` `@texto` `@destaque` `@final` escolhe o layout; `@lista azul` / `@lista dourado` força a cor
- `# ` título (cada linha `#` é uma linha do título); `**x**` no título fica em itálico dourado, no texto fica a negrito
- `## A | B` etiquetas (a última fica preenchida); no `@final` é o texto espaçado por cima da pergunta
- `- ` pontos de lista · `> Negrito | normal` botão · `Fonte: ...` nota de fonte

### Alternância de cores

Os slides alternam azul/dourado no padrão A D D A A D. Cada carrossel novo inverte as cores do anterior: o botão **Novo carrossel** faz isso automaticamente (ou usa “Inverter cores” no separador Design).

## Templates

**Radar Diplomático** (escuro e dourado, radar no fundo) · **Radar Clássico** — ver `docs/guia-de-marca.md` · Minimal · Bloco · Post de texto · Gradiente · Editorial · Dividido — todos editáveis em cores e tipografia.

Formatos: 4:5 (1080×1350, recomendado para o feed), 1:1 (1080×1080) e 9:16 (Stories).

## Estrutura

- `site/index.html`, `site/styles.css`: interface (tudo o que é publicado está em `site/`)
- `site/js/engine.js`: motor de texto (quebra de linhas, destaques, ajuste automático)
- `site/js/templates.js`: os templates (para criar um novo, adiciona uma entrada em `TEMPLATES`)
- `site/js/app.js`: estado, pré-visualização e exportação
- `site/js/zip.js`: gerador de ZIP sem dependências
