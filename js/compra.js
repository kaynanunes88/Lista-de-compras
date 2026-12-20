// Tela principal: registrar uma compra (app.html).
(function () {
  'use strict';
  if (!window.db) return;

  const U = window.Utils;

  // Limites compatíveis com as colunas numeric do banco (quantidade 12,3 / valores 12,2).
  const MAX_QTD = 99999;
  const MAX_PRECO = 99999.99;
  const CAMPOS = ['produto', 'marca', 'quantidade', 'preco'];

  const form = document.getElementById('form-compra');
  const dataInput = document.getElementById('data-compra');
  const tbody = document.getElementById('itens-body');
  const template = document.getElementById('item-template');
  const totalEl = document.getElementById('total-geral');
  const contagemEl = document.getElementById('total-itens');
  const btnSalvar = document.getElementById('btn-salvar');
  const buscaInput = document.getElementById('busca-itens');
  const buscaLimpar = document.getElementById('btn-limpar-busca');
  const buscaStatus = document.getElementById('busca-status');

  let user = null;
  let salvando = false;
  let alterado = false; // há dados digitados ainda não salvos?

  // ---------- Linhas ----------

  function linhas() {
    return Array.from(tbody.querySelectorAll('.item-row'));
  }

  function campo(linha, nome) {
    return linha.querySelector('[data-field="' + nome + '"]');
  }

  function adicionarLinha(valores) {
    const linha = document.importNode(template.content, true).firstElementChild;
    if (valores) {
      CAMPOS.forEach(function (nome) {
        if (valores[nome] !== undefined) campo(linha, nome).value = valores[nome];
      });
    }
    tbody.appendChild(linha);
    atualizarLinha(linha);
    return linha;
  }

  function removerLinha(linha) {
    linha.remove();
    if (linhas().length === 0) {
      limparBusca(false);
      adicionarLinha(); // sempre mantém ao menos uma linha
    }
    aplicarBusca();
    atualizarTotais();
    alterado = true;
  }

  // ---------- Abrir / recolher (celular e tablet) ----------
  // No desktop a tabela mostra tudo, então a classe is-collapsed não tem efeito visual.

  function botaoToggle(linha) {
    return linha.querySelector('[data-action="toggle"]');
  }

  function colapsar(linha) {
    linha.classList.add('is-collapsed');
    botaoToggle(linha).setAttribute('aria-expanded', 'false');
  }

  function expandir(linha) {
    linha.classList.remove('is-collapsed');
    botaoToggle(linha).setAttribute('aria-expanded', 'true');
  }

  /** Abre um item e recolhe os demais (só um aberto por vez mantém a lista curta). */
  function abrirLinha(linha) {
    linhas().forEach(function (outra) {
      if (outra !== linha) colapsar(outra);
    });
    expandir(linha);
  }

  function mostrarLinha(linha) {
    linha.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function alternarLinha(linha) {
    if (linha.classList.contains('is-collapsed')) {
      abrirLinha(linha);
      mostrarLinha(linha);
    } else {
      colapsar(linha);
    }
  }

  // ---------- Cálculos e resumo ----------

  /** Recalcula e exibe o subtotal de uma linha (e atualiza a linha-resumo). */
  function atualizarLinha(linha) {
    const qtd = U.parseDecimal(campo(linha, 'quantidade').value);
    const preco = U.parseDecimal(campo(linha, 'preco').value);
    const valido = Number.isFinite(qtd) && Number.isFinite(preco);
    const subtotal = valido ? U.calcSubtotal(qtd, preco) : 0;

    linha.dataset.subtotal = String(subtotal);
    campo(linha, 'subtotal').textContent = U.formatBRL(subtotal);
    atualizarResumo(linha);
  }

  /** Texto da linha compacta: nome, "marca · qtd × preço" e subtotal. */
  function atualizarResumo(linha) {
    const produto = campo(linha, 'produto').value.trim();
    const marca = campo(linha, 'marca').value.trim();
    const qtd = U.parseDecimal(campo(linha, 'quantidade').value);
    const preco = U.parseDecimal(campo(linha, 'preco').value);

    const nomeEl = campo(linha, 'resumo-nome');
    nomeEl.textContent = produto || 'Novo item';
    nomeEl.classList.toggle('is-vazio', !produto);

    const partes = [];
    if (marca) partes.push(marca);
    if (Number.isFinite(qtd) && Number.isFinite(preco)) {
      partes.push(U.formatQtd(qtd) + ' × ' + U.formatBRL(preco));
    } else {
      partes.push('falta o preço');
    }
    campo(linha, 'resumo-detalhe').textContent = partes.join(' · ');
    campo(linha, 'resumo-subtotal').textContent = U.formatBRL(parseFloat(linha.dataset.subtotal || '0'));
  }

  /** Recalcula o total geral (somando em centavos para evitar erro de ponto flutuante). */
  function atualizarTotais() {
    let centavos = 0;
    let itens = 0;

    // Soma TODAS as linhas, inclusive as escondidas pela busca.
    linhas().forEach(function (linha) {
      centavos += Math.round(parseFloat(linha.dataset.subtotal || '0') * 100);
      if (campo(linha, 'produto').value.trim() || campo(linha, 'preco').value.trim()) itens++;
    });

    totalEl.textContent = U.formatBRL(centavos / 100);
    contagemEl.textContent = itens + (itens === 1 ? ' item' : ' itens');
  }

  // ---------- Busca ----------

  /** Minúsculas e sem acentos: "Feijão" casa com "feijao". */
  function normalizar(texto) {
    return String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  /** Esconde as linhas que não casam com o termo (todas as palavras digitadas precisam aparecer). */
  function aplicarBusca() {
    const termos = normalizar(buscaInput.value).split(/\s+/).filter(Boolean);
    const todas = linhas();
    let visiveis = 0;

    todas.forEach(function (linha) {
      const texto = normalizar(campo(linha, 'produto').value + ' ' + campo(linha, 'marca').value);
      const mostra = termos.every(function (t) { return texto.indexOf(t) !== -1; });
      linha.hidden = !mostra;
      if (mostra) visiveis++;
    });

    buscaLimpar.hidden = buscaInput.value === '';

    if (!termos.length) {
      buscaStatus.hidden = true;
      return;
    }
    buscaStatus.textContent = visiveis === 0
      ? 'Nenhum item encontrado.'
      : 'Mostrando ' + visiveis + ' de ' + todas.length + (todas.length === 1 ? ' item.' : ' itens.');
    buscaStatus.hidden = false;
  }

  function limparBusca(focar) {
    buscaInput.value = '';
    aplicarBusca();
    if (focar) buscaInput.focus();
  }

  // ---------- Validação visual ----------

  function marcarInvalido(el) {
    el.classList.add('is-invalid');
    el.setAttribute('aria-invalid', 'true');
  }

  function limparInvalido(el) {
    el.classList.remove('is-invalid');
    el.removeAttribute('aria-invalid');
  }

  /**
   * Lê as linhas preenchidas e valida.
   * Linhas totalmente vazias (sem produto e sem preço) são ignoradas.
   * Linhas escondidas pela busca ou recolhidas também são lidas.
   */
  function coletarItens() {
    const itens = [];
    let primeiroInvalido = null;

    linhas().forEach(function (linha) {
      const fProduto = campo(linha, 'produto');
      const fMarca = campo(linha, 'marca');
      const fQtd = campo(linha, 'quantidade');
      const fPreco = campo(linha, 'preco');

      const produto = fProduto.value.trim();
      const marca = fMarca.value.trim();
      const precoTexto = fPreco.value.trim();

      if (!produto && !precoTexto) return;

      const qtd = U.parseDecimal(fQtd.value);
      const preco = U.parseDecimal(precoTexto);
      const invalidos = [];

      if (!produto) invalidos.push(fProduto);
      if (!(Number.isFinite(qtd) && qtd > 0 && qtd <= MAX_QTD)) invalidos.push(fQtd);
      if (!(Number.isFinite(preco) && preco >= 0 && preco <= MAX_PRECO)) invalidos.push(fPreco);

      if (invalidos.length) {
        invalidos.forEach(marcarInvalido);
        if (!primeiroInvalido) primeiroInvalido = invalidos[0];
        return;
      }

      itens.push({
        produto: produto,
        marca: marca || null,
        quantidade: U.arredondarQtd(qtd),
        preco_unitario: U.arredondarMoeda(preco),
        subtotal: U.calcSubtotal(qtd, preco)
      });
    });

    return { itens: itens, primeiroInvalido: primeiroInvalido };
  }

  // ---------- Salvar ----------

  function definirSalvando(valor) {
    salvando = valor;
    btnSalvar.disabled = valor;
    btnSalvar.textContent = valor ? 'Salvando…' : 'Salvar compra';
  }

  function reiniciarFormulario() {
    tbody.replaceChildren();
    buscaInput.value = '';
    adicionarLinha();
    aplicarBusca();
    dataInput.value = U.hojeISO();
    atualizarTotais();
    alterado = false;
  }

  async function salvar(evento) {
    evento.preventDefault();
    if (salvando) return;

    form.querySelectorAll('.is-invalid').forEach(limparInvalido);
    limparInvalido(dataInput);

    if (!dataInput.value) {
      marcarInvalido(dataInput);
      U.showToast('Informe a data da compra.', 'error');
      dataInput.focus();
      return;
    }

    const resultado = coletarItens();
    if (resultado.primeiroInvalido) {
      // Mostra todos os itens com problema: tira o filtro da busca e abre os recolhidos.
      if (buscaInput.value) limparBusca(false);
      linhas().forEach(function (linha) {
        if (linha.querySelector('.is-invalid')) expandir(linha);
      });
      U.showToast('Corrija os campos destacados (produto, quantidade maior que zero e preço).', 'error', 5000);
      resultado.primeiroInvalido.focus();
      return;
    }
    if (resultado.itens.length === 0) {
      U.showToast('Adicione ao menos um item antes de salvar.', 'error');
      const primeiro = linhas()[0];
      if (primeiro) {
        if (buscaInput.value) limparBusca(false);
        abrirLinha(primeiro);
        campo(primeiro, 'produto').focus();
      }
      return;
    }

    // O banco calcula subtotais e total; enviamos só o que foi digitado.
    const itens = resultado.itens.map(function (it) {
      return {
        produto: it.produto,
        marca: it.marca,
        quantidade: it.quantidade,
        preco_unitario: it.preco_unitario
      };
    });

    definirSalvando(true);
    try {
      // Função salvar_compra (supabase/schema.sql): grava compra + itens de forma atômica.
      const r = await window.db.rpc('salvar_compra', {
        p_data_compra: dataInput.value,
        p_itens: itens
      });
      if (r.error) throw r.error;

      reiniciarFormulario();
      U.showToast('Compra salva com sucesso!', 'success');
    } catch (erro) {
      console.error(erro);
      U.showToast('Não foi possível salvar a compra. Verifique sua conexão e tente novamente.', 'error', 6000);
    } finally {
      definirSalvando(false);
    }
  }

  // ---------- Eventos ----------

  // Qualquer edição numa linha: recalcula subtotal/total e limpa o erro do campo.
  // (A busca não é reaplicada aqui, para a linha não sumir enquanto você a edita.)
  tbody.addEventListener('input', function (e) {
    const linha = e.target.closest('.item-row');
    if (!linha) return;
    limparInvalido(e.target);
    alterado = true;
    const nome = e.target.dataset.field;
    if (nome === 'quantidade' || nome === 'preco') atualizarLinha(linha);
    else atualizarResumo(linha);
    atualizarTotais();
  });

  // Ao sair do campo, normaliza a exibição (ex.: "3,5" → "3,50").
  tbody.addEventListener('focusout', function (e) {
    const nome = e.target.dataset && e.target.dataset.field;
    if (nome !== 'quantidade' && nome !== 'preco') return;
    const valor = U.parseDecimal(e.target.value);
    if (!Number.isFinite(valor)) return;
    e.target.value = nome === 'preco' ? U.formatPrecoInput(valor) : U.formatQtd(valor);
  });

  // Ao focar quantidade/preço, seleciona o conteúdo para digitar por cima.
  tbody.addEventListener('focusin', function (e) {
    const nome = e.target.dataset && e.target.dataset.field;
    if (nome === 'quantidade' || nome === 'preco') e.target.select();
  });

  tbody.addEventListener('click', function (e) {
    const remover = e.target.closest('[data-action="remove"]');
    if (remover) {
      removerLinha(remover.closest('.item-row'));
      return;
    }
    const alternar = e.target.closest('[data-action="toggle"]');
    if (alternar) alternarLinha(alternar.closest('.item-row'));
  });

  // Enter não envia o formulário: avança para o próximo campo (e cria nova linha no fim).
  tbody.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    const nome = e.target.dataset && e.target.dataset.field;
    const indice = CAMPOS.indexOf(nome);
    if (indice === -1) return;
    e.preventDefault();

    const linha = e.target.closest('.item-row');
    if (indice < CAMPOS.length - 1) {
      campo(linha, CAMPOS[indice + 1]).focus();
      return;
    }

    let proxima = linha.nextElementSibling;
    while (proxima && proxima.hidden) proxima = proxima.nextElementSibling; // pula as escondidas pela busca
    if (!proxima) {
      limparBusca(false);
      proxima = adicionarLinha();
    }
    abrirLinha(proxima);
    campo(proxima, 'produto').focus();
  });

  document.querySelectorAll('[data-action="add-item"]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      limparBusca(false); // o item novo precisa ficar visível
      const nova = adicionarLinha();
      abrirLinha(nova);
      campo(nova, 'produto').focus();
      mostrarLinha(nova);
    });
  });

  buscaInput.addEventListener('input', aplicarBusca);
  buscaInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault(); // Enter na busca não pode salvar a compra
      buscaInput.blur(); // fecha o teclado no celular
    } else if (e.key === 'Escape' && buscaInput.value) {
      e.preventDefault();
      limparBusca(false);
    }
  });
  buscaLimpar.addEventListener('click', function () {
    limparBusca(true);
  });

  dataInput.addEventListener('input', function () {
    limparInvalido(dataInput);
    alterado = true;
  });

  form.addEventListener('submit', salvar);

  // Avisa antes de sair da página com dados ainda não salvos.
  window.addEventListener('beforeunload', function (e) {
    if (alterado) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // ---------- Início ----------

  window.AppSession.iniciarPagina().then(function (usuario) {
    if (!usuario) return;
    user = usuario;
    reiniciarFormulario();
  });
})();
