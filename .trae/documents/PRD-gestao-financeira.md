# PRD — Aplicativo de Gestão Financeira Pessoal

## 1. Visão Geral do Produto

Aplicativo web de gestão financeira pessoal que centraliza receitas, despesas, metas e categorias em um único painel visual e intuitivo.
- **Propósito**: ajudar o usuário a registrar, visualizar e entender sua situação financeira, controlando o saldo em tempo real.
- **Público-alvo**: pessoas físicas que querem organizar o orçamento de forma simples, sem ferramentas complexas.
- **Proposta de valor**: interface clara, totalmente offline (dados salvos no navegador), rápida e sem cadastro.

## 2. Funcionalidades Principais

### 2.1 Papéis de Usuário
| Papel | Forma de Acesso | Permissões Principais |
|-------|-----------------|-----------------------|
| Usuário único | Sem login (acesso local) | Gerenciar 100% dos próprios dados financeiros |

### 2.2 Módulos de Funcionalidade
O app é uma **Single Page Application** (página única) organizada em 4 áreas acessadas pela barra lateral:
1. **Painel (Dashboard)**: cartões de resumo, gráficos e últimas transações
2. **Transações**: cadastro, edição, exclusão, filtro e busca de lançamentos
3. **Metas**: definição e acompanhamento de metas de economia
4. **Categorias**: gerenciamento de categorias de receita e despesa

### 2.3 Detalhes das Páginas
| Página | Módulo | Descrição da funcionalidade |
|--------|--------|-----------------------------|
| Painel | Cartões de resumo | Exibir saldo total, total de receitas e total de despesas do período/mês atual, com variação em relação ao mês anterior |
| Painel | Gráfico de despesas por categoria | Gráfico de rosca (donut) mostrando a distribuição das despesas por categoria |
| Painel | Gráfico de fluxo mensal | Gráfico de barras comparando receitas x despesas dos últimos 6 meses |
| Painel | Últimas transações | Lista das 5 transações mais recentes com categoria, data e valor |
| Transações | Formulário | Adicionar/editar transação com descrição, valor, tipo (receita/despesa), categoria e data |
| Transações | Lista | Tabela com todas as transações, ordenável por data/valor, com busca por texto |
| Transações | Filtros | Filtrar por tipo (receita/despesa), categoria e mês |
| Transações | Ações | Editar e excluir cada transação, com confirmação |
| Metas | Formulário de meta | Criar meta com nome, valor-alvo, valor já guardado e prazo |
| Metas | Cartões de meta | Barra de progresso visual mostrando quanto falta para atingir cada meta |
| Categorias | Lista de categorias | Exibir categorias separadas em receita/despesa, com ícone e cor |
| Categorias | Formulário | Adicionar/excluir categoria personalizada (nome, tipo, cor, ícone/emoji) |
| Global | Persistência | Salvar e carregar todos os dados no `localStorage` do navegador |
| Global | Exportação/Importação | Exportar dados em JSON e importar backup de um arquivo JSON |

## 3. Processo Principal

O fluxo central do usuário: ao abrir o app, ele vê o painel com seu resumo financeiro; navega para "Transações" para registrar uma nova receita ou despesa; o painel e os gráficos são atualizados automaticamente; ele acompanha suas metas e organiza suas categorias.

```mermaid
graph TD
  A["Usuário abre o app"] --> B["Painel carrega dados do localStorage"]
  B --> C{"O que deseja fazer?"}
  C -->|"Registrar lançamento"| D["Ir para Transações"]
  D --> E["Preencher formulário e salvar"]
  E --> F["Recalcular saldo e gráficos"]
  C -->|"Acompanhar meta"| G["Ir para Metas"]
  G --> H["Ver progresso das metas"]
  C -->|"Organizar"| I["Ir para Categorias"]
  I --> J["Gerenciar categorias"]
  F --> K["Dados salvos no localStorage"]
  H --> K
  J --> K
```

## 4. Design da Interface

### 4.1 Estilo de Design
- **Direção estética**: "financeiro refinado e editorial" — sóbrio, confiável e premium, sem parecer um painel genérico.
- **Paleta de cores** (cara de gestão financeira):
  - Fundo principal: azul-petróleo profundo `#0B1A2A`
  - Superfícies/cartões: `#142839`
  - Acento positivo (receita): verde esmeralda `#2FBF71`
  - Acento negativo (despesa): coral/vermelho `#F25C6A`
  - Acento dourado (destaques/números): âmbar `#E8B44C`
  - Texto primário: `#E8EEF5` · Texto secundário: `#8CA0B3`
- **Estilo dos botões**: arredondados (raio 12–16px), com sombra suave e micro-animação no hover; botão primário verde/dourado.
- **Fontes**: títulos em "Sora" (geométrica, moderna) e corpo/números em "Manrope" (limpa, com algarismos tabulares para valores).
- **Layout**: sidebar fixa à esquerda + área de conteúdo em grid de cartões.
- **Ícones/emoji**: uso de emojis para categorias e ícones de traço simples na navegação.

### 4.2 Visão Geral do Design das Páginas
| Página | Módulo | Elementos de UI |
|--------|--------|-----------------|
| Painel | Cartões de resumo | Cartões com borda sutil, número grande em âmbar/verde/coral, seta de variação, animação de entrada escalonada |
| Painel | Gráficos | Donut (Canvas/SVG) e barras; cores da paleta; legenda com categorias |
| Transações | Tabela | Linhas zebradas sutis, hover destacando a linha, badges coloridas de tipo |
| Metas | Cartões | Barra de progresso animada preenchendo, percentual central |
| Categorias | Grade | Cartões com emoji + cor de fundo translúcida por tipo |
| Global | Navegação | Sidebar com item ativo destacado por barra lateral colorida |

### 4.3 Responsividade
Desktop-first com adaptação para mobile: sidebar colapsa em barra superior/menu hambúrguer, grids passam para coluna única e a tabela vira lista de cartões em telas pequenas.

### 4.4 Detalhes Visuais
Textura de "grão" sutil (noise) sobre o fundo, gradiente radial suave atrás do painel e sombras em camadas para dar profundidade. Cursor e estados de foco acessíveis.
