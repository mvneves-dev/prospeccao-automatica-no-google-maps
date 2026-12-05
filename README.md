> **Aplicação online:** [https://mvneves-dev.github.io/prospeccao-automatica-no-google-maps/](https://mvneves-dev.github.io/prospeccao-automatica-no-google-maps/)

﻿# Prospecção de Empresas no Google Maps

[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=111)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6.3-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.19-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

Aplicação local-first para buscar empresas por segmento e cidade, organizar contatos encontrados no Google Maps e preparar uma abordagem manual pelo WhatsApp.

## O Problema & A Solução

Encontrar empresas locais e montar listas de prospecção manualmente é repetitivo; listas também acumulam duplicados e informações incompletas. O app busca registros pelo ator Google Maps do Apify, importa arquivos JSON/CSV quando a busca direta não está disponível, remove duplicados e mantém telefone, site, endereço, nota, avaliações e origem da busca. A abordagem é preparada para revisão e envio pelo usuário; o app não dispara mensagens.

## Arquitetura & Decisões Técnicas

- **Local-first:** leads, configuração da busca, textos de abordagem, contagem diária e exclusões são armazenados no `localStorage` com prefixo próprio. O adaptador local publica `StorageEvent` para sincronização entre abas.
- **Camadas:** `src/lib/` mantém contrato de dados, regras de negócio, busca Apify, parsing, deduplicação e CSV; `src/components/` implementa busca, lista, detalhe e diálogos; `src/textos/` concentra as mensagens da interface.
- **TypeScript estrito:** compilação com `strict: true`.
- **Conector explícito:** token e Base URL do Apify podem ser informados na tela de configuração e testados contra `/users/me`; em desenvolvimento, aceitam `VITE_APIFY_API_KEY` e `VITE_APIFY_BASE_URL`.
- **Busca com limites:** a integração inicia uma execução, consulta o estado e lê o dataset com os campos necessários. O diálogo informa quantidade/consumo antes de iniciar; erros oferecem importação de arquivo como alternativa.
- **Contato manual:** mensagens são modelos editáveis por objetivo. Marcar como contatado atualiza um aviso de ritmo; abrir WhatsApp só preenche uma mensagem, sem comprovar envio.
- **Privacidade:** o token salvo no navegador está acessível ao perfil local. Para uma implantação pública, prefira um backend que proteja a credencial e intermedeie chamadas.

```mermaid
flowchart LR
  U[Usuário] --> B[Busca por segmento e cidade]
  B --> C[Confirmação de quantidade e consumo]
  C --> A[API do Apify]
  A --> P[Parser e deduplicação]
  F[Arquivo JSON/CSV] --> P
  P --> L[Lista e ficha de empresas]
  L --> M[Mensagem editável por objetivo]
  M --> W[WhatsApp com texto preparado]
  L --> X[Exportação CSV]
  L --> S[(localStorage)]
  S --> R[Regras de exclusão, origem e ritmo diário]
  I[Configuração do token Apify] --> A
```

## Funcionalidades & Fluxos Principais

- **Busca:** termo, cidade e quantidade; confirmação antes de iniciar; acompanhamento da execução do ator e retorno de novos/repetidos.
- **Importação alternativa:** lê arquivos JSON ou CSV do Apify, contabiliza linhas inválidas e aplica as mesmas regras de deduplicação.
- **Lista e filtros:** pesquisa por nome e opção para mostrar apenas empresas ainda não contatadas; seleção múltipla e remoção confirmada.
- **Ficha da empresa:** telefone, site, endereço, nota e avaliações, origem da busca e próximo contato da lista.
- **Mensagens:** objetivos e texto editáveis com variáveis para nome, apresentação e oferta; link WhatsApp preparado para revisão.
- **Ritmo de contato:** registra marcações por dia local e alerta ao atingir o limite configurado pelo produto.
- **Exportação:** CSV compatível com planilhas, com proteção contra valores interpretados como fórmulas.
- **Configurações do Apify:** API Key, Base URL, salvamento local e teste da conexão.

## Stack Tecnológica

| Tecnologia | Papel | Justificativa |
|---|---|---|
| React 18 | Interface | Componentes e estado da aplicação. |
| TypeScript 5.6 | Tipagem | Contratos de lead, busca, configuração e integração. |
| Vite 5 | Desenvolvimento e build | Servidor local e empacotamento. |
| Lucide React | Ícones | Ícones da busca e ações da lista. |
| date-fns 3 | Datas | Formatação de datas e controle do ritmo diário. |
| React Router DOM 6 | Dependência disponível | O fluxo atual usa uma tela única e estado React. |
| Recharts 2 | Dependência disponível | Não há gráficos ativos no fluxo atual. |
| clsx e tailwind-merge | Dependências disponíveis | Não são necessários aos componentes atuais, que usam CSS próprio. |
| CSS próprio | Estilização | `tema.css` e `tema-detalhe.css` isolam estilos sob a classe da aplicação. |

## Estrutura do Projeto

```text
src/
├── App.tsx                       # Estado da tela e ações de leads/configuração
├── main.tsx                      # Entrada React e folhas de estilo
├── nucleo.ts                     # Persistência local e cliente HTTP do Apify
├── tema.css                      # Estilos da busca, lista e estrutura
├── tema-detalhe.css              # Estilos da ficha e diálogos
├── components/
│   ├── BarraBusca.tsx            # Busca, confirmação e configuração do Apify
│   ├── DetalheLead.tsx           # Ficha e mensagem de contato
│   ├── DialogoImportar.tsx       # Importação de arquivo JSON/CSV
│   ├── DialogoApagar.tsx         # Confirmação de exclusão
│   ├── ListaLeads.tsx            # Lista, filtros e exportação
│   ├── Selecao.tsx               # Ações em vários registros
│   └── ...                       # Diálogos, faixa e ícones
├── lib/
│   ├── apify.ts                  # Execução e consulta ao ator
│   ├── busca.ts                  # Porta do fluxo de busca
│   ├── configuracao.ts           # Persistência reativa das preferências
│   ├── leads.ts                  # Parsing, deduplicação, CSV e exclusões
│   ├── mensagens.ts              # Objetivos e variáveis de abordagem
│   ├── ritmo.ts                  # Contagem diária de contatos
│   ├── telefone.ts               # Normalização e validação telefônica
│   ├── formato.ts                # Filtros e formatação
│   └── tipos.ts                  # Contratos de dados
└── textos/
    ├── apify.ts                  # Mensagens de erro da integração
    ├── mensagens.ts              # Modelos de abordagem
    └── index.ts                  # Textos da interface
```

## Como Executar Localmente

Requer Node.js 20 ou superior.

```bash
git clone <URL_DO_REPOSITORIO>
cd prospeccao-automatica-no-google-maps
npm install
```

Copie `.env.example` para `.env.local` se quiser usar variáveis de ambiente durante o desenvolvimento. Também é possível informar o token na interface. Não exponha tokens em repositórios ou sites públicos.

```bash
npm run dev
npm run build
npx tsc --noEmit
```

O build gera `dist/`. A API do Apify pode impor limites de conta, rede e CORS; a tela também permite importar um resultado JSON/CSV baixado pelo usuário.

## Próximos passos de engenharia

1. Colocar chamadas ao Apify atrás de um backend com credencial protegida e limites por usuário.
2. Adicionar testes automatizados para parser CSV/JSON, deduplicação e proteção de CSV contra fórmulas.
3. Criar paginação e edição em lote para listas maiores.
4. Persistir metadados do envio confirmado separadamente da marcação manual de contato.
