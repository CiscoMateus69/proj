// Worker do site: serve a plataforma (pasta site/) e a rota /api/gerar, que usa o Claude
// para transformar um texto ou pedido num carrossel organizado.
//
// Configuração no Cloudflare (Settings → Variables and Secrets):
//   ANTHROPIC_API_KEY  (secreto, obrigatório)  chave da API do Claude
//   CODIGO_ACESSO      (secreto, opcional)     se definido, só quem souber o código usa a IA
import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT, OUTPUT_SCHEMA } from './prompt.js';

const MODEL = 'claude-opus-5-5';
const MAX_CHARS = 15000;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

function pedidoDoUtilizador(texto, tipo, slides) {
  const linhas = [];
  if (tipo === 'carrossel') linhas.push('Formato pedido: carrossel.');
  else if (tipo === 'post') linhas.push('Formato pedido: post único (um só slide).');
  else linhas.push('Formato: escolhe tu entre carrossel e post.');
  if (tipo !== 'post' && Number.isInteger(slides)) linhas.push(`Número de slides pedido: ${slides}.`);
  linhas.push('', 'Texto ou pedido do utilizador:', '<conteudo>', texto, '</conteudo>');
  return linhas.join('\n');
}

async function gerar(request, env) {
  if (!env.ANTHROPIC_API_KEY) {
    return json({ erro: 'A IA ainda não está configurada neste site (falta a chave da API).' }, 503);
  }
  if (env.CODIGO_ACESSO && request.headers.get('x-codigo-acesso') !== env.CODIGO_ACESSO) {
    return json({ erro: 'Código de acesso em falta ou errado.', codigo: 'codigo_acesso' }, 401);
  }
  // limite de pedidos por pessoa (binding opcional "LIMITE" no wrangler.jsonc)
  if (env.LIMITE) {
    const ip = request.headers.get('cf-connecting-ip') || 'anon';
    const { success } = await env.LIMITE.limit({ key: ip });
    if (!success) return json({ erro: 'Demasiados pedidos seguidos. Espere um minuto e tente de novo.' }, 429);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ erro: 'Pedido inválido.' }, 400);
  }
  const texto = typeof body.texto === 'string' ? body.texto.trim() : '';
  if (!texto) return json({ erro: 'Escreva ou cole um texto primeiro.' }, 400);
  if (texto.length > MAX_CHARS) return json({ erro: `O texto é demasiado longo (máximo ${MAX_CHARS} caracteres).` }, 413);
  const tipo = ['carrossel', 'post'].includes(body.tipo) ? body.tipo : 'auto';
  const slides = Number.isInteger(body.slides) && body.slides >= 3 && body.slides <= 10 ? body.slides : null;

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, ...(env.ANTHROPIC_BASE_URL ? { baseURL: env.ANTHROPIC_BASE_URL } : {}) });

  let response;
  try {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default', // se o modelo recusar por engano, o pedido segue para o modelo de recurso
      system: SYSTEM_PROMPT,
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema: OUTPUT_SCHEMA },
      },
      messages: [{ role: 'user', content: pedidoDoUtilizador(texto, tipo, slides) }],
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return json({ erro: 'A chave da API configurada no site não é válida.' }, 500);
    } else if (error instanceof Anthropic.RateLimitError) {
      return json({ erro: 'A IA está ocupada neste momento. Tente de novo daqui a pouco.' }, 503);
    } else if (error instanceof Anthropic.BadRequestError) {
      console.error('Bad request:', error.message);
      return json({ erro: 'A IA não conseguiu processar este pedido.' }, 502);
    } else if (error instanceof Anthropic.APIError) {
      console.error(`API error ${error.status}:`, error.message);
      return json({ erro: 'A IA não respondeu. Tente de novo.' }, 502);
    }
    console.error(error);
    return json({ erro: 'Não foi possível contactar a IA. Tente de novo.' }, 502);
  }

  if (response.stop_reason === 'refusal') {
    return json({ erro: 'A IA não quis tratar este pedido. Experimente reformular o texto.' }, 422);
  }
  if (response.stop_reason === 'max_tokens') {
    return json({ erro: 'O conteúdo ficou demasiado longo. Experimente um texto mais curto ou menos slides.' }, 422);
  }
  const textBlock = response.content.find((b) => b.type === 'text');
  let resultado;
  try {
    resultado = JSON.parse(textBlock ? textBlock.text : '');
  } catch {
    return json({ erro: 'A resposta da IA veio incompleta. Tente de novo.' }, 502);
  }
  if (!Array.isArray(resultado.slides) || !resultado.slides.length) {
    return json({ erro: 'A IA não devolveu slides. Tente de novo.' }, 502);
  }
  return json(resultado);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/gerar') {
      if (request.method !== 'POST') return json({ erro: 'Use POST.' }, 405);
      return gerar(request, env);
    }
    if (url.pathname === '/api/estado') {
      return json({ ia: Boolean(env.ANTHROPIC_API_KEY), codigo: Boolean(env.CODIGO_ACESSO) });
    }
    // tudo o resto: ficheiros da plataforma
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Não encontrado', { status: 404 });
  },
};
