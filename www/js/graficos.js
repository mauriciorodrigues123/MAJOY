/* ============================================================================
   graficos.js — Renderização dos gráficos em Canvas (sem bibliotecas externas)
   - desenharRosca: distribuição das despesas por categoria (gráfico de rosca)
   - desenharBarras: fluxo de receitas x despesas dos últimos meses
   ============================================================================ */

import { nomeDoMesCurto } from "./utilitarios.js";

/* Cores base usadas no desenho */
const COR_TEXTO_TENUE = "#5f7688";
const COR_GRADE = "rgba(36, 69, 95, 0.6)";
const COR_RECEITA = "#2fbf71";
const COR_DESPESA = "#f25c6a";

// Ajusta a resolução do canvas para telas de alta densidade (retina)
function prepararCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const largura = canvas.clientWidth || canvas.width;
  const altura = canvas.clientHeight || canvas.height;
  canvas.width = largura * dpr;
  canvas.height = altura * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, largura, altura);
  return { ctx, largura, altura };
}

/* ------------------------------------------------------------ Gráfico de rosca */

// dados: [{ nome, valor, cor }]
export function desenharRosca(canvas, dados) {
  const { ctx, largura, altura } = prepararCanvas(canvas);
  const centroX = largura / 2;
  const centroY = altura / 2;
  const raioExterno = Math.min(largura, altura) / 2 - 6;
  const espessura = raioExterno * 0.34;
  const raioInterno = raioExterno - espessura;

  const total = dados.reduce((soma, d) => soma + d.valor, 0);

  // Sem dados: desenha apenas um anel cinza de fundo
  if (total <= 0) {
    ctx.beginPath();
    ctx.arc(centroX, centroY, (raioExterno + raioInterno) / 2, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(36, 69, 95, 0.5)";
    ctx.lineWidth = espessura;
    ctx.stroke();
    return;
  }

  // Desenha cada fatia proporcional ao seu valor
  let anguloInicial = -Math.PI / 2; // começa no topo
  dados.forEach((fatia) => {
    const angulo = (fatia.valor / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(centroX, centroY, (raioExterno + raioInterno) / 2, anguloInicial, anguloInicial + angulo);
    ctx.strokeStyle = fatia.cor;
    ctx.lineWidth = espessura;
    ctx.lineCap = "butt";
    ctx.stroke();
    anguloInicial += angulo;
  });
}

/* ------------------------------------------------------------ Gráfico de barras */

// dados: [{ chaveMes, rotulo, receita, despesa }]
export function desenharBarras(canvas, dados) {
  const { ctx, largura, altura } = prepararCanvas(canvas);

  const margem = { topo: 20, direita: 12, baixo: 34, esquerda: 8 };
  const areaLargura = largura - margem.esquerda - margem.direita;
  const areaAltura = altura - margem.topo - margem.baixo;

  // Descobre o maior valor para escalar as barras
  const maiorValor = Math.max(1, ...dados.map((d) => Math.max(d.receita, d.despesa)));

  // Linhas de grade horizontais (4 níveis)
  const niveis = 4;
  ctx.strokeStyle = COR_GRADE;
  ctx.lineWidth = 1;
  ctx.fillStyle = COR_TEXTO_TENUE;
  ctx.font = "11px Manrope, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= niveis; i++) {
    const y = margem.topo + (areaAltura / niveis) * i;
    ctx.beginPath();
    ctx.moveTo(margem.esquerda, y);
    ctx.lineTo(largura - margem.direita, y);
    ctx.stroke();
    // Rótulo do valor à esquerda da grade (em milhares)
    const valor = maiorValor * (1 - i / niveis);
    if (i < niveis) {
      ctx.fillText(formatarMilhar(valor), margem.esquerda + 44, y);
    }
  }

  // Layout dos grupos de barras
  const grupoLargura = areaLargura / dados.length;
  const barraLargura = Math.min(16, grupoLargura / 3.2);
  const espacoInterno = 4;

  dados.forEach((grupo, indice) => {
    const centroGrupo = margem.esquerda + grupoLargura * indice + grupoLargura / 2;

    // Barra de receita (à esquerda do centro do grupo)
    const alturaReceita = (grupo.receita / maiorValor) * areaAltura;
    desenharBarra(
      ctx,
      centroGrupo - barraLargura - espacoInterno / 2,
      margem.topo + areaAltura - alturaReceita,
      barraLargura,
      alturaReceita,
      COR_RECEITA
    );

    // Barra de despesa (à direita do centro do grupo)
    const alturaDespesa = (grupo.despesa / maiorValor) * areaAltura;
    desenharBarra(
      ctx,
      centroGrupo + espacoInterno / 2,
      margem.topo + areaAltura - alturaDespesa,
      barraLargura,
      alturaDespesa,
      COR_DESPESA
    );

    // Rótulo do mês abaixo do grupo
    ctx.fillStyle = COR_TEXTO_TENUE;
    ctx.font = "11px Manrope, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(nomeDoMesCurto(grupo.chaveMes), centroGrupo, altura - margem.baixo + 8);
  });
}

// Desenha uma única barra com cantos arredondados no topo
function desenharBarra(ctx, x, y, largura, altura, cor) {
  if (altura < 1) altura = 1;
  const raio = Math.min(largura / 2, 6);
  ctx.beginPath();
  ctx.moveTo(x, y + altura);
  ctx.lineTo(x, y + raio);
  ctx.quadraticCurveTo(x, y, x + raio, y);
  ctx.lineTo(x + largura - raio, y);
  ctx.quadraticCurveTo(x + largura, y, x + largura, y + raio);
  ctx.lineTo(x + largura, y + altura);
  ctx.closePath();
  ctx.fillStyle = cor;
  ctx.fill();
}

// Formata valores grandes como "5,2k" para os rótulos do eixo
function formatarMilhar(valor) {
  if (valor >= 1000) return `${(valor / 1000).toFixed(1).replace(".", ",")}k`;
  return Math.round(valor).toString();
}
