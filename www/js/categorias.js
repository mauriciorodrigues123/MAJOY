/* ============================================================================
   categorias.js — View de Categorias
   Lista as categorias separadas em receita/despesa, e permite criar e excluir.
   ============================================================================ */

import { obterCategorias, obterTransacoes, adicionarCategoria, removerCategoria } from "./estado.js";
import { formatarMoeda, escaparHtml, corComTransparencia } from "./utilitarios.js";
import { exibirToast } from "./notificacoes.js";

/* ---- Elementos do DOM ---- */
const el = {
  listaReceita: document.getElementById("listaCategoriasReceita"),
  listaDespesa: document.getElementById("listaCategoriasDespesa"),
  modal: document.getElementById("modalCategoria"),
  form: document.getElementById("formCategoria"),
  campoNome: document.getElementById("categoriaNome"),
  campoTipo: document.getElementById("categoriaTipo"),
  campoIcone: document.getElementById("categoriaIcone"),
  campoCor: document.getElementById("categoriaCor"),
};

/* ------------------------------------------------------------ Modal */

// Abre o modal para criar uma nova categoria
export function abrirNova() {
  el.form.reset();
  el.campoCor.value = "#2fbf71";
  el.campoIcone.value = "";
  el.modal.classList.add("is-aberto");
  el.campoNome.focus();
}

function fecharModal() {
  el.modal.classList.remove("is-aberto");
}

/* ------------------------------------------------------------ Render */

// Calcula o total movimentado em cada categoria (para mostrar na lista)
function calcularTotalPorCategoria() {
  const totais = {};
  obterTransacoes().forEach((t) => {
    totais[t.categoriaId] = (totais[t.categoriaId] || 0) + t.valor;
  });
  return totais;
}

// Monta o HTML de um item de categoria
function montarItem(categoria, total) {
  return `
    <div class="item-categoria" data-id="${categoria.id}">
      <span class="item-categoria__icone"
            style="background:${corComTransparencia(categoria.cor)};color:${categoria.cor}">
        ${categoria.icone}
      </span>
      <span class="item-categoria__nome">${escaparHtml(categoria.nome)}</span>
      <span class="item-categoria__total">
        ${total > 0 ? formatarMoeda(total) + "<br>movimentado" : "sem uso"}
      </span>
      <button class="botao-acao botao-acao--excluir" data-acao="excluir" title="Excluir" aria-label="Excluir categoria">
        <svg viewBox="0 0 24 24"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z"/></svg>
      </button>
    </div>`;
}

export function renderizar() {
  const categorias = obterCategorias();
  const totais = calcularTotalPorCategoria();

  const receitas = categorias.filter((c) => c.tipo === "receita");
  const despesas = categorias.filter((c) => c.tipo === "despesa");

  el.listaReceita.innerHTML = receitas.length
    ? receitas.map((c) => montarItem(c, totais[c.id] || 0)).join("")
    : `<p class="estado-vazio">Nenhuma categoria de receita.</p>`;

  el.listaDespesa.innerHTML = despesas.length
    ? despesas.map((c) => montarItem(c, totais[c.id] || 0)).join("")
    : `<p class="estado-vazio">Nenhuma categoria de despesa.</p>`;
}

/* ------------------------------------------------------------ Eventos */

export function inicializar() {
  el.form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const nome = el.campoNome.value.trim();
    if (!nome) {
      exibirToast("Informe o nome da categoria.", "erro");
      return;
    }
    adicionarCategoria({
      nome,
      tipo: el.campoTipo.value,
      icone: el.campoIcone.value.trim() || "🏷️",
      cor: el.campoCor.value,
    });
    exibirToast("Categoria criada.", "sucesso");
    fecharModal();
  });

  el.modal.querySelectorAll("[data-fechar-modal]").forEach((botao) => {
    botao.addEventListener("click", fecharModal);
  });

  // Delegação de evento para excluir categorias nas duas listas
  [el.listaReceita, el.listaDespesa].forEach((lista) => {
    lista.addEventListener("click", (evento) => {
      const botao = evento.target.closest("[data-acao='excluir']");
      if (!botao) return;
      const id = botao.closest("[data-id]").dataset.id;
      if (confirm("Excluir esta categoria? As transações ligadas a ela passarão para \"Outros\".")) {
        removerCategoria(id);
        exibirToast("Categoria excluída.", "sucesso");
      }
    });
  });
}
