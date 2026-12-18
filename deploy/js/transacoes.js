/* ============================================================================
   transacoes.js — View de Transações
   Cadastro, edição, exclusão, busca, filtros e ordenação dos lançamentos.
   ============================================================================ */

import {
  obterTransacoes,
  obterCategorias,
  obterCategoriaPorId,
  adicionarTransacao,
  atualizarTransacao,
  removerTransacao,
} from "./estado.js";
import {
  formatarMoeda,
  formatarData,
  hojeISO,
  escaparHtml,
  debounce,
  corComTransparencia,
} from "./utilitarios.js";
import { exibirToast } from "./notificacoes.js";

/* ---- Elementos do DOM ---- */
const el = {
  corpo: document.getElementById("corpoTransacoes"),
  busca: document.getElementById("transBusca"),
  filtroTipo: document.getElementById("transFiltroTipo"),
  filtroCategoria: document.getElementById("transFiltroCategoria"),
  modal: document.getElementById("modalTransacao"),
  form: document.getElementById("formTransacao"),
  tituloModal: document.getElementById("tituloModalTransacao"),
  campoId: document.getElementById("transId"),
  campoDescricao: document.getElementById("transDescricao"),
  campoValor: document.getElementById("transValor"),
  campoData: document.getElementById("transData"),
  campoCategoria: document.getElementById("transCategoria"),
  campoTipo: document.getElementById("transTipo"),
  alternador: document.querySelector("#modalTransacao .alternador"),
};

/* Estado de ordenação da tabela */
let ordenacao = { campo: "data", direcao: "desc" };

/* ------------------------------------------------------------ Modal */

// Abre o modal para criar uma nova transação
export function abrirNova() {
  el.form.reset();
  el.campoId.value = "";
  el.campoData.value = hojeISO();
  definirTipo("despesa");
  el.tituloModal.textContent = "Nova transação";
  abrirModal();
}

// Abre o modal preenchido para editar uma transação existente
function abrirEdicao(id) {
  const t = obterTransacoes().find((item) => item.id === id);
  if (!t) return;
  el.campoId.value = t.id;
  el.campoDescricao.value = t.descricao;
  el.campoValor.value = t.valor;
  el.campoData.value = t.data;
  definirTipo(t.tipo);
  el.campoCategoria.value = t.categoriaId;
  el.tituloModal.textContent = "Editar transação";
  abrirModal();
}

function abrirModal() {
  el.modal.classList.add("is-aberto");
  el.campoDescricao.focus();
}

function fecharModal() {
  el.modal.classList.remove("is-aberto");
}

// Troca o tipo selecionado (receita/despesa) e atualiza as categorias disponíveis
function definirTipo(tipo) {
  el.campoTipo.value = tipo;
  el.alternador.querySelectorAll(".alternador__opcao").forEach((botao) => {
    botao.classList.toggle("is-ativo", botao.dataset.tipo === tipo);
  });
  preencherCategorias(tipo);
}

// Preenche o seletor de categorias conforme o tipo escolhido
function preencherCategorias(tipo, selecionada) {
  const categorias = obterCategorias().filter((c) => c.tipo === tipo);
  el.campoCategoria.innerHTML = categorias
    .map(
      (c) =>
        `<option value="${c.id}" ${c.id === selecionada ? "selected" : ""}>${c.icone} ${escaparHtml(c.nome)}</option>`
    )
    .join("");
}

/* ------------------------------------------------------------ Filtros */

// Filtra as categorias do seletor da barra de filtros
function preencherFiltroCategorias() {
  const valorAtual = el.filtroCategoria.value;
  el.filtroCategoria.innerHTML =
    `<option value="todas">Todas as categorias</option>` +
    obterCategorias()
      .map((c) => `<option value="${c.id}">${c.icone} ${escaparHtml(c.nome)}</option>`)
      .join("");
  el.filtroCategoria.value = valorAtual || "todas";
}

// Aplica busca, filtro de tipo e de categoria, e ordena o resultado
function obterFiltradas() {
  const termo = el.busca.value.trim().toLowerCase();
  const tipo = el.filtroTipo.value;
  const categoria = el.filtroCategoria.value;

  let lista = obterTransacoes().filter((t) => {
    const passaTermo = !termo || t.descricao.toLowerCase().includes(termo);
    const passaTipo = tipo === "todos" || t.tipo === tipo;
    const passaCategoria = categoria === "todas" || t.categoriaId === categoria;
    return passaTermo && passaTipo && passaCategoria;
  });

  const { campo, direcao } = ordenacao;
  const fator = direcao === "asc" ? 1 : -1;
  lista.sort((a, b) => {
    let comparacao;
    if (campo === "valor") {
      comparacao = a.valor - b.valor;
    } else if (campo === "categoria") {
      comparacao = obterCategoriaPorId(a.categoriaId).nome.localeCompare(
        obterCategoriaPorId(b.categoriaId).nome
      );
    } else if (campo === "descricao") {
      comparacao = a.descricao.localeCompare(b.descricao);
    } else {
      comparacao = a.data.localeCompare(b.data);
    }
    return comparacao * fator;
  });

  return lista;
}

/* ------------------------------------------------------------ Render */

// Renderiza a tabela de transações aplicando os filtros atuais
export function renderizar() {
  preencherFiltroCategorias();
  const lista = obterFiltradas();

  if (lista.length === 0) {
    el.corpo.innerHTML = `
      <tr><td colspan="5">
        <div class="estado-vazio">
          <span class="estado-vazio__emoji">🔍</span>
          Nenhuma transação encontrada com os filtros atuais.
        </div>
      </td></tr>`;
    return;
  }

  el.corpo.innerHTML = lista
    .map((t) => {
      const categoria = obterCategoriaPorId(t.categoriaId);
      const ehReceita = t.tipo === "receita";
      const sinal = ehReceita ? "+" : "−";
      return `
        <tr data-id="${t.id}">
          <td data-rotulo="Descrição">
            <span class="celula-descricao">
              <span class="linha-transacao__icone"
                    style="background:${corComTransparencia(categoria.cor)};color:${categoria.cor};width:32px;height:32px;font-size:0.95rem">
                ${categoria.icone}
              </span>
              ${escaparHtml(t.descricao)}
            </span>
          </td>
          <td data-rotulo="Categoria">
            <span class="emblema-categoria"
                  style="background:${corComTransparencia(categoria.cor)};color:${categoria.cor}">
              ${escaparHtml(categoria.nome)}
            </span>
          </td>
          <td data-rotulo="Data">${formatarData(t.data)}</td>
          <td data-rotulo="Valor" class="texto-direita">
            <span class="valor-transacao valor-transacao--${ehReceita ? "receita" : "despesa"}">
              ${sinal} ${formatarMoeda(t.valor)}
            </span>
          </td>
          <td data-rotulo="Ações" class="texto-direita">
            <span class="acoes-tabela">
              <button class="botao-acao" data-acao="editar" title="Editar" aria-label="Editar transação">
                <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25ZM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z"/></svg>
              </button>
              <button class="botao-acao botao-acao--excluir" data-acao="excluir" title="Excluir" aria-label="Excluir transação">
                <svg viewBox="0 0 24 24"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z"/></svg>
              </button>
            </span>
          </td>
        </tr>`;
    })
    .join("");
}

/* ------------------------------------------------------------ Eventos */

// Liga todos os eventos desta view (chamado uma vez na inicialização)
export function inicializar() {
  /* Alternador receita/despesa dentro do modal */
  el.alternador.querySelectorAll(".alternador__opcao").forEach((botao) => {
    botao.addEventListener("click", () => definirTipo(botao.dataset.tipo));
  });

  /* Botão de salvar (submit do formulário) */
  el.form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const dados = {
      descricao: el.campoDescricao.value.trim(),
      valor: Number(el.campoValor.value),
      tipo: el.campoTipo.value,
      categoriaId: el.campoCategoria.value,
      data: el.campoData.value,
    };

    // Validação simples dos campos obrigatórios
    if (!dados.descricao || !(dados.valor > 0) || !dados.data || !dados.categoriaId) {
      exibirToast("Preencha todos os campos com valores válidos.", "erro");
      return;
    }

    if (el.campoId.value) {
      atualizarTransacao(el.campoId.value, dados);
      exibirToast("Transação atualizada.", "sucesso");
    } else {
      adicionarTransacao(dados);
      exibirToast("Transação adicionada.", "sucesso");
    }
    fecharModal();
  });

  /* Botões de fechar do modal */
  el.modal.querySelectorAll("[data-fechar-modal]").forEach((botao) => {
    botao.addEventListener("click", fecharModal);
  });

  /* Ações dentro da tabela (editar/excluir) via delegação de evento */
  el.corpo.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-acao]");
    if (!botao) return;
    const linha = botao.closest("tr");
    const id = linha.dataset.id;

    if (botao.dataset.acao === "editar") {
      abrirEdicao(id);
    } else if (botao.dataset.acao === "excluir") {
      if (confirm("Tem certeza que deseja excluir esta transação?")) {
        removerTransacao(id);
        exibirToast("Transação excluída.", "sucesso");
      }
    }
  });

  /* Busca com atraso para não filtrar a cada tecla */
  el.busca.addEventListener("input", debounce(renderizar, 180));
  el.filtroTipo.addEventListener("change", renderizar);
  el.filtroCategoria.addEventListener("change", renderizar);

  /* Ordenação pelas colunas do cabeçalho */
  document.querySelectorAll("#tabelaTransacoes thead th[data-ordenar]").forEach((th) => {
    th.addEventListener("click", () => {
      const campo = th.dataset.ordenar;
      if (ordenacao.campo === campo) {
        ordenacao.direcao = ordenacao.direcao === "asc" ? "desc" : "asc";
      } else {
        ordenacao = { campo, direcao: "asc" };
      }
      renderizar();
    });
  });
}
