/* ============================================================================
   faturas.js — View de Faturas de cartão
   Permite cadastrar faturas (valor, descrição e cartão), marcar como pagas e
   acompanhar quanto há para pagar no mês e quanto deve sobrar depois de tudo.
   ============================================================================ */

import {
  obterFaturas,
  obterTransacoes,
  adicionarFatura,
  atualizarFatura,
  removerFatura,
} from "./estado.js";
import {
  formatarMoeda,
  formatarData,
  obterChaveMes,
  mesAtualChave,
  transacoesDoMes,
  calcularResumo,
  escaparHtml,
  somar,
} from "./utilitarios.js";
import { exibirToast } from "./notificacoes.js";

/* Mês de referência exibido (padrão: mês atual). Definido pelo topo do app. */
let mesSelecionado = mesAtualChave();

/* ---- Elementos do DOM ---- */
const el = {
  total: document.getElementById("resumoFaturasTotal"),
  totalTexto: document.getElementById("resumoFaturasTotalTexto"),
  pago: document.getElementById("resumoFaturasPago"),
  pagoTexto: document.getElementById("resumoFaturasPagoTexto"),
  pendente: document.getElementById("resumoFaturasPendente"),
  pendenteTexto: document.getElementById("resumoFaturasPendenteTexto"),
  sobra: document.getElementById("resumoSobraMes"),
  sobraTexto: document.getElementById("resumoSobraMesTexto"),
  rotuloMes: document.getElementById("faturasMesRotulo"),
  listaPorCartao: document.getElementById("listaFaturasPorCartao"),
  resumoTexto: document.getElementById("resumoFaturasTexto"),
  grade: document.getElementById("gradeFaturas"),

  // Modal
  modal: document.getElementById("modalFatura"),
  form: document.getElementById("formFatura"),
  tituloModal: document.getElementById("tituloModalFatura"),
  campoId: document.getElementById("faturaId"),
  campoCartao: document.getElementById("faturaCartao"),
  campoDescricao: document.getElementById("faturaDescricao"),
  campoValor: document.getElementById("faturaValor"),
  campoVencimento: document.getElementById("faturaVencimento"),
  campoPago: document.getElementById("faturaPago"),
  listaCartoes: document.getElementById("listaCartoes"),
};

/* ------------------------------------------------------------ Utilidades */

// Texto curto do mês para o rótulo (ex.: "12/2026")
function rotuloMes(chaveMes) {
  const [ano, mes] = chaveMes.split("-");
  return `${mes}/${ano}`;
}

// Retorna as faturas cujo vencimento cai no mês informado
function faturasDoMes(faturas, chaveMes) {
  return faturas.filter((f) => f.vencimento && obterChaveMes(f.vencimento) === chaveMes);
}

// Lista os cartões distintos já cadastrados (para autocompletar o formulário)
function cartoesCadastrados() {
  return [...new Set(obterFaturas().map((f) => f.cartao).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "pt-BR")
  );
}

/* ------------------------------------------------------------ Mês exibido */

export function definirMes(chaveMes) {
  mesSelecionado = chaveMes;
}

/* ------------------------------------------------------------ Modal */

// Abre o modal para cadastrar uma nova fatura
export function abrirNova() {
  el.form.reset();
  el.campoId.value = "";
  el.campoPago.checked = false;
  el.tituloModal.textContent = "Nova fatura";
  abrirModal();
}

// Abre o modal preenchido para editar uma fatura existente
function abrirEdicao(id) {
  const fatura = obterFaturas().find((f) => f.id === id);
  if (!fatura) return;
  el.campoId.value = fatura.id;
  el.campoCartao.value = fatura.cartao || "";
  el.campoDescricao.value = fatura.descricao || "";
  el.campoValor.value = fatura.valor;
  el.campoVencimento.value = fatura.vencimento || "";
  el.campoPago.checked = Boolean(fatura.pago);
  el.tituloModal.textContent = "Editar fatura";
  abrirModal();
}

function abrirModal() {
  atualizarListaCartoes();
  el.modal.classList.add("is-aberto");
  el.campoCartao.focus();
}

function fecharModal() {
  el.modal.classList.remove("is-aberto");
}

// Alimenta o autocompletar de cartões com base nas faturas já cadastradas
function atualizarListaCartoes() {
  if (!el.listaCartoes) return;
  el.listaCartoes.innerHTML = cartoesCadastrados()
    .map((c) => `<option value="${escaparHtml(c)}"></option>`)
    .join("");
}

/* ------------------------------------------------------------ Render */

export function renderizar() {
  const todas = obterFaturas();
  const doMes = faturasDoMes(todas, mesSelecionado);

  /* ---- Totais das faturas ---- */
  const total = somar(doMes.map((f) => f.valor));
  const pago = somar(doMes.filter((f) => f.pago).map((f) => f.valor));
  const pendente = total - pago;

  el.total.textContent = formatarMoeda(total);
  el.totalTexto.textContent = `${doMes.length} fatura(s) em ${rotuloMes(mesSelecionado)}`;
  el.pago.textContent = formatarMoeda(pago);
  el.pagoTexto.textContent = `${doMes.filter((f) => f.pago).length} paga(s)`;
  el.pendente.textContent = formatarMoeda(pendente);
  el.pendenteTexto.textContent = `${doMes.filter((f) => !f.pago).length} em aberto`;
  el.rotuloMes.textContent = `Mês ${rotuloMes(mesSelecionado)}`;

  /* ---- Sobra estimada do mês ----
     Sobra = receitas do mês − despesas do mês − total das faturas do mês. */
  const resumoMes = calcularResumo(transacoesDoMes(obterTransacoes(), mesSelecionado));
  const sobra = resumoMes.receitas - resumoMes.despesas - total;
  el.sobra.textContent = formatarMoeda(sobra);
  el.sobra.className = `cartao__valor ${sobra >= 0 ? "cartao__valor--receita" : "cartao__valor--despesa"}`;
  el.sobraTexto.textContent = `${formatarMoeda(resumoMes.receitas)} receitas − ${formatarMoeda(
    resumoMes.despesas
  )} despesas − ${formatarMoeda(total)} faturas`;
  el.sobraTexto.className = "variacao";

  /* ---- Total por cartão ---- */
  renderizarPorCartao(doMes, total);

  /* ---- Lista de faturas ---- */
  renderizarLista(doMes);
}

// Monta o resumo agrupado por cartão
function renderizarPorCartao(doMes, total) {
  if (doMes.length === 0) {
    el.listaPorCartao.innerHTML = `<li class="estado-vazio"><span class="estado-vazio__emoji">💳</span>Nenhuma fatura neste mês.</li>`;
    return;
  }

  const porCartao = {};
  doMes.forEach((f) => {
    const nome = f.cartao || "Sem cartão";
    if (!porCartao[nome]) porCartao[nome] = { total: 0, pendente: 0 };
    porCartao[nome].total += f.valor;
    if (!f.pago) porCartao[nome].pendente += f.valor;
  });

  el.listaPorCartao.innerHTML = Object.entries(porCartao)
    .sort((a, b) => b[1].total - a[1].total)
    .map(([cartao, valores]) => {
      const percentual = total > 0 ? (valores.total / total) * 100 : 0;
      const pendenteTexto = valores.pendente > 0 ? `${formatarMoeda(valores.pendente)} a pagar` : "tudo pago";
      return `
        <li class="linha-fatura-cartao">
          <span class="linha-fatura-cartao__nome">💳 ${escaparHtml(cartao)} · ${percentual.toFixed(0)}%</span>
          <span class="linha-fatura-cartao__valores">
            <span class="linha-fatura-cartao__total">${formatarMoeda(valores.total)}</span>
            <span class="linha-fatura-cartao__pendente">${pendenteTexto}</span>
          </span>
        </li>`;
    })
    .join("");
}

// Monta os cartões de cada fatura do mês
function renderizarLista(doMes) {
  if (doMes.length === 0) {
    el.resumoTexto.textContent = "Cadastre suas faturas de cartão para acompanhar o mês.";
    el.grade.innerHTML = `
      <div class="estado-vazio">
        <span class="estado-vazio__emoji">💳</span>
        Nenhuma fatura em ${rotuloMes(mesSelecionado)}. Clique em "Nova fatura" para adicionar.
      </div>`;
    return;
  }

  const pendentes = doMes.filter((f) => !f.pago).length;
  el.resumoTexto.textContent =
    pendentes > 0
      ? `${pendentes} fatura(s) ainda a pagar em ${rotuloMes(mesSelecionado)}.`
      : `Todas as faturas de ${rotuloMes(mesSelecionado)} foram pagas.`;

  // Ordena por status (pendentes primeiro) e depois por vencimento
  const ordenadas = [...doMes].sort((a, b) => {
    if (Boolean(a.pago) !== Boolean(b.pago)) return a.pago ? 1 : -1;
    return (a.vencimento || "") < (b.vencimento || "") ? -1 : 1;
  });

  el.grade.innerHTML = ordenadas
    .map((f) => {
      const pago = Boolean(f.pago);
      return `
        <article class="cartao-fatura ${pago ? "is-paga" : ""}" data-id="${f.id}">
          <div class="cartao-fatura__topo">
            <span class="emblema-cartao">💳 ${escaparHtml(f.cartao || "Sem cartão")}</span>
            <span class="cartao-fatura__status ${pago ? "is-paga" : "is-pendente"}">
              ${pago ? "Paga" : "Pendente"}
            </span>
          </div>
          <h3 class="cartao-fatura__descricao">${escaparHtml(f.descricao || "Fatura")}</h3>
          <strong class="cartao-fatura__valor">${formatarMoeda(f.valor)}</strong>
          <p class="cartao-fatura__venc">Vence em ${formatarData(f.vencimento)}</p>
          <div class="cartao-fatura__acoes">
            <button class="botao-acao" data-acao="pagar" title="${pago ? "Marcar como pendente" : "Marcar como paga"}" aria-label="Alternar pagamento">
              <svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2Z"/></svg>
            </button>
            <button class="botao-acao" data-acao="editar" title="Editar" aria-label="Editar fatura">
              <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25ZM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z"/></svg>
            </button>
            <button class="botao-acao botao-acao--excluir" data-acao="excluir" title="Excluir" aria-label="Excluir fatura">
              <svg viewBox="0 0 24 24"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z"/></svg>
            </button>
          </div>
        </article>`;
    })
    .join("");
}

/* ------------------------------------------------------------ Eventos */

export function inicializar() {
  el.form.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const dados = {
      cartao: el.campoCartao.value.trim(),
      descricao: el.campoDescricao.value.trim(),
      valor: Number(el.campoValor.value),
      vencimento: el.campoVencimento.value,
      pago: el.campoPago.checked,
    };

    if (!dados.cartao || !dados.descricao || !(dados.valor > 0) || !dados.vencimento) {
      exibirToast("Preencha cartão, descrição, valor e vencimento.", "erro");
      return;
    }

    if (el.campoId.value) {
      atualizarFatura(el.campoId.value, dados);
      exibirToast("Fatura atualizada.", "sucesso");
    } else {
      adicionarFatura(dados);
      exibirToast("Fatura cadastrada.", "sucesso");
    }
    fecharModal();
  });

  el.modal.querySelectorAll("[data-fechar-modal]").forEach((botao) => {
    botao.addEventListener("click", fecharModal);
  });

  // Ações dos cartões (pagar/editar/excluir) via delegação de evento
  el.grade.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-acao]");
    if (!botao) return;
    const id = botao.closest("[data-id]").dataset.id;
    const fatura = obterFaturas().find((f) => f.id === id);
    if (!fatura) return;

    if (botao.dataset.acao === "editar") {
      abrirEdicao(id);
    } else if (botao.dataset.acao === "pagar") {
      atualizarFatura(id, { pago: !fatura.pago });
      exibirToast(fatura.pago ? "Fatura marcada como pendente." : "Fatura marcada como paga.", "sucesso");
    } else if (botao.dataset.acao === "excluir") {
      if (confirm(`Excluir a fatura "${fatura.descricao}"?`)) {
        removerFatura(id);
        exibirToast("Fatura excluída.", "sucesso");
      }
    }
  });
}
