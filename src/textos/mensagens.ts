// As 3 mensagens prontas (AUDITORIA-UX.md, seção 3, com a correção C1). Texto copiado letra por letra.
// Pendência P7 do Uriel: ele pode trocar os textos aqui. Os marcadores são guardados como {nome}, {meu_nome} e {oferta};
// na caixa de edição o aluno vê [nome da empresa], [seu nome] e [o que você oferece] (lib/mensagens.ts).

export type Objetivo = "servico" | "parceria" | "produto";

/** A ordem do seletor "Objetivo da mensagem". O primeiro é o padrão. */
export const OBJETIVOS: readonly Objetivo[] = ["servico", "parceria", "produto"];
export const OBJETIVO_PADRAO: Objetivo = "servico";

export const NOMES_DOS_OBJETIVOS: Record<Objetivo, string> = {
  servico: "Oferecer meu serviço",
  parceria: "Propor parceria",
  produto: "Vender um produto",
};

export const ROTEIROS: Record<Objetivo, string> = {
  servico:
    "Olá, {nome}! Aqui é {meu_nome}. Encontrei vocês no Google Maps. Eu trabalho com {oferta}. Posso te mandar uma ideia rápida de como isso ajudaria vocês? Se não fizer sentido, é só me avisar.",
  parceria:
    "Olá, {nome}! Aqui é {meu_nome}. Trabalho com {oferta} e encontrei vocês no Google Maps. Acho que podemos indicar clientes um para o outro. Posso te contar a ideia em 2 minutos? Se não fizer sentido, é só me avisar.",
  produto:
    "Olá, {nome}! Aqui é {meu_nome}. Encontrei vocês no Google Maps. Trabalho com {oferta} para empresas como a de vocês. Com quem eu falo sobre compras aí? Se não for o momento, é só me avisar.",
};

/** Como cada marcador aparece na caixa de edição e na prévia (quando o campo está vazio). */
export const MARCADORES_NA_CAIXA = {
  nome: "[nome da empresa]",
  meuNome: "[seu nome]",
  oferta: "[o que você oferece]",
} as const;
