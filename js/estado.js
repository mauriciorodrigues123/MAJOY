/* ============================================================================
   estado.js — Estado central da aplicação e persistência em localStorage
   Responsável por carregar, salvar e manipular categorias, transações e metas.
   As views se inscrevem (inscrever) para serem re-renderizadas quando algo muda.
   ============================================================================ */

import { gerarId } from "./utilitarios.js";

/* ------------------------------------------------------------------ Sessão ativa */

/* ID do usuário logado no momento. Os dados de cada usuário ficam separados
   no localStorage sob a chave "majoy.dados.<idDoUsuario>". */
let usuarioAtivo = null;

// Monta a chave do localStorage referente ao usuário ativo
function chaveDados() {
  return `majoy.dados.${usuarioAtivo}`;
}

/**
 * Define qual usuário está ativo (chamado no login).
 * Carrega os dados desse usuário (ou cria os dados iniciais na primeira vez).
 * Passe null no logout para limpar o estado em memória.
 */
export function definirUsuarioAtivo(userId) {
  usuarioAtivo = userId;
  estado = userId ? carregar() : { categorias: [], transacoes: [], metas: [], faturas: [] };
  notificar();
}

/* ---------------------------------------------------------------- Dados padrão */

// Categorias iniciais (criadas caso não existam dados salvos)
function categoriasPadrao() {
  return [
    { id: "cat-salario", nome: "Salário", tipo: "receita", cor: "#2fbf71", icone: "💼" },
    { id: "cat-freela", nome: "Freelance", tipo: "receita", cor: "#3dd6a0", icone: "💻" },
    { id: "cat-invest", nome: "Investimentos", tipo: "receita", cor: "#e8b44c", icone: "📈" },
    { id: "cat-alimentacao", nome: "Alimentação", tipo: "despesa", cor: "#f25c6a", icone: "🍔" },
    { id: "cat-moradia", nome: "Moradia", tipo: "despesa", cor: "#e8915c", icone: "🏠" },
    { id: "cat-transporte", nome: "Transporte", tipo: "despesa", cor: "#5c9ef2", icone: "🚌" },
    { id: "cat-lazer", nome: "Lazer", tipo: "despesa", cor: "#c05cf2", icone: "🎬" },
    { id: "cat-saude", nome: "Saúde", tipo: "despesa", cor: "#5cf2d0", icone: "💊" },
    { id: "cat-outros", nome: "Outros", tipo: "despesa", cor: "#8ca0b3", icone: "📦" },
  ];
}

// Gera uma data ISO deslocada em N meses a partir de hoje (mantém o mesmo dia)
function dataDeslocada(diasAtras) {
  const data = new Date();
  data.setDate(data.getDate() - diasAtras);
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

// Dados de exemplo (usados apenas no primeiro acesso, para o app já iniciar útil)
function dadosIniciais() {
  const categorias = categoriasPadrao();

  // Cria transações de exemplo distribuídas nos últimos meses
  const transacoes = [
    { descricao: "Salário mensal", valor: 5200, tipo: "receita", categoriaId: "cat-salario", data: dataDeslocada(2) },
    { descricao: "Projeto freelance", valor: 1200, tipo: "receita", categoriaId: "cat-freela", data: dataDeslocada(6) },
    { descricao: "Supermercado", valor: 640.5, tipo: "despesa", categoriaId: "cat-alimentacao", data: dataDeslocada(3) },
    { descricao: "Aluguel", valor: 1500, tipo: "despesa", categoriaId: "cat-moradia", data: dataDeslocada(8) },
    { descricao: "Passagem de ônibus", valor: 220, tipo: "despesa", categoriaId: "cat-transporte", data: dataDeslocada(5) },
    { descricao: "Cinema com amigos", valor: 90, tipo: "despesa", categoriaId: "cat-lazer", data: dataDeslocada(1) },
    { descricao: "Farmácia", valor: 130, tipo: "despesa", categoriaId: "cat-saude", data: dataDeslocada(4) },
    { descricao: "Salário mensal", valor: 5200, tipo: "receita", categoriaId: "cat-salario", data: dataDeslocada(32) },
    { descricao: "Supermercado", valor: 590, tipo: "despesa", categoriaId: "cat-alimentacao", data: dataDeslocada(34) },
    { descricao: "Aluguel", valor: 1500, tipo: "despesa", categoriaId: "cat-moradia", data: dataDeslocada(38) },
    { descricao: "Salário mensal", valor: 5200, tipo: "receita", categoriaId: "cat-salario", data: dataDeslocada(62) },
    { descricao: "Conta de luz", valor: 210, tipo: "despesa", categoriaId: "cat-moradia", data: dataDeslocada(66) },
  ].map((t) => ({ id: gerarId("t"), ...t }));

  const metas = [
    { id: gerarId("m"), nome: "Reserva de emergência", valorAlvo: 10000, valorAtual: 3200, prazo: "2027-06-01" },
    { id: gerarId("m"), nome: "Viagem de férias", valorAlvo: 5000, valorAtual: 1750, prazo: "2027-01-15" },
  ];

  // Faturas de cartão de exemplo (a pessoa pode ter vários cartões)
  const faturas = [
    { cartao: "Nubank", descricao: "Fatura de dezembro", valor: 842.35, vencimento: dataDeslocada(-6), pago: false },
    { cartao: "Inter", descricao: "Fatura de dezembro", valor: 415.0, vencimento: dataDeslocada(-12), pago: false },
    { cartao: "Nubank", descricao: "Fatura de novembro", valor: 690.2, vencimento: dataDeslocada(24), pago: true },
  ].map((f) => ({ id: gerarId("fat"), ...f }));

  return { categorias, transacoes, metas, faturas };
}

/* ------------------------------------------------------------------ Persistência */

// Lê os dados do usuário ativo; se não existirem ou estiverem corrompidos, usa os padrão
function carregar() {
  try {
    const bruto = localStorage.getItem(chaveDados());
    if (!bruto) return dadosIniciais();
    const dados = JSON.parse(bruto);
    // Garante que todas as listas existam
    return {
      categorias: Array.isArray(dados.categorias) ? dados.categorias : categoriasPadrao(),
      transacoes: Array.isArray(dados.transacoes) ? dados.transacoes : [],
      metas: Array.isArray(dados.metas) ? dados.metas : [],
      faturas: Array.isArray(dados.faturas) ? dados.faturas : [],
    };
  } catch (erro) {
    console.warn("Falha ao carregar dados, usando padrão.", erro);
    return dadosIniciais();
  }
}

/* Estado em memória (espelho dos dados salvos). Começa vazio até haver login. */
let estado = { categorias: [], transacoes: [], metas: [], faturas: [] };

/* Lista de funções inscritas para reagir a mudanças */
const ouvintes = [];

// Salva o estado atual no localStorage (na chave do usuário ativo)
export function salvar() {
  if (!usuarioAtivo) return; // sem login, nada é salvo
  try {
    localStorage.setItem(chaveDados(), JSON.stringify(estado));
  } catch (erro) {
    console.error("Não foi possível salvar os dados.", erro);
  }
}

// Avisa todos os ouvintes que o estado mudou
function notificar() {
  salvar();
  ouvintes.forEach((fn) => fn(estado));
}

// Permite que uma view se inscreva para ser atualizada quando o estado mudar
export function inscrever(funcao) {
  ouvintes.push(funcao);
}

/* ----------------------------------------------------------------------- Leituras */

// Retorna uma cópia rasa de todo o estado
export function obterEstado() {
  return estado;
}

export function obterCategorias() {
  return estado.categorias;
}

export function obterTransacoes() {
  return estado.transacoes;
}

export function obterMetas() {
  return estado.metas;
}

export function obterFaturas() {
  return estado.faturas;
}

// Busca uma categoria pelo ID (usada para mostrar nome/cor/ícone nas listas)
export function obterCategoriaPorId(id) {
  return (
    estado.categorias.find((c) => c.id === id) || {
      id: "desconhecida",
      nome: "Sem categoria",
      cor: "#8ca0b3",
      icone: "❔",
      tipo: "despesa",
    }
  );
}

/* ------------------------------------------------------------- CRUD Transações */

// Adiciona uma nova transação
export function adicionarTransacao(dados) {
  const nova = { id: gerarId("t"), ...dados };
  estado.transacoes.push(nova);
  notificar();
  return nova;
}

// Atualiza uma transação existente pelo ID
export function atualizarTransacao(id, dados) {
  const indice = estado.transacoes.findIndex((t) => t.id === id);
  if (indice === -1) return null;
  estado.transacoes[indice] = { ...estado.transacoes[indice], ...dados };
  notificar();
  return estado.transacoes[indice];
}

// Remove uma transação pelo ID
export function removerTransacao(id) {
  estado.transacoes = estado.transacoes.filter((t) => t.id !== id);
  notificar();
}

/* --------------------------------------------------------------- CRUD Categorias */

// Adiciona uma nova categoria
export function adicionarCategoria(dados) {
  const nova = { id: gerarId("cat"), ...dados };
  estado.categorias.push(nova);
  notificar();
  return nova;
}

// Remove uma categoria (as transações ligadas a ela passam para "sem categoria")
export function removerCategoria(id) {
  estado.categorias = estado.categorias.filter((c) => c.id !== id);
  estado.transacoes = estado.transacoes.map((t) =>
    t.categoriaId === id ? { ...t, categoriaId: "cat-outros" } : t
  );
  notificar();
}

/* ------------------------------------------------------------------ CRUD Metas */

// Adiciona uma nova meta
export function adicionarMeta(dados) {
  const nova = { id: gerarId("m"), ...dados };
  estado.metas.push(nova);
  notificar();
  return nova;
}

// Atualiza uma meta existente pelo ID
export function atualizarMeta(id, dados) {
  const indice = estado.metas.findIndex((m) => m.id === id);
  if (indice === -1) return null;
  estado.metas[indice] = { ...estado.metas[indice], ...dados };
  notificar();
  return estado.metas[indice];
}

// Remove uma meta pelo ID
export function removerMeta(id) {
  estado.metas = estado.metas.filter((m) => m.id !== id);
  notificar();
}

/* --------------------------------------------------------------- CRUD Faturas */

// Adiciona uma nova fatura de cartão
export function adicionarFatura(dados) {
  const nova = { id: gerarId("fat"), pago: false, ...dados };
  estado.faturas.push(nova);
  notificar();
  return nova;
}

// Atualiza uma fatura existente pelo ID
export function atualizarFatura(id, dados) {
  const indice = estado.faturas.findIndex((f) => f.id === id);
  if (indice === -1) return null;
  estado.faturas[indice] = { ...estado.faturas[indice], ...dados };
  notificar();
  return estado.faturas[indice];
}

// Remove uma fatura pelo ID
export function removerFatura(id) {
  estado.faturas = estado.faturas.filter((f) => f.id !== id);
  notificar();
}

/* ------------------------------------------------------- Importação / Exportação */

// Exporta o estado atual como uma string JSON (para download)
export function exportarJSON() {
  return JSON.stringify(estado, null, 2);
}

// Substitui o estado atual pelos dados importados de um backup
export function importarJSON(texto) {
  const dados = JSON.parse(texto);
  estado = {
    categorias: Array.isArray(dados.categorias) ? dados.categorias : categoriasPadrao(),
    transacoes: Array.isArray(dados.transacoes) ? dados.transacoes : [],
    metas: Array.isArray(dados.metas) ? dados.metas : [],
    faturas: Array.isArray(dados.faturas) ? dados.faturas : [],
  };
  notificar();
}
