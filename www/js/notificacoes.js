/* ============================================================================
   notificacoes.js — Sistema de notificações (toasts)
   Exibe mensagens temporárias de sucesso, erro ou informação no canto da tela.
   ============================================================================ */

import { escaparHtml } from "./utilitarios.js";

/* Container onde as notificações são inseridas */
const area = document.getElementById("areaToasts");

/**
 * Exibe uma notificação temporária.
 * @param {string} mensagem - Texto a ser mostrado.
 * @param {"sucesso"|"erro"|"info"} tipo - Estilo da notificação.
 * @param {number} duracao - Tempo em milissegundos que ela fica visível.
 */
export function exibirToast(mensagem, tipo = "info", duracao = 3200) {
  const toast = document.createElement("div");
  toast.className = `toast toast--${tipo}`;
  toast.innerHTML = `<span>${escaparHtml(mensagem)}</span>`;
  area.appendChild(toast);

  // Remove o toast após o tempo definido, com uma animação de saída
  setTimeout(() => {
    toast.style.transition = "opacity 240ms ease, transform 240ms ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateX(12px)";
    setTimeout(() => toast.remove(), 240);
  }, duracao);
}
