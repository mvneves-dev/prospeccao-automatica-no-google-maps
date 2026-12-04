// As mensagens prontas (LGM-1.6, AC 1 a 8): o texto de cada objetivo, a troca dos marcadores entre a forma guardada
// ({nome}, {meu_nome}, {oferta}) e a forma da caixa ([nome da empresa], [seu nome], [o que você oferece]), a prévia
// e a proteção que não deixa sair mensagem com a apresentação vazia.
import { MARCADORES_NA_CAIXA as M, OBJETIVOS, OBJETIVO_PADRAO, ROTEIROS, type Objetivo } from "../textos/mensagens";

/** Os dados do aluno que entram na mensagem. */
export type Apresentacao = { meuNome?: string; oferta?: string };

/** O campo da apresentação que falta preencher. */
export type CampoDaApresentacao = "meuNome" | "oferta";

const GUARDADOS: [RegExp, string][] = [
  [/\{nome\}/g, M.nome],
  [/\{meu_nome\}/g, M.meuNome],
  [/\{oferta\}/g, M.oferta],
];

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const NA_CAIXA: [RegExp, string][] = [
  [new RegExp(escapar(M.nome), "gi"), "{nome}"],
  [new RegExp(escapar(M.meuNome), "gi"), "{meu_nome}"],
  [new RegExp(escapar(M.oferta), "gi"), "{oferta}"],
];

/** O texto guardado na forma que o aluno vê na caixa. */
export function paraCaixa(guardado: string) {
  return GUARDADOS.reduce((t, [re, v]) => t.replace(re, () => v), guardado);
}

/** O texto da caixa na forma guardada. `{nome}` digitado direto continua valendo. */
export function daCaixa(caixa: string) {
  return NA_CAIXA.reduce((t, [re, v]) => t.replace(re, () => v), caixa);
}

/** O objetivo salvo, ou o padrão quando falta ou é desconhecido. */
export function objetivoValido(o?: string): Objetivo {
  return (OBJETIVOS as readonly string[]).includes(o ?? "") ? (o as Objetivo) : OBJETIVO_PADRAO;
}

/** O texto do objetivo: o que o aluno editou para ele ou, sem edição, o roteiro pronto. Cada objetivo guarda o seu. */
export function textoDoObjetivo(textos: Partial<Record<Objetivo, string>> | undefined, objetivo: Objetivo) {
  const t = textos?.[objetivo];
  return typeof t === "string" ? t : ROTEIROS[objetivo];
}

/**
 * A mensagem pronta para a empresa. Campo vazio fica como o marcador entre colchetes (a prévia mostra assim).
 * As trocas usam função: `$&` num nome sai igual.
 */
export function montarMensagem(modelo: string, nomeDaEmpresa: string, a: Apresentacao) {
  const meuNome = a.meuNome?.trim() || M.meuNome;
  const oferta = a.oferta?.trim() || M.oferta;
  return modelo
    .replace(/\{nome\}/g, () => nomeDaEmpresa)
    .replace(/\{meu_nome\}/g, () => meuNome)
    .replace(/\{oferta\}/g, () => oferta);
}

/** O primeiro campo da apresentação que o texto usa e está vazio. `null` quando a mensagem pode sair. */
export function campoQueFalta(modelo: string, a: Apresentacao): CampoDaApresentacao | null {
  if (modelo.includes("{meu_nome}") && !a.meuNome?.trim()) return "meuNome";
  if (modelo.includes("{oferta}") && !a.oferta?.trim()) return "oferta";
  return null;
}

/** A apresentação está incompleta (o editor já abre com os 2 campos, C3). */
export const apresentacaoIncompleta = (a: Apresentacao) => !a.meuNome?.trim() || !a.oferta?.trim();
