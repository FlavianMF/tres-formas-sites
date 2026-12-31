// Só chega aqui o que não é arquivo de publico/: a contagem e os endereços dos QR codes.
import dados from '../desenhos.json';
const REDES = ['instagram', 'tiktok', 'youtube', 'teste'];     // teste: visitas do próprio canal, fora da leitura
const ROBO = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|curl|wget|python/i;
const achar = (id) => dados.desenhos.find((d) => d.id === id);
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());   // AAAA-MM-DD
const vazio = (status) => new Response(null, { status });

async function conta(pedido, env, url) {
  if (pedido.method !== 'POST') return vazio(405);
  if (pedido.headers.get('origin') !== url.origin) return vazio(403);
  if (ROBO.test(pedido.headers.get('user-agent') ?? '')) return vazio(204);
  const texto = await pedido.text(); if (texto.length > 200) return vazio(400);
  let c; try { c = JSON.parse(texto); } catch { return vazio(400); }
  const livrinho = c?.tipo === 'visita' ? '' : c?.tipo === 'download' && achar(c.livrinho) ? c.livrinho : null; if (livrinho === null) return vazio(400);
  await env.BANCO.prepare('INSERT INTO contagem VALUES (?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET total = total + 1').bind(hoje(), c.tipo, livrinho, REDES.includes(c.rede) ? c.rede : 'direto').run();
  return vazio(204);
}

export default {
  async fetch(pedido, env) {
    const url = new URL(pedido.url), qr = url.pathname.match(/^\/v\/([a-z0-9-]+)\/?$/);
    if (url.pathname === '/conta') return conta(pedido, env, url).catch(() => vazio(503));
    // endereço impresso no papel: nunca pode deixar de funcionar. Sem vídeo publicado, leva à página
    if (qr) return new Response(null, { status: 302, headers: { location: achar(qr[1])?.video ?? '/', 'cache-control': 'no-store' } });
    return new Response(null, { status: 302, headers: { location: '/', 'cache-control': 'no-store' } });
  },
};
