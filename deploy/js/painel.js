/* ============================================================================
   painel.js — View do Painel (dashboard)
   Calcula o resumo do mês selecionado, desenha os gráficos e lista as
   últimas transações.
   ============================================================================ */

import { obterTransacoes, obterCategoriaPorId } from "./estado.js";
import {
  formatarMoeda,
  formatarData,
  mesAtualChave,
  transacoesDoMes,
  calcularResumo,
  calcularVariacao,
  escaparHtml,
  corComTransparencia,
} from "./utilitarios.js";
import { desenharRosca, desenharBarras } from "./graficos.js";

/* Mês atualmente exibido no painel (padrão: mês atual) */
let mesSelecionado = mesAtualChave();

/* Cache dos elementos do DOM usados nesta view */
const el = {
  saldo: document.getElementById("resumoSaldo"),
  saldoVariacao: document.getElementById("resumoSaldoVariacao"),
  receitas: document.getElementById("resumoReceitas"),
  receitasVariacao: document.getElementById("resumoReceitasVariacao"),
  despesas: document.getElementById("resumoDespesas"),
  despesasVariacao: document.getElementById("resumoDespesasVariacao"),
  taxa: document.getElementById("resumoTaxa"),
  taxaTexto: document.getElementById("resumoTaxaTexto"),
  roscaTotal: document.getElementById("roscaTotal"),
  legendaRosca: document.getElementById("legendaRosca"),
  canvasRosca: document.getElementById("canvasRosca"),
  canvasBarras: document.getElementById("canvasBarras"),
  ultimas: document.getElementById("ultimasTransacoes"),
};

// Define o mês exibido e redesenha o painel
export function definirMes(chaveMes) {
  mesSelecionado = chaveMes;
}

// Calcula a chave do mês anterior a um "AAAA-MM"
function mesAnterior(chaveMes) {
  const [ano, mes] = chaveMes.split("-").map(Number);
  const data = new Date(ano, mes - 2, 1);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
}

// Cria o texto/estilo de variação em relação ao mês anterior
function textoVariacao(atual, anterior, quandoAltoMelhor = true) {
  if (anterior === 0 && atual === 0) return { texto: "Sem dados no mês anterior", classe: "" };
  const percentual = calcularVariacao(atual, anterior);
  const seta = percentual >= 0 ? "↑" : "↓";
  const bom = quantoAltoMelhor(percentual >= 0, quandoAltoMelhor);
  return {
    texto: `${seta} ${Math.abs(percentual).toFixed(1).replace(".", ",")}% vs mês anterior`,
    classe: bom ? "is-alta" : "is-baixa",
  };
}

// Decide se a variação é "boa" (verde) ou "ruim" (vermelha)
function quantoAltoMelhor(subiu, quandoAltoMelhor) {
  return subiu === quandoAltoMelhor;
}

// Renderiza todo o painel
export function renderizar() {
  const transacoes = obterTransacoes();

  /* ---- Cartões de resumo ---- */
  const acumulado = calcularResumo(transacoes); // total de todos os tempos
  const doMes = calcularResumo(transacoesDoMes(transacoes, mesSelecionado));
  const doMesAnterior = calcularResumo(transacoesDoMes(transacoes, mesAnterior(mesSelecionado)));

  el.saldo.textContent = formatarMoeda(acumulado.saldo);
  // Variação do saldo: resultado líquido (receitas - despesas) do mês selecionado
  const liquidoMes = doMes.saldo;
  el.saldoVariacao.textContent =
    liquidoMes >= 0
      ? `+${formatarMoeda(liquidoMes)} neste mês`
      : `${formatarMoeda(liquidoMes)} neste mês`;
  el.saldoVariacao.className = `variacao ${liquidoMes >= 0 ? "is-alta" : "is-baixa"}`;

  el.receitas.textContent = formatarMoeda(doMes.receitas);
  aplicarVariacao(el.receitasVariacao, textoVariacao(doMes.receitas, doMesAnterior.receitas, true));

  el.despesas.textContent = formatarMoeda(doMes.despesas);
  aplicarVariacao(el.despesasVariacao, textoVariacao(doMes.despesas, doMesAnterior.despesas, false));

  // Taxa de poupança = quanto do que entrou sobrou (em %)
  const taxa = doMes.receitas > 0 ? (doMes.saldo / doMes.receitas) * 100 : 0;
  el.taxa.textContent = `${taxa.toFixed(0)}%`;
  el.taxaTexto.textContent = "do que entrou, sobrou neste mês";

  /* ---- Gráfico de rosca: despesas por categoria ---- */
  const despesasMes = transacoesDoMes(transacoes, mesSelecionado).filter((t) => t.tipo === "despesa");
  const porCategoria = {};
  despesasMes.forEach((t) => {
    porCategoria[t.categoriaId] = (porCategoria[t.categoriaId] || 0) + t.valor;
  });

  const dadosRosca = Object.entries(porCategoria)
    .map(([categoriaId, valor]) => {
      const categoria = obterCategoriaPorId(categoriaId);
      return { nome: categoria.nome, icone: categoria.icone, valor, cor: categoria.cor };
    })
    .sort((a, b) => b.valor - a.valor);

  el.roscaTotal.textContent = formatarMoeda(doMes.despesas);
  desenharRosca(el.canvasRosca, dadosRosca);
  renderizarLegenda(dadosRosca, doMes.despesas);

  /* ---- Gráfico de barras: últimos 6 meses ---- */
  const meses = [];
  for (let i = 5; i >= 0; i--) {
    const [ano, mes] = mesSelecionado.split("-").map(Number);
    const data = new Date(ano, mes - 1 - i, 1);
    const chave = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
    const resumo = calcularResumo(transacoesDoMes(transacoes, chave));
    meses.push({ chaveMes: chave, receita: resumo.receitas, despesa: resumo.despesas });
  }
  desenharBarras(el.canvasBarras, meses);

  /* ---- Últimas transações ---- */
  renderizarUltimas(transacoes);
}

// Aplica o estilo e o texto de variação a um elemento
function aplicarVariacao(elemento, variacao) {
  elemento.textContent = variacao.texto;
  elemento.className = `variacao ${variacao.classe}`;
}

// Monta a legenda do gráfico de rosca
function renderizarLegenda(dados, total) {
  if (dados.length === 0) {
    el.legendaRosca.innerHTML = `<li class="estado-vazio"><span class="estado-vazio__emoji">🎉</span>Nenhuma despesa neste mês.</li>`;
    return;
  }
  el.legendaRosca.innerHTML = dados
    .map((d) => {
      const percentual = total > 0 ? (d.valor / total) * 100 : 0;
      return `
        <li class="legenda__item">
          <span class="legenda__cor" style="background:${d.cor}"></span>
          <span class="legenda__nome">${d.icone} ${escaparHtml(d.nome)} · ${percentual.toFixed(0)}%</span>
          <span class="legenda__valor">${formatarMoeda(d.valor)}</span>
        </li>`;
    })
    .join("");
}

// Monta a lista das 5 transações mais recentes
function renderizarUltimas(transacoes) {
  const recentes = [...transacoes]
    .sort((a, b) => (a.data < b.data ? 1 : -1))
    .slice(0, 5);

  if (recentes.length === 0) {
    el.ultimas.innerHTML = `<li class="estado-vazio"><span class="estado-vazio__emoji">🗒️</span>Nenhuma transação registrada ainda.</li>`;
    return;
  }

  el.ultimas.innerHTML = recentes
    .map((t) => {
      const categoria = obterCategoriaPorId(t.categoriaId);
      const ehReceita = t.tipo === "receita";
      const sinal = ehReceita ? "+" : "−";
      return `
        <li class="linha-transacao">
          <span class="linha-transacao__icone"
                style="background:${corComTransparencia(categoria.cor)};color:${categoria.cor}">
            ${categoria.icone}
          </span>
          <span class="linha-transacao__info">
            <span class="linha-transacao__nome">${escaparHtml(t.descricao)}</span>
            <span class="linha-transacao__meta">${escaparHtml(categoria.nome)} · ${formatarData(t.data)}</span>
          </span>
          <span class="valor-transacao valor-transacao--${ehReceita ? "receita" : "despesa"}">
            ${sinal} ${formatarMoeda(t.valor)}
          </span>
        </li>`;
    })
    .join("");
}
