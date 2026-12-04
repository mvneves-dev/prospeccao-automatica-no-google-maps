// Os textos de erro da busca no Apify (LGM-1.4, AC 8 e 9). Todo erro aponta o plano B "Importar arquivo".
// Os textos de "sem conexão" e o genérico são os da AUDITORIA-UX.md, seção 4 (LGM-1.6, com a C6): vêm do T
// (textos/index.ts), para as duas tabelas não divergirem. Todo link do plano B diz "Importar arquivo do Apify".
import { T } from "./index";

/** Os tipos de falha da busca. A tela escolhe a frase pelo tipo. */
export type TipoDeErroDaBusca =
  | "sem-conexao"
  | "chave"
  | "sem-credito"
  | "limite"
  | "servico"
  | "rede"
  | "falhou"
  | "demorando"
  | "grande"
  | "generico";

/** A frase do erro e o texto do link do plano B. */
export type TextoDeErro = { frase: string; link: string };

const IMPORTAR = T.semConexaoLink;
const OU_IMPORTAR = T.erroBuscaLink;
// No ambiente atual, o Apify é cadastrado na página "Conectores" (menu "Mais opções" ⋯ > "Conectores"): as frases
// citam "o Apify em Conectores", o nome que o aluno vê no menu.

export const ERROS_DA_BUSCA: Record<TipoDeErroDaBusca, TextoDeErro> = {
  "sem-conexao": { frase: T.semConexao, link: IMPORTAR },
  chave: { frase: "O Apify recusou a chave. Confira o token em Configurações e tente de novo.", link: OU_IMPORTAR },
  "sem-credito": { frase: "A conta do Apify está sem crédito. Confira o plano no site do Apify.", link: OU_IMPORTAR },
  limite: { frase: "Muitas buscas em pouco tempo. Espere alguns minutos e tente de novo.", link: OU_IMPORTAR },
  servico: { frase: "O Apify não respondeu agora. Tente de novo em alguns minutos.", link: OU_IMPORTAR },
  rede: { frase: "Sem conexão com a internet. Confira e tente de novo.", link: OU_IMPORTAR },
  falhou: { frase: "A busca no Apify falhou. Tente de novo.", link: OU_IMPORTAR },
  demorando: { frase: "A busca está demorando mais que o normal. Tente de novo ou use Importar arquivo.", link: IMPORTAR },
  grande: { frase: "O resultado ficou grande demais. Escolha uma quantidade menor.", link: OU_IMPORTAR },
  generico: { frase: T.erroBusca, link: OU_IMPORTAR },
};
