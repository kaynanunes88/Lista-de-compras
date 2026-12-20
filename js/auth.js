// Tela de login / criação de conta (index.html).
(function () {
  'use strict';

  const MIN_SENHA = 8;

  const form = document.getElementById('form-auth');
  const emailEl = document.getElementById('email');
  const senhaEl = document.getElementById('senha');
  const senha2El = document.getElementById('senha2');
  const campoConfirma = document.getElementById('campo-confirma');
  const senhaDica = document.getElementById('senha-dica');
  const msgEl = document.getElementById('auth-msg');
  const btnAuth = document.getElementById('btn-auth');
  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');

  let modo = 'login'; // 'login' | 'signup'
  let enviando = false;

  function mostrarMensagem(texto, tipo) {
    msgEl.textContent = texto;
    msgEl.className = 'alert alert-' + (tipo || 'error');
    msgEl.hidden = false;
  }

  function limparMensagem() {
    msgEl.hidden = true;
    msgEl.textContent = '';
  }

  function definirModo(novoModo) {
    modo = novoModo;
    const login = modo === 'login';

    tabLogin.classList.toggle('is-active', login);
    tabSignup.classList.toggle('is-active', !login);
    tabLogin.setAttribute('aria-pressed', String(login));
    tabSignup.setAttribute('aria-pressed', String(!login));

    campoConfirma.hidden = login;
    senhaDica.hidden = login;
    senhaEl.setAttribute('autocomplete', login ? 'current-password' : 'new-password');
    btnAuth.textContent = login ? 'Entrar' : 'Criar conta';

    senha2El.value = '';
    limparMensagem();
  }

  function traduzirErro(error) {
    const codigo = (error && error.code) || '';
    const texto = ((error && error.message) || '').toLowerCase();

    if (codigo === 'invalid_credentials' || texto.includes('invalid login credentials')) {
      return 'E-mail ou senha incorretos.';
    }
    if (codigo === 'email_not_confirmed' || texto.includes('email not confirmed')) {
      return 'Confirme seu e-mail antes de entrar. Procure a mensagem de confirmação na sua caixa de entrada.';
    }
    if (codigo === 'user_already_exists' || texto.includes('already registered')) {
      return 'Este e-mail já está cadastrado. Tente entrar.';
    }
    if (codigo === 'weak_password' || texto.includes('password should be')) {
      return 'Senha muito fraca. Use pelo menos ' + MIN_SENHA + ' caracteres.';
    }
    if (codigo === 'over_request_rate_limit' || codigo === 'over_email_send_rate_limit' || texto.includes('rate limit')) {
      return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.';
    }
    if (texto.includes('failed to fetch') || texto.includes('network')) {
      return 'Sem conexão com o servidor. Verifique sua internet.';
    }
    return 'Não foi possível concluir. Tente novamente.';
  }

  function definirEnviando(valor) {
    enviando = valor;
    btnAuth.disabled = valor;
    if (valor) {
      btnAuth.textContent = modo === 'login' ? 'Entrando…' : 'Criando conta…';
    } else {
      btnAuth.textContent = modo === 'login' ? 'Entrar' : 'Criar conta';
    }
  }

  async function enviar(evento) {
    evento.preventDefault();
    if (enviando) return;
    limparMensagem();

    if (!window.db) {
      mostrarMensagem('O Supabase ainda não está configurado. Preencha SUPABASE_URL e SUPABASE_ANON_KEY em js/config.js.');
      return;
    }

    const email = emailEl.value.trim();
    const senha = senhaEl.value;

    if (!email || !emailEl.checkValidity()) {
      mostrarMensagem('Informe um e-mail válido.');
      emailEl.focus();
      return;
    }
    if (!senha) {
      mostrarMensagem('Informe a senha.');
      senhaEl.focus();
      return;
    }
    if (modo === 'signup') {
      if (senha.length < MIN_SENHA) {
        mostrarMensagem('A senha deve ter pelo menos ' + MIN_SENHA + ' caracteres.');
        senhaEl.focus();
        return;
      }
      if (senha !== senha2El.value) {
        mostrarMensagem('As senhas não coincidem.');
        senha2El.focus();
        return;
      }
    }

    definirEnviando(true);
    try {
      if (modo === 'login') {
        const r = await window.db.auth.signInWithPassword({ email: email, password: senha });
        if (r.error) throw r.error;
        window.location.replace('app.html');
        return;
      }

      const opcoes = {};
      if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        // O endereço precisa estar em Authentication → URL Configuration → Redirect URLs.
        opcoes.emailRedirectTo = new URL('index.html', window.location.href).href;
      }
      const r = await window.db.auth.signUp({ email: email, password: senha, options: opcoes });
      if (r.error) throw r.error;

      if (r.data && r.data.session) {
        // Confirmação de e-mail desativada no projeto: já entra logado.
        window.location.replace('app.html');
        return;
      }

      definirModo('login'); // limpa mensagens, então a confirmação vem depois
      mostrarMensagem(
        'Conta criada! Enviamos um link de confirmação para ' + email + '. Confirme o e-mail e depois faça login.',
        'success'
      );
      senhaEl.value = '';
    } catch (erro) {
      console.error(erro);
      mostrarMensagem(traduzirErro(erro));
    } finally {
      definirEnviando(false);
    }
  }

  tabLogin.addEventListener('click', function () { definirModo('login'); });
  tabSignup.addEventListener('click', function () { definirModo('signup'); });
  form.addEventListener('submit', enviar);

  // Quem já está logado vai direto para a lista.
  if (window.db) {
    window.db.auth.getSession().then(function (r) {
      if (r.data && r.data.session) window.location.replace('app.html');
    });
  }
})();
