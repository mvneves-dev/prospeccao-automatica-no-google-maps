// Selecionar várias empresas e apagar de uma vez (pedido do Uriel, 2026-11-19). O botão "Selecionar" fica na linha
// dos filtros (ListaLeads); no modo de seleção, cada empresa ganha uma caixinha e esta barra mostra "Selecionar
// todas", "Apagar selecionadas (N)" e "Cancelar". Só contam as empresas visíveis (filtro e busca por nome valem).
// Quem apaga é o App (onApagar), com a mesma regra do apagar de uma: as apagadas não voltam numa busca nova (P5).
import { useCallback, useState } from "react";
import type { Lead } from "../lib/tipos";
import { T } from "../textos";
import Dialogo from "./Dialogo";

/** O estado do modo de seleção: ligado ou não e os ids marcados. */
export function usarSelecao() {
  const [ativa, setAtiva] = useState(false);
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const entrar = useCallback(() => setAtiva(true), []);
  const sair = useCallback(() => {
    setAtiva(false);
    setMarcadas(new Set());
  }, []);
  const alternar = useCallback(
    (id: string) =>
      setMarcadas((s) => {
        const n = new Set(s);
        if (!n.delete(id)) n.add(id);
        return n;
      }),
    [],
  );
  /** Marca todas as recebidas; se todas já estavam marcadas, desmarca. */
  const alternarTodas = useCallback(
    (ids: string[]) =>
      setMarcadas((s) => {
        const todas = ids.length > 0 && ids.every((i) => s.has(i));
        const n = new Set(s);
        for (const i of ids) {
          if (todas) n.delete(i);
          else n.add(i);
        }
        return n;
      }),
    [],
  );
  return { ativa, marcadas, entrar, sair, alternar, alternarTodas };
}

export type Selecao = ReturnType<typeof usarSelecao>;

type Props = {
  selecao: Selecao;
  /** As empresas na tela agora (com o filtro e a busca por nome). */
  visiveis: Lead[];
  ocupado: boolean;
  onApagar: (alvos: Lead[]) => void;
};

export default function BarraSelecao({ selecao, visiveis, ocupado, onApagar }: Props) {
  const [confirmar, setConfirmar] = useState(false);
  const alvos = visiveis.filter((l) => selecao.marcadas.has(l.id));
  const n = alvos.length;
  const todas = visiveis.length > 0 && n === visiveis.length;

  return (
    <div className="lgm-selecao">
      <label className="lgm-marcar-todas">
        <input
          type="checkbox"
          checked={todas}
          disabled={!visiveis.length}
          onChange={() => selecao.alternarTodas(visiveis.map((l) => l.id))}
        />
        {T.selecionarTodas}
      </label>
      <button className="lgm-btn lgm-perigo lgm-peq" type="button" disabled={!n || ocupado} onClick={() => setConfirmar(true)}>
        {T.apagarSelecionadas(n)}
      </button>
      <button className="lgm-btn lgm-sec lgm-peq" type="button" onClick={selecao.sair}>
        {T.cancelar}
      </button>

      <Dialogo aberto={confirmar} onFechar={() => setConfirmar(false)} tituloId="dlgApagarVariasTitulo" titulo={T.dlgApagarVariasTitulo(n)}>
        <p>{T.dlgApagarVariasTexto(n)}</p>
        <div className="lgm-acoes">
          <button className="lgm-btn lgm-sec" type="button" onClick={() => setConfirmar(false)}>
            {T.cancelar}
          </button>
          <button
            className="lgm-btn lgm-perigo"
            type="button"
            disabled={ocupado || !n}
            onClick={() => {
              setConfirmar(false);
              onApagar(alvos);
            }}
          >
            {T.apagar}
          </button>
        </div>
      </Dialogo>
    </div>
  );
}
