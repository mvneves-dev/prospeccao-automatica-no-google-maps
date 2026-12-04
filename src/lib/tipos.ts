// Os tipos do pacote: o contrato do ./nucleo e os registros da tela. Ficam aqui, em lib/, para o modelo não depender
// de nenhum arquivo de fora dele (LGM-1.6, ARCH-001).
// O contrato é o mesmo formato do ./nucleo do ambiente (ai-ambiente@ce361183, shared/projeto-exportado.ts):
// db.colecao(nome) com listar / criar / atualizar / remover, e conexoes.chamar(alias, { caminho, metodo, consulta, corpo })
// -> { ok, status, dados }, e conexoes.estado?(nome). Duas implementações cumprem este contrato: a simulada
// (testes e desenvolvimento) e a real (o ./nucleo do ambiente).
import type { Objetivo } from "../textos/mensagens";
import type { ChamadasDoDia } from "./ritmo";

/** Os campos que o ./nucleo preenche em todo item salvo. */
export type Registro = {
  id: string;
  criado_em: string;
  atualizado_em: string;
};

/** O que o sistema manda ao criar ou atualizar: o item sem os campos do ./nucleo. */
export type Dados<T extends Registro> = Omit<T, keyof Registro>;

export interface Colecao<T extends Registro> {
  /** Todos os itens, do mais novo para o mais antigo. */
  listar(): Promise<T[]>;
  /** Grava o item e devolve com id, criado_em e atualizado_em preenchidos. */
  criar(dados: Dados<T>): Promise<T>;
  /** Junta os campos ao item e renova atualizado_em. Item que não existe falha. */
  atualizar(id: string, dados: Partial<Dados<T>>): Promise<T>;
  /** Apaga o item. Item que não existe falha. */
  remover(id: string): Promise<void>;
}

export type Metodo = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** O pedido a um serviço de fora. Quem põe a chave é o ambiente; ela nunca passa pelo sistema. */
export type Pedido = {
  caminho?: string;
  metodo?: Metodo;
  consulta?: Record<string, string | number | boolean>;
  corpo?: unknown;
};

/**
 * A resposta de conexoes.chamar: o envelope do ambiente (ambiente/src/conexoes.ts:748, :798, :1048 em ai-ambiente@ce361183).
 * Um 4xx ou 5xx do serviço chega aqui com `ok: false`. Quando a chamada nem sai do ambiente, conexoes.chamar lança Error.
 */
export type RespostaDaConexao<D = unknown> = { ok: boolean; status: number; dados?: D };

/** O estado de uma conexão, como o ./nucleo da prévia do ambiente devolve (estudio-previa.ts:421-432). */
export type EstadoDaConexao = {
  nome: string;
  estado: "vinculada" | "ausente" | "ambigua" | "indisponivel";
  conferido_em: string;
  vinculo?: string;
};

export interface Nucleo {
  db: {
    colecao<T extends Registro>(nome: string): Colecao<T>;
  };
  conexoes: {
    chamar<D = unknown>(alias: string, pedido: Pedido): Promise<RespostaDaConexao<D>>;
    /** Existe na prévia e no publicado do ambiente. Não existe no ZIP exportado (shared/projeto-exportado.ts). */
    estado?(nome: string): Promise<EstadoDaConexao>;
  };
}

/**
 * A coleção das empresas no ./nucleo. Nome próprio (LGM-1.5, pendência P1): na beta do ambiente, "leads" vira os
 * contatos compartilhados da conta; "empresas" fica só neste sistema.
 */
export const COLECAO_EMPRESAS = "empresas";

/** Uma empresa encontrada no Google Maps (pela busca no Apify ou por arquivo importado). */
export type Lead = Registro & {
  nome: string;
  telefone?: string;
  site?: string;
  endereco?: string;
  nota?: number;
  avaliacoes?: number;
  /** O termo da busca (searchString do Apify). Opcional nos importados. */
  termo?: string;
  /** A cidade da busca (city do Apify). Opcional nos importados. */
  cidade?: string;
  contatado?: boolean;
};

/**
 * A configuração do sistema: 1 registro na coleção "configuracao" do ./nucleo (contrato da LGM-1.2). Tudo opcional:
 * o registro da primeira carga nasce vazio e cada campo tem um padrão (LGM-1.6, AC 30).
 */
export type Configuracao = Registro & {
  /** O objetivo escolhido no seletor (padrão: o primeiro, "servico"). */
  objetivo?: Objetivo;
  /** O texto que o aluno editou para cada objetivo, com {nome}, {meu_nome} e {oferta}. Sem edição, vale o roteiro. */
  textos?: Partial<Record<Objetivo, string>>;
  /** "Seu nome (como você se apresenta)". */
  meuNome?: string;
  /** "O que você oferece". */
  oferta?: string;
  /** A última busca feita: os campos voltam com ela. */
  ultimaBusca?: { termo: string; cidade: string };
  /** Quantas empresas foram marcadas como contatadas hoje (aviso de ritmo). */
  chamadasDoDia?: ChamadasDoDia;
  /** As chaves de duplicado (chavesLead) das empresas apagadas: elas não voltam numa busca nova (P5). */
  apagadas?: string[];
};
