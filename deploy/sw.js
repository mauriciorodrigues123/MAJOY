/* ============================================================================
   sw.js — Service Worker (funcionamento offline)
   Guarda todos os arquivos do app no cache do aparelho. Depois do primeiro
   carregamento, o app abre e funciona sem internet (cache-first).
   ============================================================================ */

/* Nome do cache. Se você mudar arquivos e quiser forçar atualização,
   troque a versão (ex.: "majoy-v2"). */
const CACHE = "majoy-v1";

/* Lista de tudo o que precisa ficar disponível offline */
const ARQUIVOS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.svg",

  "./css/variaveis.css",
  "./css/base.css",
  "./css/layout.css",
  "./css/componentes.css",
  "./css/fontes.css",

  "./js/app.js",
  "./js/auth.js",
  "./js/estado.js",
  "./js/utilitarios.js",
  "./js/graficos.js",
  "./js/painel.js",
  "./js/transacoes.js",
  "./js/metas.js",
  "./js/categorias.js",
  "./js/notificacoes.js",

  "./icons/icone-192.png",
  "./icons/icone-512.png",
  "./icons/maskable-512.png",

  "./fonts/sora-latin-400-normal.woff2",
  "./fonts/sora-latin-500-normal.woff2",
  "./fonts/sora-latin-600-normal.woff2",
  "./fonts/sora-latin-700-normal.woff2",
  "./fonts/sora-latin-800-normal.woff2",
  "./fonts/manrope-latin-400-normal.woff2",
  "./fonts/manrope-latin-500-normal.woff2",
  "./fonts/manrope-latin-600-normal.woff2",
  "./fonts/manrope-latin-700-normal.woff2",
  "./fonts/manrope-latin-800-normal.woff2",
];

/* Instalação: baixa e guarda tudo no cache */
self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ARQUIVOS))
      .then(() => self.skipWaiting())
  );
});

/* Ativação: remove caches de versões antigas */
self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(chaves.filter((c) => c !== CACHE).map((c) => caches.delete(c)))
      )
      .then(() => self.clients.claim())
  );
});

/* Busca: responde do cache primeiro; se não tiver, vai para a rede */
self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;

  evento.respondWith(
    caches.match(pedido).then((respostaEmCache) => {
      if (respostaEmCache) return respostaEmCache;

      return fetch(pedido)
        .then((resposta) => {
          // Guarda no cache os recursos do próprio site
          if (
            resposta &&
            resposta.status === 200 &&
            new URL(pedido.url).origin === self.location.origin
          ) {
            const copia = resposta.clone();
            caches.open(CACHE).then((cache) => cache.put(pedido, copia));
          }
          return resposta;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});
