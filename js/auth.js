/* ============================================================================
   auth.js — Autenticação local (usuários, sessão, senha)
   Observação: é uma autenticação 100% no navegador (localStorage). Serve para
   separar as contas de dois usuários no mesmo dispositivo, mas NÃO é segura
   contra alguém com acesso técnico ao navegador (é possível ver/editar os dados).
   A senha é guardada como hash (SHA-256), nunca em texto puro.
   ============================================================================ */

/* Chaves do localStorage */
const CHAVE_USUARIOS = "majoy.usuarios";
const CHAVE_SESSAO = "majoy.sessao";

/* Senha padrão dos dois usuários iniciais (devem trocar no primeiro acesso) */
export const SENHA_PADRAO = "majoy123";

/* ---------------------------------------------------------------- Usuários */

// Contas criadas automaticamente no primeiro uso do app
function usuariosPadrao() {
  return [
    { id: "usuario-mauricio", nome: "Maurício", usuario: "mauricio", senhaHash: null },
    { id: "usuario-joyce", nome: "Joyce", usuario: "joyce", senhaHash: null },
  ];
}

// Gera o hash SHA-256 de um texto. Se o navegador não suportar crypto.subtle,
// usa um hash simples de reserva (suficiente para uso local, não para segurança real).
export async function hashSenha(texto) {
  const valor = String(texto ?? "");
  if (window.crypto && window.crypto.subtle) {
    const bytes = new TextEncoder().encode(valor);
    const buffer = await window.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Reserva: hash djb2 simples
  let hash = 5381;
  for (let i = 0; i < valor.length; i++) {
    hash = (hash << 5) + hash + valor.charCodeAt(i);
  }
  return `simples-${(hash >>> 0).toString(16)}`;
}

// Lê a lista de usuários salvos
function carregarUsuarios() {
  try {
    const bruto = localStorage.getItem(CHAVE_USUARIOS);
    if (!bruto) return [];
    const lista = JSON.parse(bruto);
    return Array.isArray(lista) ? lista : [];
  } catch (erro) {
    console.warn("Falha ao ler usuários.", erro);
    return [];
  }
}

// Salva a lista de usuários
function salvarUsuarios(lista) {
  localStorage.setItem(CHAVE_USUARIOS, JSON.stringify(lista));
}

/**
 * Garante que os usuários padrão existam (executado na inicialização).
 * Precisa ser assíncrona porque o hash da senha é calculado com crypto.subtle.
 */
export async function inicializarAuth() {
  let lista = carregarUsuarios();

  // Primeiro acesso: cria as duas contas com a senha padrão
  if (lista.length === 0) {
    const hashPadrao = await hashSenha(SENHA_PADRAO);
    lista = usuariosPadrao().map((u) => ({ ...u, senhaHash: hashPadrao }));
    salvarUsuarios(lista);
  }

  // Corrige contas antigas que eventualmente estejam sem hash
  let alterou = false;
  for (const u of lista) {
    if (!u.senhaHash) {
      u.senhaHash = await hashSenha(SENHA_PADRAO);
      alterou = true;
    }
  }
  if (alterou) salvarUsuarios(lista);

  return lista;
}

// Retorna a lista de usuários (sem expor o hash da senha)
export function listarUsuarios() {
  return carregarUsuarios().map(({ id, nome, usuario }) => ({ id, nome, usuario }));
}

// Busca um usuário completo (com hash) pelo login informado
function buscarPorLogin(login) {
  const alvo = String(login).trim().toLowerCase();
  return carregarUsuarios().find((u) => u.usuario.toLowerCase() === alvo);
}

// Busca um usuário completo pelo ID
function buscarPorId(id) {
  return carregarUsuarios().find((u) => u.id === id);
}

/* ---------------------------------------------------------------- Autenticação */

/**
 * Verifica login e senha.
 * @returns {Promise<{ok: boolean, usuario?: object, erro?: string}>}
 */
export async function autenticar(login, senha) {
  const usuario = buscarPorLogin(login);
  if (!usuario) return { ok: false, erro: "Usuário não encontrado." };

  const hash = await hashSenha(senha);
  if (hash !== usuario.senhaHash) return { ok: false, erro: "Senha incorreta." };

  return { ok: true, usuario: { id: usuario.id, nome: usuario.nome, usuario: usuario.usuario } };
}

/* ---------------------------------------------------------------- Sessão */

// Retorna o ID do usuário com sessão ativa (ou null)
export function obterSessao() {
  const id = localStorage.getItem(CHAVE_SESSAO);
  if (!id) return null;
  // Só considera válido se o usuário ainda existir
  return buscarPorId(id) ? id : null;
}

// Registra a sessão do usuário logado
export function definirSessao(usuarioId) {
  localStorage.setItem(CHAVE_SESSAO, usuarioId);
}

// Encerra a sessão atual (logout)
export function encerrarSessao() {
  localStorage.removeItem(CHAVE_SESSAO);
}

// Retorna os dados do usuário logado (ou null)
export function obterUsuarioAtual() {
  const id = obterSessao();
  if (!id) return null;
  const u = buscarPorId(id);
  return u ? { id: u.id, nome: u.nome, usuario: u.usuario } : null;
}

/* ---------------------------------------------------------------- Senhas */

/**
 * Troca a senha de um usuário, validando a senha atual.
 * @returns {Promise<{ok: boolean, erro?: string}>}
 */
export async function trocarSenha(usuarioId, senhaAtual, novaSenha) {
  const usuario = buscarPorId(usuarioId);
  if (!usuario) return { ok: false, erro: "Usuário não encontrado." };

  const hashAtual = await hashSenha(senhaAtual);
  if (hashAtual !== usuario.senhaHash) return { ok: false, erro: "Senha atual incorreta." };

  if (!novaSenha || novaSenha.length < 4) {
    return { ok: false, erro: "A nova senha deve ter ao menos 4 caracteres." };
  }

  usuario.senhaHash = await hashSenha(novaSenha);
  const lista = carregarUsuarios().map((u) => (u.id === usuarioId ? usuario : u));
  salvarUsuarios(lista);
  return { ok: true };
}

/**
 * Redefine a senha de um usuário para a senha padrão.
 * Útil quando a senha é esquecida (uso local, sem recuperação por e-mail).
 */
export async function redefinirSenha(usuarioId) {
  const usuario = buscarPorId(usuarioId);
  if (!usuario) return { ok: false, erro: "Usuário não encontrado." };

  usuario.senhaHash = await hashSenha(SENHA_PADRAO);
  const lista = carregarUsuarios().map((u) => (u.id === usuarioId ? usuario : u));
  salvarUsuarios(lista);
  return { ok: true };
}
