/* ============================================================================
   app.js — Ponto de entrada da aplicação
   Inicializa a autenticação (login/logout), as views, a navegação por hash,
   o seletor de mês, a gaveta no mobile e a exportação/importação de dados.
   ============================================================================ */

import { definirUsuarioAtivo, inscrever, exportarJSON, importarJSON } from "./estado.js";
import {
  inicializarAuth,
  listarUsuarios,
  autenticar,
  obterSessao,
  obterUsuarioAtual,
  definirSessao,
  encerrarSessao,
  trocarSenha,
  redefinirSenha,
} from "./auth.js";
import { mesAtualChave, debounce } from "./utilitarios.js";
import { exibirToast } from "./notificacoes.js";

import * as painel from "./painel.js";
import * as transacoes from "./transacoes.js";
import * as faturas from "./faturas.js";
import * as metas from "./metas.js";
import * as categorias from "./categorias.js";

/* Texto de cada página mostrado no topo */
const PAGINAS = {
  painel: { titulo: "Painel", subtitulo: "Resumo da sua situação financeira" },
  transacoes: { titulo: "Transações", subtitulo: "Registre e organize seus lançamentos" },
  faturas: { titulo: "Faturas", subtitulo: "Acompanhe o quanto precisa pagar de cartão" },
  metas: { titulo: "Metas", subtitulo: "Acompanhe seus objetivos de economia" },
  categorias: { titulo: "Categorias", subtitulo: "Organize suas receitas e despesas" },
};

/* ---- Elementos gerais do DOM ---- */
const el = {
  titulo: document.getElementById("tituloPagina"),
  subtitulo: document.getElementById("subtituloPagina"),
  mes: document.getElementById("mesReferencia"),
  barraLateral: document.getElementById("barraLateral"),
  btnMenu: document.getElementById("btnMenu"),
  itensNav: document.querySelectorAll(".navegacao__item"),
  views: document.querySelectorAll(".view"),

  // Conta do usuário
  contaAvatar: document.getElementById("contaAvatar"),
  contaNome: document.getElementById("contaNome"),
  contaUsuario: document.getElementById("contaUsuario"),

  // Tela de login
  telaLogin: document.getElementById("telaLogin"),
  formLogin: document.getElementById("formLogin"),
  loginUsuario: document.getElementById("loginUsuario"),
  loginSenha: document.getElementById("loginSenha"),
  erroLogin: document.getElementById("erroLogin"),
  btnVerSenhaLogin: document.getElementById("btnVerSenhaLogin"),

  // Modais de senha
  modalTrocarSenha: document.getElementById("modalTrocarSenha"),
  formTrocarSenha: document.getElementById("formTrocarSenha"),
  trocarSenhaUsuario: document.getElementById("trocarSenhaUsuario"),
  senhaAtual: document.getElementById("senhaAtual"),
  senhaNova: document.getElementById("senhaNova"),
  senhaConfirma: document.getElementById("senhaConfirma"),
  modalRedefinirSenha: document.getElementById("modalRedefinirSenha"),
  formRedefinirSenha: document.getElementById("formRedefinirSenha"),
  redefinirUsuario: document.getElementById("redefinirUsuario"),
};

/* ------------------------------------------------------------ Navegação */

// Mostra a view correspondente à rota atual (parte após o "#")
function navegar() {
  const rota = (location.hash || "#painel").slice(1);
  const paginaAtual = PAGINAS[rota] ? rota : "painel";

  // Alterna a visibilidade das views
  el.views.forEach((view) => {
    view.classList.toggle("oculto", view.id !== `view-${paginaAtual}`);
  });

  // Marca o item ativo no menu
  el.itensNav.forEach((item) => {
    item.classList.toggle("is-ativo", item.dataset.view === paginaAtual);
  });

  // Atualiza o título do topo
  el.titulo.textContent = PAGINAS[paginaAtual].titulo;
  el.subtitulo.textContent = PAGINAS[paginaAtual].subtitulo;

  // Redesenha o painel ao entrar nele: garante que os gráficos (Canvas)
  // sejam desenhados com o tamanho correto (não zero, por estar oculto).
  if (paginaAtual === "painel") {
    painel.renderizar();
  }

  // No mobile, fecha a gaveta ao trocar de página
  fecharGaveta();
}

/* ------------------------------------------------------------ Gaveta (mobile) */

// Cria (uma única vez) o fundo escuro que aparece atrás da gaveta no mobile
const fundoEscuro = document.createElement("div");
fundoEscuro.className = "fundo-escuro";
document.body.appendChild(fundoEscuro);

function abrirGaveta() {
  el.barraLateral.classList.add("is-aberta");
  fundoEscuro.classList.add("is-visivel");
}

function fecharGaveta() {
  el.barraLateral.classList.remove("is-aberta");
  fundoEscuro.classList.remove("is-visivel");
}

/* ------------------------------------------------------------ Render geral */

// Redesenha todas as views a partir do estado atual
function renderizarTudo() {
  painel.renderizar();
  transacoes.renderizar();
  faturas.renderizar();
  metas.renderizar();
  categorias.renderizar();
}

/* ------------------------------------------------------------ Modais genéricos */

// Fecha todos os modais abertos
function fecharModaisAbertos() {
  document.querySelectorAll(".modal-fundo.is-aberto").forEach((modal) => {
    modal.classList.remove("is-aberto");
  });
}

// Abre um modal pelo ID
function abrirModal(id) {
  document.getElementById(id).classList.add("is-aberto");
}

/* ------------------------------------------------------------ Exportar / Importar */

// Faz o download dos dados atuais como arquivo .json
function exportarDados() {
  const conteudo = exportarJSON();
  const blob = new Blob([conteudo], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `majoy-backup-${mesAtualChave()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  exibirToast("Backup exportado.", "sucesso");
}

// Lê um arquivo de backup selecionado pelo usuário e substitui os dados
function importarDados(arquivo) {
  const leitor = new FileReader();
  leitor.onload = () => {
    try {
      importarJSON(leitor.result);
      exibirToast("Backup importado com sucesso.", "sucesso");
    } catch (erro) {
      exibirToast("Arquivo inválido. Não foi possível importar.", "erro");
      console.error(erro);
    }
  };
  leitor.readAsText(arquivo);
}

/* ------------------------------------------------------------ Conta / Login */

// Preenche os seletores de usuário (login e redefinir senha)
function preencherSeletoresUsuarios() {
  const opcoes = listarUsuarios()
    .map((u) => `<option value="${u.usuario}">${u.nome} (@${u.usuario})</option>`)
    .join("");
  el.loginUsuario.innerHTML = opcoes;
  el.redefinirUsuario.innerHTML = opcoes;
}

// Atualiza o bloco de conta na barra lateral
function atualizarBlocoConta(usuario) {
  if (!usuario) {
    el.contaAvatar.textContent = "?";
    el.contaNome.textContent = "—";
    el.contaUsuario.textContent = "—";
    return;
  }
  el.contaAvatar.textContent = usuario.nome.charAt(0).toUpperCase();
  el.contaNome.textContent = usuario.nome;
  el.contaUsuario.textContent = `@${usuario.usuario}`;
}

// Exibe a tela de login (esconde o app)
function mostrarLogin() {
  el.telaLogin.classList.remove("oculto");
  el.formLogin.reset();
  el.erroLogin.hidden = true;
  el.loginSenha.type = "password";
  el.btnVerSenhaLogin.textContent = "Ver";
  el.loginSenha.focus();
}

// Entra no app com o usuário informado
function entrarNoApp(usuario) {
  definirUsuarioAtivo(usuario.id);   // carrega os dados deste usuário
  atualizarBlocoConta(usuario);
  el.telaLogin.classList.add("oculto");

  // Reinicia o mês exibido no painel e nas faturas
  el.mes.value = mesAtualChave();
  painel.definirMes(el.mes.value);
  faturas.definirMes(el.mes.value);

  // Rota inicial e renderização
  if (!location.hash) location.hash = "#painel";
  navegar();
  renderizarTudo();
}

// Sai da conta atual
function sair() {
  encerrarSessao();
  definirUsuarioAtivo(null); // limpa os dados da memória
  atualizarBlocoConta(null);
  location.hash = "#painel";
  fecharGaveta();
  mostrarLogin();
}

/* ------------------------------------------------------------ Inicialização */

async function inicializar() {
  /* 1) Garante que os usuários existam e preenche os seletores */
  await inicializarAuth();
  preencherSeletoresUsuarios();

  /* 2) Eventos das views */
  transacoes.inicializar();
  faturas.inicializar();
  metas.inicializar();
  categorias.inicializar();

  /* 3) Reage a mudanças no estado: redesenha tudo */
  inscrever(renderizarTudo);

  /* 4) Navegação e interações gerais */
  window.addEventListener("hashchange", navegar);
  el.mes.addEventListener("change", () => {
    painel.definirMes(el.mes.value);
    painel.renderizar();
    faturas.definirMes(el.mes.value);
    faturas.renderizar();
  });
  el.btnMenu.addEventListener("click", abrirGaveta);
  fundoEscuro.addEventListener("click", fecharGaveta);

  /* 5) Botões de criação */
  const irParaNovaTransacao = () => {
    if (location.hash !== "#transacoes") location.hash = "#transacoes";
    transacoes.abrirNova();
  };
  document.getElementById("btnNovaTransacaoTopo").addEventListener("click", irParaNovaTransacao);
  document.getElementById("btnNovaTransacao").addEventListener("click", () => transacoes.abrirNova());
  document.getElementById("btnNovaFatura").addEventListener("click", () => faturas.abrirNova());
  document.getElementById("btnNovaMeta").addEventListener("click", () => metas.abrirNova());
  document.getElementById("btnNovaCategoria").addEventListener("click", () => categorias.abrirNova());

  /* 6) Exportar / importar */
  document.getElementById("btnExportar").addEventListener("click", exportarDados);
  const inputImportar = document.getElementById("inputImportar");
  document.getElementById("btnImportar").addEventListener("click", () => inputImportar.click());
  inputImportar.addEventListener("change", () => {
    if (inputImportar.files[0]) importarDados(inputImportar.files[0]);
    inputImportar.value = ""; // permite importar o mesmo arquivo novamente
  });

  /* 7) Fecha modais ao clicar no fundo ou pressionar ESC */
  document.querySelectorAll(".modal-fundo").forEach((modal) => {
    modal.addEventListener("mousedown", (evento) => {
      if (evento.target === modal) modal.classList.remove("is-aberto");
    });
  });
  document.querySelectorAll("#modalTrocarSenha [data-fechar-modal], #modalRedefinirSenha [data-fechar-modal]").forEach((botao) => {
    botao.addEventListener("click", fecharModaisAbertos);
  });
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") fecharModaisAbertos();
  });

  /* 8) Redesenha o painel ao redimensionar (ajusta os gráficos) */
  window.addEventListener("resize", debounce(() => {
    if (!document.getElementById("view-painel").classList.contains("oculto")) {
      painel.renderizar();
    }
  }, 200));

  /* 9) Login: mostrar/ocultar senha e enviar */
  el.btnVerSenhaLogin.addEventListener("click", () => {
    const mostrando = el.loginSenha.type === "text";
    el.loginSenha.type = mostrando ? "password" : "text";
    el.btnVerSenhaLogin.textContent = mostrando ? "Ver" : "Ocultar";
  });

  el.formLogin.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const resultado = await autenticar(el.loginUsuario.value, el.loginSenha.value);
    if (!resultado.ok) {
      el.erroLogin.textContent = resultado.erro;
      el.erroLogin.hidden = false;
      return;
    }
    definirSessao(resultado.usuario.id);
    entrarNoApp(resultado.usuario);
    exibirToast(`Bem-vindo(a), ${resultado.usuario.nome}!`, "sucesso");
  });

  /* 10) Sair da conta */
  document.getElementById("btnSair").addEventListener("click", () => {
    if (confirm("Deseja sair da sua conta?")) sair();
  });

  /* 11) Trocar senha (usuário logado) */
  document.getElementById("btnTrocarSenha").addEventListener("click", () => {
    const usuario = obterUsuarioAtual();
    if (!usuario) return;
    el.trocarSenhaUsuario.textContent = `${usuario.nome} (@${usuario.usuario})`;
    el.formTrocarSenha.reset();
    abrirModal("modalTrocarSenha");
    el.senhaAtual.focus();
  });

  el.formTrocarSenha.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const usuario = obterUsuarioAtual();
    if (!usuario) return;

    if (el.senhaNova.value !== el.senhaConfirma.value) {
      exibirToast("A confirmação não confere com a nova senha.", "erro");
      return;
    }

    const resultado = await trocarSenha(usuario.id, el.senhaAtual.value, el.senhaNova.value);
    if (!resultado.ok) {
      exibirToast(resultado.erro, "erro");
      return;
    }
    fecharModaisAbertos();
    exibirToast("Senha alterada com sucesso.", "sucesso");
  });

  /* 12) Redefinir senha (esqueci, a partir da tela de login) */
  document.getElementById("btnEsqueciSenha").addEventListener("click", () => {
    el.formRedefinirSenha.reset();
    abrirModal("modalRedefinirSenha");
  });

  el.formRedefinirSenha.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const usuario = listarUsuarios().find((u) => u.usuario === el.redefinirUsuario.value);
    if (!usuario) return;
    if (!confirm(`Redefinir a senha de ${usuario.nome} para a senha padrão?`)) return;

    await redefinirSenha(usuario.id);
    fecharModaisAbertos();
    exibirToast(`Senha de ${usuario.nome} redefinida. Use a senha padrão para entrar.`, "sucesso");
  });

  /* 13) Verifica se já existe uma sessão salva */
  const sessaoId = obterSessao();
  if (sessaoId) {
    definirSessao(sessaoId);
    entrarNoApp(obterUsuarioAtual());
  } else {
    mostrarLogin();
  }

  /* 14) Service worker: permite abrir o app offline (quando usado no navegador) */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("sw.js")
        .catch((erro) => console.warn("Falha ao registrar o service worker.", erro));
    });
  }
}

/* Executa quando o DOM estiver pronto */
document.addEventListener("DOMContentLoaded", inicializar);
