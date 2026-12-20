// Proteção das páginas privadas (app.html e historico.html) e logout.
(function () {
  'use strict';

  function irParaLogin() {
    window.location.replace('index.html');
  }

  /** Retorna o usuário logado ou redireciona para o login. */
  async function exigirLogin() {
    if (!window.db) return null;

    const resultado = await window.db.auth.getSession();
    const sessao = resultado.data && resultado.data.session;
    if (resultado.error || !sessao) {
      irParaLogin();
      return null;
    }

    // Se a sessão terminar (logout em outra aba, token inválido...), volta ao login.
    window.db.auth.onAuthStateChange(function (evento) {
      if (evento === 'SIGNED_OUT') irParaLogin();
    });

    return sessao.user;
  }

  async function sair() {
    if (window.db) await window.db.auth.signOut();
    irParaLogin();
  }

  /**
   * Inicialização comum às páginas privadas:
   * valida o login, preenche o cabeçalho e libera o conteúdo.
   */
  async function iniciarPagina() {
    const user = await exigirLogin();
    if (!user) return null;

    const emailEl = document.getElementById('user-email');
    if (emailEl) emailEl.textContent = user.email || '';

    const btnSair = document.getElementById('btn-logout');
    if (btnSair) btnSair.addEventListener('click', sair);

    const main = document.getElementById('app-main');
    if (main) main.hidden = false;

    return user;
  }

  window.AppSession = { iniciarPagina: iniciarPagina, sair: sair };
})();
