# Carrossel Studio

Plataforma web para transformar texto em **carrosséis para o Instagram**. Colas o texto, escolhes o template e descarregas os slides em PNG (1080 px de largura, prontos a publicar).

## Como usar

Abre o `site/index.html` no navegador (não precisa de instalar nada).

### Publicar no Cloudflare (Workers)

O projeto é um Cloudflare Worker (`wrangler.jsonc`): os ficheiros públicos estão em `site/` e o Worker trata das rotas `/api/*`. O resto do repositório (documentação, logótipos originais) não fica público.

- Ligado ao Git, cada push para o branch de produção publica uma nova versão (comando de deploy: `npx wrangler deploy`).
- Localmente: `npm install` e `npx wrangler dev` (põe a chave num ficheiro `.dev.vars` com `ANTHROPIC_API_KEY=...`).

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

## Criar com IA

No separador **Criar**, o utilizador cola um texto ou escreve um pedido (ex.: "carrossel sobre a NATO") e a IA organiza tudo em slides, escolhe os layouts e escreve a legenda do Instagram. O pedido passa pelo Worker (`worker/index.js`), que chama a API do Claude com as regras da marca (`worker/prompt.js`).

Configuração no Cloudflare (Worker → **Settings** → **Variables and Secrets**):

| Nome | Tipo | Para quê |
|---|---|---|
| `ANTHROPIC_API_KEY` | Secret (obrigatório) | Chave da API do Claude (console.anthropic.com) |
| `CODIGO_ACESSO` | Secret (opcional) | Se definido, só quem souber o código usa a IA |

Há um limite de 6 pedidos por minuto por pessoa (`wrangler.jsonc`). Sem chave configurada, o botão "Organizar sem IA" continua a funcionar.

## Templates

**Radar Diplomático** (escuro e dourado, radar no fundo) · **Radar Clássico** — ver `docs/guia-de-marca.md` · Minimal · Bloco · Post de texto · Gradiente · Editorial · Dividido — todos editáveis em cores e tipografia.

Formatos: 4:5 (1080×1350, recomendado para o feed), 1:1 (1080×1080) e 9:16 (Stories).

## Estrutura

- `site/index.html`, `site/styles.css`: interface (tudo o que é publicado está em `site/`)
- `site/js/engine.js`: motor de texto (quebra de linhas, destaques, ajuste automático)
- `site/js/templates.js`: os templates (para criar um novo, adiciona uma entrada em `TEMPLATES`)
- `site/js/app.js`: estado, pré-visualização e exportação
- `site/js/zip.js`: gerador de ZIP sem dependências
