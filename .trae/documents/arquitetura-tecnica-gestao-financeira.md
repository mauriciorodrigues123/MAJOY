# Arquitetura Técnica — Aplicativo de Gestão Financeira Pessoal

## 1. Design da Arquitetura

Aplicação 100% front-end, sem back-end. Todos os dados são persistidos no `localStorage` do navegador. Estrutura em camadas de responsabilidade bem separadas dentro do JavaScript.

```mermaid
graph TD
  A["Camada de Interface (index.html)"] --> B["Camada de Estilo (css)"]
  A --> C["Camada de Lógica (js)"]
  C --> D["Controladores de View (painel, transacoes, metas, categorias)"]
  C --> E["Serviço de Armazenamento (localStorage)"]
  C --> F["Utilitários (formatação, cálculo, gráficos)"]
  E --> G["Dados persistidos no navegador (JSON)"]
```

## 2. Descrição das Tecnologias

- **Frontend**: HTML5 + CSS3 (variáveis CSS, Flexbox/Grid) + JavaScript (ES6+, módulos)
- **Ferramenta de inicialização**: nenhuma — projeto estático puro (sem build), abrível direto no navegador
- **Back-end**: nenhum (opcional futuro)
- **Banco de dados**: nenhum; persistência via `localStorage` (JSON)
- **Gráficos**: renderização nativa em Canvas/SVG via JavaScript, sem bibliotecas externas
- **Fontes**: Google Fonts (Sora + Manrope)

**Estrutura de pastas proposta:**
```
appGestao/
├── index.html              # Estrutura da página única
├── css/
│   ├── variaveis.css       # Tokens de design (cores, fontes, espaçamentos)
│   ├── base.css            # Reset e estilos globais
│   ├── layout.css          # Sidebar, topo e grid principal
│   └── componentes.css     # Cartões, botões, tabela, formulários, modais
├── js/
│   ├── estado.js           # Estado central e persistência (localStorage)
│   ├── utilitarios.js      # Formatação de moeda/data, cálculos, helpers
│   ├── graficos.js         # Renderização dos gráficos (donut e barras)
│   ├── painel.js           # View do painel/dashboard
│   ├── transacoes.js       # View de transações (CRUD)
│   ├── metas.js            # View de metas
│   ├── categorias.js       # View de categorias
│   └── app.js              # Inicialização e navegação entre views
└── .trae/documents/        # Documentação do projeto
```

## 3. Definição das Rotas (Navegação Interna)

Como é uma SPA sem back-end, a "navegação" é feita por hash na URL.

| Rota | Propósito |
|------|-----------|
| `#painel` | Painel com resumo, gráficos e últimas transações |
| `#transacoes` | Cadastro e listagem de transações |
| `#metas` | Definição e acompanhamento de metas |
| `#categorias` | Gerenciamento de categorias |

## 4. Modelo de Dados

### 4.1 Definição do Modelo de Dados

```mermaid
erDiagram
  CATEGORIA ||--o{ TRANSACAO : "classifica"
  CATEGORIA {
    string id
    string nome
    string tipo
    string cor
    string icone
  }
  TRANSACAO {
    string id
    string descricao
    number valor
    string tipo
    string categoriaId
    string data
  }
  META {
    string id
    string nome
    number valorAlvo
    number valorAtual
    string prazo
  }
```

### 4.2 Estrutura dos Dados (JSON no localStorage)

```json
{
  "transacoes": [
    { "id": "t1", "descricao": "Salário", "valor": 5000, "tipo": "receita", "categoriaId": "c1", "data": "2026-12-05" }
  ],
  "categorias": [
    { "id": "c1", "nome": "Salário", "tipo": "receita", "cor": "#2FBF71", "icone": "💼" },
    { "id": "c2", "nome": "Alimentação", "tipo": "despesa", "cor": "#F25C6A", "icone": "🍔" }
  ],
  "metas": [
    { "id": "m1", "nome": "Reserva de emergência", "valorAlvo": 10000, "valorAtual": 2500, "prazo": "2027-06-01" }
  ]
}
```

**Chaves de armazenamento** (dados separados por usuário):
- Dados financeiros: `majoy.dados.<idDoUsuario>` (ex.: `majoy.dados.usuario-mauricio`)
- Contas/usuários: `majoy.usuarios`
- Sessão (quem está logado): `majoy.sessao`

## 5. Autenticação (local)

- **Modelo**: dois usuários fixos criados no primeiro acesso — **Maurício** (`@mauricio`) e **Joyce** (`@joyce`), ambos com a senha padrão `majoy123`.
- **Senha**: nunca é guardada em texto; é armazenada como hash **SHA-256** (`crypto.subtle`), com função de reserva caso o navegador não suporte.
- **Sessão**: o ID do usuário logado é salvo em `majoy.sessao`, permitindo manter o login ao recarregar a página.
- **Isolamento**: cada usuário tem seu próprio conjunto de dados (a chave de dados inclui o ID do usuário), de modo que um não vê nem altera os dados do outro.
- **Funcionalidades**: entrar (login), sair (logout), trocar senha (valida a senha atual) e redefinir senha para o padrão (caso esquecida).
- **Limitação conhecida**: sendo 100% front-end, não é segurança real — alguém com acesso ao navegador poderia inspecionar/editar o `localStorage`. Serve para separar contas no mesmo dispositivo, não para proteger contra acesso técnico.

## 6. Responsabilidades por Módulo JS

| Arquivo | Responsabilidade |
|---------|------------------|
| `auth.js` | Usuários, sessão (login/logout), hash de senha, trocar/redefinir senha |
| `estado.js` | Estado em memória e persistência por usuário (carrega ao logar, salva ao alterar) |
| `utilitarios.js` | Formatar moeda (R$), datas (pt-BR), gerar IDs únicos, somar valores por período |
| `graficos.js` | Desenhar gráfico de rosca (despesas por categoria) e gráfico de barras (fluxo mensal) em Canvas |
| `notificacoes.js` | Exibir notificações temporárias (toasts) |
| `painel.js` | Calcular e renderizar cartões de resumo, gráficos e últimas transações |
| `transacoes.js` | CRUD de transações, aplicar filtros, busca e validação do formulário |
| `metas.js` | CRUD de metas e cálculo de percentual de progresso |
| `categorias.js` | CRUD de categorias |
| `app.js` | Inicialização, fluxo de login/logout, roteamento por hash, eventos globais e export/import |

## 7. Diretrizes de Qualidade

- **Boas práticas**: separação de responsabilidades (cada view em seu arquivo), funções puras em utilitários, uso de `const`/`let`, nomes de variáveis/classes/IDs em **português**.
- **Comentários**: toda função e bloco relevante comentado em português explicando sua finalidade.
- **Acessibilidade**: foco visível, contraste adequado, `aria-label` nos controles interativos e navegação por teclado.
- **Sem dependências externas** além das fontes, mantendo o projeto simples de rodar (basta abrir o `index.html`).
