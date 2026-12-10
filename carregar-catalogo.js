'use strict';

async function carregarCatalogo() {
 const status = document.getElementById('matching');
 status.textContent = 'Carregando o catálogo de telegramas…';
 try {
  const resposta = await fetch('catalogo.bin');
  if (!resposta.ok || !resposta.body) throw new Error('Catálogo indisponível.');
  const descompactado = resposta.body.pipeThrough(new DecompressionStream('gzip'));
  window.ACERVO = await new Response(descompactado).json();
  const app = document.createElement('script');
  app.src = 'app.js';
  app.onerror = () => { status.textContent = 'Não foi possível abrir a busca. Recarregue a página.'; };
  document.head.append(app);
 } catch {
  status.textContent = 'Não foi possível carregar o catálogo. Recarregue a página.';
 }
}

carregarCatalogo();
