// O registro de configuração da tela (LGM-1.6, AC 30): 1 registro na coleção "configuracao" do ./nucleo, com o
// objetivo, os textos por objetivo, a apresentação, a última busca, a contagem do dia e as empresas apagadas.
// A tela muda o registro na hora; a gravação no ./nucleo vai em fila (na ordem) e, para o que o aluno digita, espera
// uma pausa curta. Ao sair da tela, grava o que falta.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Colecao, Configuracao, Dados } from "./tipos";

/** A pausa da digitação antes de gravar, em ms. */
export const ESPERA_AO_DIGITAR = 400;

type Mudanca = Partial<Dados<Configuracao>>;

export function usarConfiguracao(configDb: Colecao<Configuracao>, aoFalhar: () => void) {
  const [config, setConfig] = useState<Configuracao | null>(null);
  const atual = useRef<Configuracao | null>(null);
  const pendente = useRef<Mudanca>({});
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const falhou = useRef(aoFalhar);
  falhou.current = aoFalhar;

  /** Grava agora o que estiver pendente. */
  const gravar = useCallback(() => {
    clearTimeout(espera.current);
    espera.current = undefined;
    const c = atual.current;
    const dados = pendente.current;
    pendente.current = {};
    if (!c || !Object.keys(dados).length) return;
    // O id vai numa variável de propósito: assim o gerar-jornada21.mjs do ambiente não prende a revisão lida na carga.
    // Na cópia da beta, o ./nucleo guarda a revisão da última gravação e a usa na próxima (LGM-1.5).
    const id = c.id;
    fila.current = fila.current.then(() => configDb.atualizar(id, dados)).catch(() => falhou.current());
  }, [configDb]);

  /** O registro que veio da carga. */
  const carregada = useCallback((c: Configuracao) => {
    atual.current = c;
    setConfig(c);
  }, []);

  /** Muda campos do registro. `adiar` espera a pausa da digitação antes de gravar. */
  const mudar = useCallback(
    (m: Mudanca | ((c: Configuracao) => Mudanca), adiar = false) => {
      const c = atual.current;
      if (!c) return;
      const parcial = typeof m === "function" ? m(c) : m;
      const novo = { ...c, ...parcial };
      atual.current = novo;
      setConfig(novo);
      pendente.current = { ...pendente.current, ...parcial };
      clearTimeout(espera.current);
      if (adiar) espera.current = setTimeout(gravar, ESPERA_AO_DIGITAR);
      else gravar();
    },
    [gravar],
  );

  // Ao sair da tela, grava o que falta.
  useEffect(() => () => gravar(), [gravar]);

  return { config, carregada, mudar };
}
