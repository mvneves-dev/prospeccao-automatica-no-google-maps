// A porta da busca no Google Maps. A tela só conhece esta porta. Duas implementações:
// - a real (LGM-1.4), dentro do ambiente: criarBuscaReal, com buscarNoApify (lib/apify.ts) e conexoes do ./nucleo;
// - a simulada, só no fork: fica em src/nucleo/, fora do pacote do ambiente (LGM-1.6).
import type { Nucleo } from "./tipos";
import { ALIAS_APIFY, buscarNoApify, type OpcoesDaBusca } from "./apify";
import type { LeadNovo } from "./leads";

export type PedidoBusca = { termo: string; cidade: string; quantidade: number };

/**
 * A busca deu certo, mas o ./nucleo falhou ao gravar as empresas (REL-001 da LGM-1.6). A lista já mostra o que foi
 * gravado; a faixa mostra T.erroSalvar, não a frase de erro da busca.
 */
export class ErroAoSalvar extends Error {}

/** O resultado da busca. Falha de rede ou do Apify chega como erro lançado (a tela mostra a frase de erro). */
export type ResultadoBusca = { tipo: "ok"; leads: LeadNovo[] } | { tipo: "sem-conexao" };

export interface PortaBusca {
  /**
   * O aluno tem o conector do Apify? Consultado no clique em Buscar, antes do diálogo de custo.
   * Sem conector, a tela mostra a frase na hora (decisão do Uriel, 2026-11-19). Antes do clique, nada fala de conexão.
   */
  conectado(): Promise<boolean>;
  /**
   * Busca as empresas. Pode devolver "sem-conexao" se o conector sumir entre o clique e a busca.
   * Na real, as outras falhas chegam como ErroDaBusca (lib/apify.ts), com a frase da tela e o link do plano B.
   */
  buscar(pedido: PedidoBusca): Promise<ResultadoBusca>;
}

/**
 * A busca real no Apify, pelo conexoes do ./nucleo do ambiente.
 * conectado(): só "ausente" no conexoes.estado vira "sem conexão" antes do diálogo. O ZIP exportado não tem estado, e
 * outro estado ou uma falha da consulta deixa a busca seguir: buscar() traduz o erro do conexoes.chamar (o 403 dos
 * planos pagos e o "só funciona com o sistema aberto no ambiente" viram "sem-conexao").
 */
export function criarBuscaReal(nucleo: Pick<Nucleo, "conexoes">, opcoes: OpcoesDaBusca = {}): PortaBusca {
  return {
    async conectado() {
      const { conexoes } = nucleo;
      if (typeof conexoes.estado !== "function") return true;
      try {
        const e = await conexoes.estado(ALIAS_APIFY);
        return e?.estado !== "ausente";
      } catch {
        return true;
      }
    },
    async buscar(pedido) {
      const r = await buscarNoApify(nucleo, pedido, opcoes);
      return r.tipo === "ok" ? { tipo: "ok", leads: r.leads } : r;
    },
  };
}

/** O ./nucleo que a tela usa. `busca` só existe no ./nucleo do fork (a busca simulada); o do ambiente não tem. */
export type NucleoDaTela = Pick<Nucleo, "db"> & { conexoes?: Nucleo["conexoes"]; busca?: PortaBusca };

/** A porta da tela: a do ./nucleo do fork; no ambiente, a real no Apify; sem conexoes, sempre "sem conexão". */
export function portaDoNucleo(nucleo: NucleoDaTela): PortaBusca {
  if (nucleo.busca) return nucleo.busca;
  if (nucleo.conexoes) return criarBuscaReal({ conexoes: nucleo.conexoes });
  return { conectado: async () => false, buscar: async () => ({ tipo: "sem-conexao" }) };
}
