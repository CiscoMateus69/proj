# Carrossel Studio

Plataforma web para transformar texto em **carrosséis para o Instagram**. Colas o texto, escolhes o template e descarregas os slides em PNG (1080 px de largura, prontos a publicar).

## Como usar

Abre o `index.html` no navegador (não precisa de instalar nada). Para publicar online, qualquer alojamento estático serve (GitHub Pages, Netlify, Vercel).

1. **Texto**: cola o conteúdo do carrossel.
2. **Design**: escolhe o template, o formato, as cores e as fontes.
3. **Perfil**: nome, @ e foto/logótipo.
4. Clica em **PNG** em cada slide, ou em **Descarregar tudo (.zip)**.

### Como escrever o texto

```
## Etiqueta pequena (opcional)
# Título do slide
Texto do slide com **palavras em destaque**.
---
# Segundo slide
- item de lista
- outro item
```

- `---` numa linha sozinha separa slides
- `# ` título · `## ` etiqueta · `**x**` destaque · `- ` lista
- Se não usares `#` em lado nenhum, a primeira linha de cada slide é o título
- O texto encolhe automaticamente para caber no slide

## Templates

**Radar Diplomático** (identidade da marca, com logótipo embutido) · Minimal · Bloco · Post de texto · Gradiente · Editorial · Dividido — todos editáveis em cores e tipografia.

Formatos: 4:5 (1080×1350, recomendado para o feed), 1:1 (1080×1080) e 9:16 (Stories).

## Estrutura

- `index.html`, `styles.css`: interface
- `js/engine.js`: motor de texto (quebra de linhas, destaques, ajuste automático)
- `js/templates.js`: os templates (para criar um novo, adiciona uma entrada em `TEMPLATES`)
- `js/app.js`: estado, pré-visualização e exportação
- `js/zip.js`: gerador de ZIP sem dependências
