// Histórico de compras (historico.html).
(function () {
  'use strict';
  if (!window.db) return;

  const U = window.Utils;
  const TAMANHO_PAGINA = 30;

  const listaEl = document.getElementById('lista-historico');
  const carregandoEl = document.getElementById('estado-carregando');
  const erroEl = document.getElementById('estado-erro');
  const erroTextoEl = document.getElementById('erro-texto');
  const vazioEl = document.getElementById('estado-vazio');
  const vazioTextoEl = document.getElementById('vazio-texto');
  const btnMais = document.getElementById('btn-mais');
  const btnRetry = document.getElementById('btn-retry');
  const filtroMes = document.getElementById('filtro-mes');
  const btnLimpar = document.getElementById('btn-limpar-filtro');

  let offset = 0;
  let carregando = false;
  let idRequisicao = 0; // descarta respostas de buscas antigas (ex.: troca rápida de filtro)
  const grupos = new Map(); // "AAAA-MM" → { section, ul }

  /** Cria um elemento com classe e texto (sempre via textContent, nunca innerHTML). */
  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }

  // ---------- Listagem ----------

  function obterGrupo(dataISO) {
    const chave = dataISO.slice(0, 7);
    let grupo = grupos.get(chave);
    if (!grupo) {
      const section = el('section', 'mes-grupo');
      const titulo = el('h2', 'mes-titulo', U.rotuloMes(dataISO));
      const ul = el('ul', 'compras-lista');
      section.append(titulo, ul);
      listaEl.appendChild(section);
      grupo = { chave: chave, section: section, ul: ul };
      grupos.set(chave, grupo);
    }
    return grupo;
  }

  function renderizarCompra(compra) {
    const grupo = obterGrupo(compra.data_compra);
    const qtdItens = (compra.itens_compra && compra.itens_compra[0] && compra.itens_compra[0].count) || 0;

    const li = el('li', 'compra');
    const painelId = 'detalhes-' + compra.id;

    const botao = el('button', 'compra-resumo');
    botao.type = 'button';
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-controls', painelId);

    const dataBox = el('span', 'compra-data');
    dataBox.append(U.formatDataBR(compra.data_compra), ' ', el('small', 'compra-dia', U.diaDaSemana(compra.data_compra)));

    botao.append(
      dataBox,
      el('span', 'compra-qtd', qtdItens + (qtdItens === 1 ? ' item' : ' itens')),
      el('span', 'compra-total', U.formatBRL(Number(compra.total))),
      el('span', 'chevron')
    );
    botao.lastChild.setAttribute('aria-hidden', 'true');

    const painel = el('div', 'compra-detalhes');
    painel.id = painelId;
    painel.hidden = true;

    botao.addEventListener('click', function () {
      const aberto = botao.getAttribute('aria-expanded') === 'true';
      botao.setAttribute('aria-expanded', String(!aberto));
      painel.hidden = aberto;
      if (!aberto && !painel.dataset.carregado) carregarDetalhes(compra, painel, li, grupo);
    });

    li.append(botao, painel);
    grupo.ul.appendChild(li);
  }

  async function carregarDetalhes(compra, painel, li, grupo) {
    painel.replaceChildren(el('p', 'muted', 'Carregando itens…'));

    try {
      const r = await window.db
        .from('itens_compra')
        .select('id, produto, marca, quantidade, preco_unitario, subtotal, ordem')
        .eq('compra_id', compra.id)
        .order('ordem', { ascending: true });
      if (r.error) throw r.error;

      painel.dataset.carregado = '1';
      painel.replaceChildren(montarDetalhes(compra, r.data || [], li, grupo));
    } catch (erro) {
      console.error(erro);
      painel.replaceChildren(
        el('p', 'alert alert-error', 'Não foi possível carregar os itens. Feche e abra novamente para tentar de novo.')
      );
    }
  }

  function montarDetalhes(compra, itens, li, grupo) {
    const wrap = el('div', 'detalhes-conteudo');

    if (itens.length === 0) {
      wrap.appendChild(el('p', 'muted', 'Esta compra não possui itens.'));
    } else {
      const tabela = el('table', 'tabela-itens tabela-responsiva tabela-leitura');

      const cab = el('tr');
      [['Produto', ''], ['Marca', ''], ['Qtd.', 'col-num'], ['Preço unit.', 'col-num'], ['Subtotal', 'col-num']].forEach(function (c) {
        const th = el('th', c[1], c[0]);
        th.scope = 'col';
        cab.appendChild(th);
      });
      tabela.appendChild(el('thead')).appendChild(cab);

      const corpo = el('tbody');
      itens.forEach(function (it) {
        const tr = el('tr');
        const celulas = [
          ['Produto', '', it.produto],
          ['Marca', '', it.marca || '—'],
          ['Qtd.', 'col-num', U.formatQtd(Number(it.quantidade))],
          ['Preço unit.', 'col-num', U.formatBRL(Number(it.preco_unitario))],
          ['Subtotal', 'col-num', U.formatBRL(Number(it.subtotal))]
        ];
        celulas.forEach(function (c) {
          const td = el('td', c[1], c[2]);
          td.dataset.label = c[0];
          tr.appendChild(td);
        });
        corpo.appendChild(tr);
      });
      tabela.appendChild(corpo);

      const tabelaWrap = el('div', 'table-wrap');
      tabelaWrap.appendChild(tabela);
      wrap.appendChild(tabelaWrap);
    }

    const rodape = el('div', 'detalhes-rodape');
    const total = el('p', 'detalhe-total');
    total.append('Total da compra: ', el('strong', '', U.formatBRL(Number(compra.total))));

    const btnExcluir = el('button', 'btn btn-danger btn-sm', 'Excluir compra');
    btnExcluir.type = 'button';
    btnExcluir.addEventListener('click', function () {
      excluirCompra(compra, btnExcluir, li, grupo);
    });

    rodape.append(total, btnExcluir);
    wrap.appendChild(rodape);
    return wrap;
  }

  // ---------- Exclusão ----------

  async function excluirCompra(compra, botao, li, grupo) {
    const quando = U.formatDataBR(compra.data_compra);
    if (!window.confirm('Excluir a compra de ' + quando + '? Esta ação não pode ser desfeita.')) return;

    botao.disabled = true;
    try {
      // Os itens são removidos junto (ON DELETE CASCADE no banco).
      const r = await window.db.from('compras').delete().eq('id', compra.id);
      if (r.error) throw r.error;

      li.remove();
      offset = Math.max(0, offset - 1);

      if (!grupo.ul.children.length) {
        grupo.section.remove();
        grupos.delete(grupo.chave);
      }
      U.showToast('Compra excluída.', 'success');

      if (!listaEl.children.length) {
        if (!btnMais.hidden) carregar(false);
        else mostrarVazio();
      }
    } catch (erro) {
      console.error(erro);
      botao.disabled = false;
      U.showToast('Não foi possível excluir a compra. Tente novamente.', 'error');
    }
  }

  // ---------- Carregamento ----------

  function mostrarVazio() {
    vazioTextoEl.textContent = filtroMes.value
      ? 'Nenhuma compra encontrada neste mês.'
      : 'Você ainda não salvou nenhuma compra.';
    vazioEl.hidden = false;
  }

  async function carregar(reiniciar) {
    if (carregando && !reiniciar) return;

    if (reiniciar) {
      idRequisicao++;
      offset = 0;
      grupos.clear();
      listaEl.replaceChildren();
      vazioEl.hidden = true;
      btnMais.hidden = true;
    }
    erroEl.hidden = true;

    const meuId = idRequisicao;
    carregando = true;
    carregandoEl.hidden = false;

    try {
      let consulta = window.db
        .from('compras')
        .select('id, data_compra, total, itens_compra(count)')
        .order('data_compra', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(offset, offset + TAMANHO_PAGINA - 1);

      const mes = filtroMes.value; // "AAAA-MM"
      if (mes) {
        const partes = mes.split('-').map(Number);
        const ultimoDia = new Date(partes[0], partes[1], 0).getDate();
        consulta = consulta
          .gte('data_compra', mes + '-01')
          .lte('data_compra', mes + '-' + String(ultimoDia).padStart(2, '0'));
      }

      const r = await consulta;
      if (meuId !== idRequisicao) return; // chegou depois de uma busca mais nova
      if (r.error) throw r.error;

      const compras = r.data || [];
      compras.forEach(renderizarCompra);
      offset += compras.length;

      btnMais.hidden = compras.length < TAMANHO_PAGINA;
      if (offset === 0) mostrarVazio();
    } catch (erro) {
      if (meuId !== idRequisicao) return;
      console.error(erro);
      erroTextoEl.textContent = 'Não foi possível carregar o histórico. Verifique sua conexão.';
      erroEl.hidden = false;
    } finally {
      if (meuId === idRequisicao) {
        carregando = false;
        carregandoEl.hidden = true;
      }
    }
  }

  // ---------- Eventos ----------

  filtroMes.addEventListener('change', function () { carregar(true); });
  btnLimpar.addEventListener('click', function () {
    if (!filtroMes.value) return;
    filtroMes.value = '';
    carregar(true);
  });
  btnMais.addEventListener('click', function () { carregar(false); });
  btnRetry.addEventListener('click', function () { carregar(false); });

  window.AppSession.iniciarPagina().then(function (usuario) {
    if (usuario) carregar(true);
  });
})();
