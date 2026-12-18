/* ============================================================================
   utilitarios.js — Funções auxiliares puras (formatação, datas, cálculos)
   Mantidas sem estado para serem fáceis de testar e reutilizar.
   ============================================================================ */

/* ---------- Formatação ---------- */

// Formata um número como moeda brasileira (R$ 1.234,56)
export function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor) || 0);
}

// Formata uma data ISO (AAAA-MM-DD) para o padrão brasileiro (DD/MM/AAAA)
export function formatarData(iso) {
  if (!iso) return "—";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

// Retorna a chave do mês no formato "AAAA-MM" a partir de uma data ISO ou Date
export function obterChaveMes(entrada) {
  const data = typeof entrada === "string" ? new Date(entrada + "T00:00:00") : entrada;
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  return `${ano}-${mes}`;
}

// Versão curta do mês para os gráficos: "Dez/26"
export function nomeDoMesCurto(chaveMes) {
  const [ano, mes] = chaveMes.split("-");
  const nomes = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${nomes[Number(mes) - 1]}/${ano.slice(2)}`;
}

// Retorna a data de hoje no formato ISO (AAAA-MM-DD), no fuso local
export function hojeISO() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

// Retorna a chave do mês atual no formato "AAAA-MM"
export function mesAtualChave() {
  return obterChaveMes(new Date());
}

/* ---------- Identificadores ---------- */

// Gera um ID único simples com um prefixo legível (ex.: "t-l8f3k2")
export function gerarId(prefixo = "id") {
  return `${prefixo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/* ---------- Segurança / texto ---------- */

// Escapa caracteres HTML para evitar injeção ao inserir texto do usuário na tela
export function escaparHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/* ---------- Cálculos ---------- */

// Soma uma lista de valores numéricos
export function somar(valores) {
  return valores.reduce((total, v) => total + (Number(v) || 0), 0);
}

// Filtra as transações de um mês específico ("AAAA-MM")
export function transacoesDoMes(transacoes, chaveMes) {
  return transacoes.filter((t) => obterChaveMes(t.data) === chaveMes);
}

// Calcula receitas, despesas e saldo a partir de uma lista de transações
export function calcularResumo(transacoes) {
  const receitas = somar(
    transacoes.filter((t) => t.tipo === "receita").map((t) => t.valor)
  );
  const despesas = somar(
    transacoes.filter((t) => t.tipo === "despesa").map((t) => t.valor)
  );
  return { receitas, despesas, saldo: receitas - despesas };
}

// Calcula o percentual de variação entre dois valores (para os cartões)
export function calcularVariacao(atual, anterior) {
  if (!anterior) return atual > 0 ? 100 : 0;
  return ((atual - anterior) / Math.abs(anterior)) * 100;
}

/* ---------- Utilidades de interface ---------- */

// Atrasa a execução de uma função (usado na busca, para não filtrar a cada tecla)
export function debounce(funcao, atraso = 250) {
  let temporizador;
  return (...args) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => funcao(...args), atraso);
  };
}

// Retorna a cor de texto/fundo adequada para um emblema com base na cor informada
export function corComTransparencia(corHex, alpha = 0.16) {
  const hex = corHex.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
