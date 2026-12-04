// A busca direta no Apify (LGM-1.4). Três passos, cada um uma chamada separada pelo conexoes.chamar do ./nucleo:
//   1. iniciar a execução do ator (POST acts/compass~crawler-google-places/runs);
//   2. consultar a execução até o estado final (GET actor-runs/{id}, com waitForFinish);
//   3. ler os itens do dataset só com os campos usados (GET datasets/{id}/items, com fields).
// Sem run-sync: o ambiente corta cada chamada em 100 s e a resposta em 1,5 MB.
// Fonte dos nomes de campos, caminhos e estados: docs/research/leads-google-maps/apify-api.md (consulta de 2026-11-19).
// Formato da resposta do conexoes.chamar: { ok, status, dados }; erro lançado quando a chamada nem sai do ambiente
// (ai-ambiente@ce361183, supabase/functions/_shared/estudio-previa.ts e ambiente/src/conexoes.ts).
import type { Nucleo, Pedido } from "./tipos";
import { ERROS_DA_BUSCA, type TipoDeErroDaBusca } from "../textos/apify";
import { QUANTIDADES, QUANTIDADE_MAXIMA, juntarSemDuplicados, lerResultado, type LeadNovo } from "./leads";

/* ---------- Constantes (o cálculo está no decision log da story LGM-1.4) ---------- */

/** O nome da conexão no ambiente. */
export const ALIAS_APIFY = "apify";
/** O ator do Google Maps, no formato do caminho REST (dono~nome). */
export const ATOR = "compass~crawler-google-places";
/** A página do mesmo ator no site do Apify (passo 1 do Importar arquivo; risco R5: trocar só aqui). */
export const LINK_DO_ATOR = "https://apify.com/compass/crawler-google-places";
/** Os campos lidos do dataset. Os seis existem na saída oficial do ator. */
export const CAMPOS = ["title", "phone", "website", "address", "totalScore", "reviewsCount"] as const;

/** O ambiente corta cada chamada em 100 s. */
export const TEMPO_DA_CHAMADA_DO_SERVIDOR_S = 100;
/** O ambiente permite 120 chamadas por hora por sistema. */
export const CHAMADAS_POR_HORA = 120;
/** O ambiente recusa resposta acima de 1,5 MB (1.500.000 caracteres, ambiente/src/conexoes.ts). */
export const RESPOSTA_MAXIMA_DA_RESPOSTA = 1_500_000;

/** A espera de cada consulta no servidor do Apify (waitForFinish). O máximo da API é 60 s; sobram 40 s dos 100 s. */
export const ESPERA_POR_CONSULTA_S = 60;
/** O teto de tempo da busca: o dobro dos 3 minutos que a tela promete. */
export const TETO_DE_TEMPO_MS = 6 * 60 * 1000;
/** O teto de consultas: 6 consultas de 60 s cobrem os 6 minutos; mais 2 de folga para respostas antes da hora. */
export const TETO_DE_CONSULTAS = 8;
/** O intervalo mínimo entre duas consultas, para uma resposta antes da hora não gastar consultas em sequência. */
export const INTERVALO_MINIMO_MS = 10_000;
/** O máximo de chamadas de uma busca: iniciar + consultas + ler. */
export const CHAMADAS_POR_BUSCA = 1 + TETO_DE_CONSULTAS + 1;

/* ---------- Estados da execução (F6, F7, F9 da pesquisa) ---------- */

export const ESTADOS_DE_SUCESSO = new Set(["SUCCEEDED"]);
export const ESTADOS_DE_FALHA = new Set(["FAILED", "TIMED-OUT", "ABORTED"]);

/* ---------- Erro da busca ---------- */

/** A falha da busca. A mensagem já é a frase da tela; `link` é o texto do plano B. Nunca carrega a resposta do serviço. */
export class ErroDaBusca extends Error {
  readonly tipo: TipoDeErroDaBusca;
  readonly link: string;
  /** O status HTTP do Apify, quando houve. */
  readonly status?: number;
  constructor(tipo: TipoDeErroDaBusca, status?: number) {
    super(ERROS_DA_BUSCA[tipo].frase);
    this.name = "ErroDaBusca";
    this.tipo = tipo;
    this.link = ERROS_DA_BUSCA[tipo].link;
    if (status !== undefined) this.status = status;
  }
}

/** A falta de conexão, pelas frases do ambiente (conexão não cadastrada, não conectada, plano sem conexões, fora do ambiente). */
const SEM_CONEXAO =
  /ainda não foi (cadastrada|conectada)|ainda não está pronta|não existe mais|saiu da sua conta|fazem parte dos planos pagos|só funcionam? com o sistema aberto no ambiente/i;
/** Limite de chamadas do ambiente (do sistema ou da conta). Vem antes da falta de conexão: a frase do teste cita os planos pagos. */
const LIMITE = /limite de chamadas|chamadas por hora|ações do dia/i;
const GRANDE = /1,5 MB/i;
const DEMOROU = /demorou mais de 100 segundos/i;
const REDE = /sem conexão com a internet|não deu pra falar com o serviço|não deu para falar com o serviço|failed to fetch|networkerror|load failed/i;

/** O tipo de falha de um erro lançado pelo conexoes.chamar (a chamada nem chegou ao Apify, ou o ambiente cortou). */
export function tipoDoErroLancado(e: unknown): TipoDeErroDaBusca {
  if (e instanceof ErroDaBusca) return e.tipo;
  const m = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  if (LIMITE.test(m)) return "limite";
  if (SEM_CONEXAO.test(m)) return "sem-conexao";
  if (GRANDE.test(m)) return "grande";
  if (DEMOROU.test(m)) return "demorando";
  if (REDE.test(m)) return "rede";
  return "generico";
}

/** O tipo de falha de uma resposta do Apify com status de erro. */
export function tipoDoStatus(status: number): TipoDeErroDaBusca {
  if (status === 401 || status === 403) return "chave";
  if (status === 402) return "sem-credito";
  if (status === 429) return "limite";
  if (status >= 500) return "servico";
  return "generico";
}

/* ---------- Contador de chamadas da hora ---------- */

export interface ContadorDeChamadas {
  /** Quantas chamadas ainda cabem na hora corrida. */
  livres(): number;
  /** Conta uma chamada agora. */
  contar(): void;
}

/** Contador em janela corrida de 1 hora. O ambiente também conta; este evita começar uma busca que não pode terminar. */
export function criarContadorDeChamadas(agora: () => number = Date.now, limite = CHAMADAS_POR_HORA): ContadorDeChamadas {
  const feitas: number[] = [];
  const limpar = () => {
    const corte = agora() - 60 * 60 * 1000;
    while (feitas.length && feitas[0] <= corte) feitas.shift();
  };
  return {
    livres() {
      limpar();
      return Math.max(0, limite - feitas.length);
    },
    contar() {
      limpar();
      feitas.push(agora());
    },
  };
}

/** O contador da página: o sistema roda numa página só do navegador. */
export const contadorDaPagina = criarContadorDeChamadas();

/* ---------- Busca ---------- */

export type PedidoDeBusca = { termo: string; cidade: string; quantidade: number };

export type ResultadoDaBusca =
  | {
      tipo: "ok";
      /** Os leads da busca, sem duplicados entre si nem com os `salvos`, com termo e cidade. */
      leads: LeadNovo[];
      /** Quantos vieram repetidos. */
      repetidos: number;
      /** Quantas chamadas a busca usou. */
      chamadas: number;
      /** O tamanho, em bytes (UTF-8), dos itens lidos do dataset. */
      bytes: number;
    }
  | { tipo: "sem-conexao" };

export type OpcoesDaBusca = {
  /** Os leads já salvos, para tirar duplicados. */
  salvos?: Pick<LeadNovo, "nome" | "telefone" | "site" | "endereco">[];
  /** O relógio, em ms. Padrão: Date.now. */
  agora?: () => number;
  /** A espera entre consultas. Padrão: setTimeout. */
  esperar?: (ms: number) => Promise<void>;
  /** O contador da hora. Padrão: o da página. */
  contador?: ContadorDeChamadas;
  /**
   * As quantidades aceitas. Padrão: as do seletor da tela (QUANTIDADES). Só a rodada real (scripts/rodada-real.mjs)
   * troca, para pedir 3 empresas (orçamento do Uriel, 2026-11-19).
   */
  quantidades?: readonly number[];
};

/** A resposta do conexoes.chamar, lida sem confiar no formato (o envelope { ok, status, dados } do ambiente). */
type RespostaLida = { ok?: unknown; status?: unknown; dados?: unknown };
type Execucao = { id: string; status: string; defaultDatasetId: string };

const esperarPadrao = (ms: number) => new Promise<void>((pronto) => setTimeout(pronto, ms));

/** O corpo da execução: termo, local e quantidade, com tudo que encarece desligado de forma explícita. */
export function montarEntrada({ termo, cidade, quantidade }: PedidoDeBusca) {
  return {
    searchStringsArray: [termo],
    locationQuery: `${cidade}, Brasil`,
    maxCrawledPlacesPerSearch: quantidade,
    language: "pt-BR",
    scrapePlaceDetailPage: false,
    maxReviews: 0,
    maxImages: 0,
    scrapeContacts: false,
    maximumLeadsEnrichmentRecords: 0,
  };
}

function lerExecucao(dados: unknown): Execucao | null {
  const d = (dados as { data?: Record<string, unknown> } | null)?.data;
  if (!d || typeof d !== "object") return null;
  const { id, status, defaultDatasetId } = d;
  if (typeof id !== "string" || !id || typeof status !== "string" || typeof defaultDatasetId !== "string" || !defaultDatasetId)
    return null;
  return { id, status, defaultDatasetId };
}

/** Um id do Apify vai no caminho: só letras, números, `_`, `-` e `~`. Outro formato é resposta estranha. */
const ID_SEGURO = /^[A-Za-z0-9_~-]{1,100}$/;

/**
 * Busca as empresas no Apify. Devolve os leads novos, ou "sem-conexao" quando o aluno não tem o conector.
 * Qualquer outra falha chega como ErroDaBusca, com a frase da tela e o plano B.
 */
export async function buscarNoApify(
  nucleo: Pick<Nucleo, "conexoes">,
  pedido: PedidoDeBusca,
  opcoes: OpcoesDaBusca = {},
): Promise<ResultadoDaBusca> {
  const termo = pedido.termo.trim();
  const cidade = pedido.cidade.trim();
  const { quantidade } = pedido;
  if (!termo || !cidade) throw new RangeError("A busca precisa de termo e cidade.");
  const aceitas: readonly number[] = opcoes.quantidades ?? QUANTIDADES;
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > QUANTIDADE_MAXIMA || !aceitas.includes(quantidade)) throw new RangeError(`Quantidade fora do seletor: ${quantidade}.`);

  const agora = opcoes.agora ?? Date.now;
  const esperar = opcoes.esperar ?? esperarPadrao;
  const contador = opcoes.contador ?? contadorDaPagina;
  if (contador.livres() < CHAMADAS_POR_BUSCA) throw new ErroDaBusca("limite");

  let chamadas = 0;
  /** Uma chamada ao Apify: conta, chama e traduz a falha. Devolve só `dados` de uma resposta ok. */
  const chamar = async (p: Pedido): Promise<unknown> => {
    contador.contar();
    chamadas++;
    let r: RespostaLida;
    try {
      r = await nucleo.conexoes.chamar(ALIAS_APIFY, p);
    } catch (e) {
      throw new ErroDaBusca(tipoDoErroLancado(e));
    }
    if (!r || typeof r !== "object") throw new ErroDaBusca("generico");
    const status = typeof r.status === "number" ? r.status : 0;
    if (r.ok !== true) throw new ErroDaBusca(tipoDoStatus(status), status || undefined);
    return r.dados;
  };

  try {
    const inicio = agora();
    // 1. Iniciar. O timeout da execução é o teto da busca: o Apify para sozinho e não gasta crédito depois.
    let execucao = lerExecucao(
      await chamar({
        caminho: `acts/${ATOR}/runs`,
        metodo: "POST",
        consulta: { timeout: TETO_DE_TEMPO_MS / 1000, maxItems: quantidade },
        corpo: montarEntrada({ termo, cidade, quantidade }),
      }),
    );
    if (!execucao || !ID_SEGURO.test(execucao.id) || !ID_SEGURO.test(execucao.defaultDatasetId)) throw new ErroDaBusca("generico");

    // 2. Consultar até o estado final, dentro dos tetos.
    let consultas = 0;
    let ultimaConsulta = -Infinity;
    while (!ESTADOS_DE_SUCESSO.has(execucao.status)) {
      if (ESTADOS_DE_FALHA.has(execucao.status)) throw new ErroDaBusca("falhou");
      const passou = agora() - inicio;
      if (consultas >= TETO_DE_CONSULTAS || passou >= TETO_DE_TEMPO_MS) throw new ErroDaBusca("demorando");
      const falta = INTERVALO_MINIMO_MS - (agora() - ultimaConsulta);
      if (falta > 0) await esperar(falta);
      const restante = TETO_DE_TEMPO_MS - (agora() - inicio);
      if (restante <= 0) throw new ErroDaBusca("demorando");
      consultas++;
      ultimaConsulta = agora();
      const id = execucao.id;
      const nova = lerExecucao(
        await chamar({
          caminho: `actor-runs/${id}`,
          metodo: "GET",
          consulta: { waitForFinish: Math.max(1, Math.min(ESPERA_POR_CONSULTA_S, Math.ceil(restante / 1000))) },
        }),
      );
      if (!nova || nova.id !== id || !ID_SEGURO.test(nova.defaultDatasetId)) throw new ErroDaBusca("generico");
      execucao = nova;
    }

    // 3. Ler os itens, só com os campos usados.
    const itens = await chamar({
      caminho: `datasets/${execucao.defaultDatasetId}/items`,
      metodo: "GET",
      consulta: { format: "json", clean: 1, fields: CAMPOS.join(","), limit: quantidade },
    });
    if (!Array.isArray(itens)) throw new ErroDaBusca("generico");
    const texto = JSON.stringify(itens.slice(0, quantidade));
    const bytes = new TextEncoder().encode(texto).length;
    if (bytes > RESPOSTA_MAXIMA_DA_RESPOSTA) throw new ErroDaBusca("grande");

    // 4. Converter (mesma regra do Importar arquivo), guardar termo e cidade, tirar duplicados.
    const lidos = lerResultado(texto).map((l) => ({ ...l, termo, cidade }));
    const { novos, repetidos } = juntarSemDuplicados(lidos, opcoes.salvos ?? []);
    return { tipo: "ok", leads: novos, repetidos, chamadas, bytes };
  } catch (e) {
    if (e instanceof ErroDaBusca && e.tipo === "sem-conexao") return { tipo: "sem-conexao" };
    if (e instanceof ErroDaBusca) throw e;
    throw new ErroDaBusca("generico");
  }
}
