// Todos os textos que o aluno vê na tela, em português do Brasil. Base: o protótipo aprovado (prototipos/) com as
// mudanças da AUDITORIA-UX.md, seção 4 (LGM-1.6). Regra: nenhum texto visível fora desta pasta. As mensagens
// prontas ficam em textos/mensagens.ts.

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** O título da tela. P4 do Uriel (19/11/2026): "Empresas do Google Maps"; trocar só aqui. */
const TITULO = "Empresas do Google Maps";
const IMPORTAR = "Importar arquivo do Apify";

export const T = {
  titulo: TITULO,

  /* Busca no topo */
  novaBusca: "Nova busca",
  fecharBusca: "Fechar",
  campoTermo: "O que procurar",
  campoTermoExemplo: "Ex.: dentista, padaria, academia",
  campoCidade: "Cidade",
  campoCidadeExemplo: "Ex.: Ribeirão Preto, SP",
  campoQuantidade: "Quantas empresas",
  buscar: "Buscar",
  buscando: "Buscando…",
  erroTermo: "Digite o que procurar.",
  erroCidade: "Digite a cidade.",
  linkImportarAbaixo: "ou importar arquivo do Apify",

  /* Diálogo de confirmação da busca */
  dlgBuscaTitulo: (n: number, termo: string, cidade: string) => `Buscar até ${n} empresas de “${termo}” em ${cidade}?`,
  dlgBuscaTexto: "Leva de 1 a 3 minutos e usa créditos da sua conta do Apify, o serviço que lê o Google Maps.",
  cancelar: "Cancelar",

  /* Faixa de estado da busca */
  carregandoBusca: (termo: string) => `Procurando “${termo}” no Google Maps… leva de 1 a 3 minutos. Deixe esta tela aberta.`,
  erroBusca: "A busca falhou. Confira o token do Apify em Configurações e tente novamente.",
  erroBuscaLink: IMPORTAR,
  semConexao: "Configure o token da API do Apify em Configurações para habilitar a busca direta.",
  semConexaoLink: IMPORTAR,
  fecharAviso: "Fechar aviso",
  resultado: (novos: number, repetidos: number) => {
    const rep = repetidos === 1 ? "1 já estava lá e não foi repetida." : `${repetidos} já estavam lá e não foram repetidas.`;
    if (!novos) return ["Nenhuma empresa nova.", repetidos ? rep : "", "Tente outra cidade ou outro termo."].filter(Boolean).join(" ");
    const m = novos === 1 ? "1 empresa nova no topo da lista." : `${novos} empresas novas no topo da lista.`;
    return repetidos ? `${m} ${rep}` : m;
  },
  linhasDeFora: "Algumas linhas do arquivo ficaram de fora.",

  /* Carga dos dados */
  carregando: "Carregando…",
  erroCarregar: "Não consegui carregar seus dados.",
  tentarDeNovo: "Tentar de novo",
  erroSalvar: "Não consegui salvar a alteração. Seus dados continuam na lista. Tente de novo.",

  /* Lista */
  tituloLista: "Lista de empresas",
  buscarNaLista: "Achar na lista",
  buscarNaListaExemplo: "Achar na lista pelo nome…",
  faltaChamar: "Falta chamar",
  baixarPlanilha: (n?: number) => (n === undefined ? "Baixar planilha" : `Baixar planilha (${n})`),
  contagem: (total: number, falta: number) => `${plural(total, "empresa", "empresas")} · ${falta} para chamar`,
  listaVazia: "Sua lista está vazia. Busque empresas lá em cima.",
  nadaEncontrado: "Nenhuma empresa com esse nome ou filtro. Limpe a busca ou o filtro.",
  semTelefone: "Sem telefone",
  rotuloContatado: "Contatada",
  rotuloNovo: "Nova",

  /* Selecionar várias e apagar de uma vez */
  selecionar: "Selecionar",
  selecionarTodas: "Selecionar todas",
  apagarSelecionadas: (n: number) => `Apagar selecionadas (${n})`,
  dlgApagarVariasTitulo: (n: number) => (n === 1 ? "Apagar 1 empresa?" : `Apagar ${n} empresas?`),
  dlgApagarVariasTexto: (n: number) => `${n === 1 ? "Ela sai" : "Elas saem"} da lista. Não dá para desfazer.`,

  /* Detalhe */
  detalheVazioComLeads: "Escolha uma empresa na lista.",
  detalheVazioComLeads2: "Os dados da empresa aparecem aqui.",
  passos: ["Digite o que procurar e a cidade.", "Clique em Buscar.", "Chame cada empresa no WhatsApp."],
  voltarLista: "Voltar para a lista",
  apagar: "Apagar",
  telefone: "Telefone",
  site: "Site",
  semSite: "Sem site",
  endereco: "Endereço",
  semEndereco: "Sem endereço",
  nota: "Nota no Google",
  semNota: "Sem nota",
  avaliacoes: (n: number) => (n === 1 ? "avaliação" : "avaliações"),
  mensagemWhats: "Mensagem que vai no WhatsApp",
  mudarMensagem: "Mudar a mensagem",
  fecharEditor: "Fechar",
  objetivo: "Objetivo da mensagem",
  campoMeuNome: "Seu nome (como você se apresenta)",
  campoMeuNomeExemplo: "Ex.: Fernanda, da Agência Ponto",
  campoOferta: "O que você oferece",
  campoOfertaExemplo: "Ex.: criação de sites, seguros, produtos de limpeza",
  campoCaixa: "Sua mensagem ([nome da empresa] vira o nome de cada empresa)",
  abrirWhats: "Abrir no WhatsApp",
  marcarContatado: "Marcar como contatada",
  contatadoFeito: "Contatada ✓",
  proximaEmpresa: "Próxima empresa",
  dicaPreencha: (campo: "meuNome" | "oferta") =>
    `Preencha “${campo === "meuNome" ? "Seu nome" : "O que você oferece"}” para a mensagem sair completa.`,
  dicaFixo: "Número fixo: pode não ter WhatsApp. Se não abrir, ligue.",
  dicaSemTelefone: "Esta empresa não tem telefone no Google. Tente pelo site.",
  dicaSemTelefoneNemSite: "Esta empresa não tem telefone nem site no Google.",
  dicaFimDaLista: "Você chamou todas as empresas desta lista.",

  /* Diálogo de apagar */
  dlgApagarTitulo: "Apagar esta empresa?",
  dlgApagarTexto: (nome: string) => `“${nome}” sai da lista. Não dá para desfazer.`,

  /* Diálogo de importar (plano B) */
  dlgImportarTitulo: IMPORTAR,
  importarPasso1: "Abra o Google Maps no Apify",
  importarPasso2: "Digite o que procura e a cidade e clique em Start.",
  importarPasso3: "Quando terminar, clique em Export, baixe o arquivo e escolha-o aqui.",
  abreEmOutraAba: "(abre numa janela nova)",
  arquivo: "Arquivo",
  importar: "Importar",
  erroImportarVazio: "Escolha um arquivo.",
  erroImportarIlegivel: "Não consegui ler este arquivo. Use o JSON ou o CSV do Apify.",
  erroImportarSemEmpresas: "Não achei empresas neste arquivo. Confira se é o arquivo do Google Maps no Apify.",
  erroAbrirArquivo: "Não consegui abrir o arquivo.",
  termoImportado: "Arquivo importado",

  /* Avisos rápidos */
  avisoContatado: "Marcada como contatada.",
  avisoRitmo: (n: number) => `Você já chamou ${n} empresas hoje. Vá aos poucos para o WhatsApp não bloquear seu número.`,
  avisoDesmarcado: "Voltou para “Falta chamar”.",
  avisoApagado: (nome: string) => `“${nome}” saiu da lista.`,
  avisoApagadas: (n: number) => (n === 1 ? "1 empresa saiu da lista." : `${n} empresas saíram da lista.`),
  avisoSemEmpresasPlanilha: "Não há empresas para baixar.",
  avisoPlanilha: (n: number, filtrada: boolean) =>
    filtrada
      ? `Planilha baixada com ${n === 1 ? "a 1 empresa" : `as ${n} empresas`} da tela. Abre no Excel ou no Google Planilhas.`
      : `Planilha baixada com ${plural(n, "empresa", "empresas")}. Abre no Excel ou no Google Planilhas.`,
} as const;
