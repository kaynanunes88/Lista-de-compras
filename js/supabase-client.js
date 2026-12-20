// Cria o cliente do Supabase e o expõe como `window.db`.
// (Não usamos o nome `supabase` para não colidir com o global da biblioteca.)
(function () {
  'use strict';

  function mostrarAviso(msg) {
    const exibir = function () {
      const aviso = document.createElement('div');
      aviso.className = 'alert alert-error config-banner';
      aviso.setAttribute('role', 'alert');
      aviso.textContent = msg;
      document.body.prepend(aviso);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', exibir);
    } else {
      exibir();
    }
  }

  const cfg = window.APP_CONFIG || {};
  const url = cfg.SUPABASE_URL || '';
  const key = cfg.SUPABASE_ANON_KEY || '';
  const configurado = url && key && !/SEU-PROJETO|SUA-CHAVE/.test(url + key);

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    window.db = null;
    mostrarAviso('Não foi possível carregar a biblioteca do Supabase. Verifique sua conexão com a internet.');
    return;
  }

  if (!configurado) {
    window.db = null;
    mostrarAviso('Configure SUPABASE_URL e SUPABASE_ANON_KEY no arquivo js/config.js.');
    return;
  }

  window.db = window.supabase.createClient(url, key);
})();
