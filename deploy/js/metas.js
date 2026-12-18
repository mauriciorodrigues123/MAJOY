/* ============================================================================
   metas.js — View de Metas
   Criação, edição, exclusão e acompanhamento (barra de progresso) das metas.
   ============================================================================ */

import { obterMetas, adicionarMeta, atualizarMeta, removerMeta } from "./estado.js";
import { formatarMoeda, formatarData, escaparHtml } from "./utilitarios.js";
import { exibirToast } from "./notificacoes.js";

/* ---- Elementos do DOM ---- */
const el = {
  grade: document.getElementById("gradeMetas"),
  resumo: document.getElementById("resumoMetasTexto"),
  modal: document.getElementById("modalMeta"),
  form: document.getElementById("formMeta"),
  tituloModal: document.getElementById("tituloModalMeta"),
  campoId: document.getElementById("metaId"),
  campoNome: document.getElementById("metaNome"),
  campoAlvo: document.getElementById("metaAlvo"),
  campoAtual: document.getElementById("metaAtual"),
  campoPrazo: document.getElementById("metaPrazo"),
};

/* ------------------------------------------------------------ Modal */

// Abre o modal para criar uma nova meta
export function abrirNova() {
  el.form.reset();
  el.campoId.value = "";
  el.tituloModal.textContent = "Nova meta";
  abrirModal();
}

// Abre o modal preenchido para editar uma meta
function abrirEdicao(id) {
  const meta = obterMetas().find((m) => m.id === id);
  if (!meta) return;
  el.campoId.value = meta.id;
  el.campoNome.value = meta.nome;
  el.campoAlvo.value = meta.valorAlvo;
  el.campoAtual.value = meta.valorAtual;
  el.campoPrazo.value = meta.prazo || "";
  el.tituloModal.textContent = "Editar meta";
  abrirModal();
}

function abrirModal() {
  el.modal.classList.add("is-aberto");
  el.campoNome.focus();
}

function fecharModal() {
  el.modal.classList.remove("is-aberto");
}

/* ------------------------------------------------------------ Render */

export function renderizar() {
  const metas = obterMetas();

  if (metas.length === 0) {
    el.resumo.textContent = "Defina objetivos e acompanhe seu progresso.";
    el.grade.innerHTML = `
      <div class="estado-vazio">
        <span class="estado-vazio__emoji">🎯</span>
        Nenhuma meta criada ainda. Clique em "Nova meta" para começar.
      </div>`;
    return;
  }

  // Texto de resumo: quantas metas foram concluídas
  const concluidas = metas.filter((m) => m.valorAtual >= m.valorAlvo).length;
  el.resumo.textContent = `${concluidas} de ${metas.length} meta(s) concluída(s).`;

  el.grade.innerHTML = metas
    .map((meta) => {
      const percentual = meta.valorAlvo > 0 ? Math.min(100, (meta.valorAtual / meta.valorAlvo) * 100) : 0;
      const concluida = percentual >= 100;
      return `
        <article class="cartao-meta" data-id="${meta.id}">
          <div class="cartao-meta__topo">
            <div>
              <h3 class="cartao-meta__nome">${escaparHtml(meta.nome)}</h3>
              <p class="cartao-meta__prazo">${meta.prazo ? "Prazo: " + formatarData(meta.prazo) : "Sem prazo definido"}</p>
            </div>
            <span class="cartao-meta__prazo" style="color:${concluida ? "var(--cor-receita)" : "var(--cor-destaque)"}">
              ${concluida ? "✅ Concluída" : percentual.toFixed(0) + "%"}
            </span>
          </div>

          <div class="cartao-meta__valores">
            <span class="cartao-meta__atual">${formatarMoeda(meta.valorAtual)}</span>
            <span class="cartao-meta__alvo">de ${formatarMoeda(meta.valorAlvo)}</span>
          </div>

          <div class="barra-progresso">
            <div class="barra-progresso__preenchimento" style="width:${percentual}%"></div>
            <span class="barra-progresso__percentual" style="color:${percentual > 45 ? "#06131f" : "var(--cor-texto)"}">
              ${percentual.toFixed(0)}%
            </span>
          </div>

          <div class="cartao-meta__acoes">
            <button class="botao-acao" data-acao="depositar" title="Adicionar valor guardado" aria-label="Adicionar valor">
              <svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z"/></svg>
            </button>
            <button class="botao-acao" data-acao="editar" title="Editar" aria-label="Editar meta">
              <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25ZM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z"/></svg>
            </button>
            <button class="botao-acao botao-acao--excluir" data-acao="excluir" title="Excluir" aria-label="Excluir meta">
              <svg viewBox="0 0 24 24"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z"/></svg>
            </button>
          </div>
        </article>`;
    })
    .join("");

  // Anima o preenchimento das barras logo após a renderização
  requestAnimationFrame(() => {
    el.grade.querySelectorAll(".barra-progresso__preenchimento").forEach((barra) => {
      const largura = barra.style.width;
      barra.style.width = "0";
      requestAnimationFrame(() => (barra.style.width = largura));
    });
  });
}

/* ------------------------------------------------------------ Eventos */

export function inicializar() {
  el.form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const dados = {
      nome: el.campoNome.value.trim(),
      valorAlvo: Number(el.campoAlvo.value),
      valorAtual: Number(el.campoAtual.value) || 0,
      prazo: el.campoPrazo.value || "",
    };

    if (!dados.nome || !(dados.valorAlvo > 0)) {
      exibirToast("Informe um nome e um valor alvo válido.", "erro");
      return;
    }

    if (el.campoId.value) {
      atualizarMeta(el.campoId.value, dados);
      exibirToast("Meta atualizada.", "sucesso");
    } else {
      adicionarMeta(dados);
      exibirToast("Meta criada.", "sucesso");
    }
    fecharModal();
  });

  el.modal.querySelectorAll("[data-fechar-modal]").forEach((botao) => {
    botao.addEventListener("click", fecharModal);
  });

  // Ações dos cartões (depositar/editar/excluir) via delegação de evento
  el.grade.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-acao]");
    if (!botao) return;
    const id = botao.closest("[data-id]").dataset.id;

    if (botao.dataset.acao === "editar") {
      abrirEdicao(id);
    } else if (botao.dataset.acao === "depositar") {
      const meta = obterMetas().find((m) => m.id === id);
      const entrada = prompt(`Quanto deseja adicionar à meta "${meta.nome}"?`, "100");
      if (entrada === null) return;
      const valor = Number(String(entrada).replace(",", "."));
      if (!(valor > 0)) {
        exibirToast("Digite um valor válido.", "erro");
        return;
      }
      atualizarMeta(id, { valorAtual: meta.valorAtual + valor });
      exibirToast("Valor adicionado à meta.", "sucesso");
    } else if (botao.dataset.acao === "excluir") {
      if (confirm("Tem certeza que deseja excluir esta meta?")) {
        removerMeta(id);
        exibirToast("Meta excluída.", "sucesso");
      }
    }
  });
}
