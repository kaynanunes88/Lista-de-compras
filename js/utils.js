// Funções utilitárias compartilhadas (formatação, números, datas, toast).
(function () {
  'use strict';

  const fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmtQtd = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3, useGrouping: false });
  const fmtPreco = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false
  });

  /** Formata número como moeda: 1234.5 → "R$ 1.234,50". */
  function formatBRL(valor) {
    return fmtBRL.format(Number.isFinite(valor) ? valor : 0);
  }

  /** Quantidade para exibição (até 3 casas, sem zeros à direita): 1.5 → "1,5". */
  function formatQtd(valor) {
    return fmtQtd.format(Number.isFinite(valor) ? valor : 0);
  }

  /** Preço para campo de edição: 3.5 → "3,50". */
  function formatPrecoInput(valor) {
    return fmtPreco.format(valor);
  }

  /**
   * Converte texto digitado em número.
   *  - Vazio            → null
   *  - Inválido/negativo → NaN
   *  - Aceita "1,5", "1.5", "1.234,56" e "R$ 3,90".
   *    Com vírgula, os pontos são separadores de milhar; sem vírgula, o ponto é decimal.
   */
  function parseDecimal(texto) {
    if (texto === null || texto === undefined) return null;
    let s = String(texto).replace(/R\$/gi, '').replace(/\s/g, '');
    if (s === '') return null;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }

  function arredondarMoeda(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function arredondarQtd(n) {
    return Math.round((n + Number.EPSILON) * 1000) / 1000;
  }

  /** Subtotal de um item: quantidade (3 casas) × preço (2 casas), arredondado em centavos. */
  function calcSubtotal(qtd, preco) {
    return arredondarMoeda(arredondarQtd(qtd) * arredondarMoeda(preco));
  }

  // ---------- Datas (sempre no fuso local, sem passar por UTC) ----------

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  /** Data de hoje no formato AAAA-MM-DD (fuso local). */
  function hojeISO() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function dataDeISO(iso) {
    const p = String(iso).split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  /** "2026-12-20" → "20/12/2026". */
  function formatDataBR(iso) {
    return dataDeISO(iso).toLocaleDateString('pt-BR');
  }

  /** "2026-12-20" → "domingo". */
  function diaDaSemana(iso) {
    return dataDeISO(iso).toLocaleDateString('pt-BR', { weekday: 'long' });
  }

  /** "2026-12-20" → "Dezembro de 2026". */
  function rotuloMes(iso) {
    const s = dataDeISO(iso).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // ---------- Toast ----------

  let toastTimer = null;

  /** Mostra uma mensagem rápida. tipo: 'info' | 'success' | 'error'. */
  function showToast(mensagem, tipo, duracaoMs) {
    const el = document.getElementById('toast');
    if (!el) return;
    clearTimeout(toastTimer);
    el.textContent = mensagem;
    el.className = 'toast toast-' + (tipo || 'info');
    el.hidden = false;
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, duracaoMs || 4000);
  }

  window.Utils = {
    formatBRL: formatBRL,
    formatQtd: formatQtd,
    formatPrecoInput: formatPrecoInput,
    parseDecimal: parseDecimal,
    arredondarMoeda: arredondarMoeda,
    arredondarQtd: arredondarQtd,
    calcSubtotal: calcSubtotal,
    hojeISO: hojeISO,
    formatDataBR: formatDataBR,
    diaDaSemana: diaDaSemana,
    rotuloMes: rotuloMes,
    showToast: showToast
  };
})();
