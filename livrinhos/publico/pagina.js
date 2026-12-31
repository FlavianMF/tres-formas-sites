// Conta visitas e cliques em "Baixar", sem identificar ninguém. O livrinho baixa mesmo se isto falhar.
const rede = new URLSearchParams(location.search).get('de') ?? '';
const conta = (tipo, livrinho) => { try { navigator.sendBeacon('/conta', JSON.stringify({ tipo, livrinho, rede })); } catch {} };
conta('visita');
document.querySelectorAll('[data-livrinho]').forEach((a) => a.addEventListener('click', () => {
  conta('download', a.dataset.livrinho);
  // dentro do Instagram e do TikTok o PDF pode não abrir; a dica aparece só ali
  if (/Instagram|TikTok|musical_ly|BytedanceWebview/i.test(navigator.userAgent)) document.getElementById('dica').hidden = false;
}));
