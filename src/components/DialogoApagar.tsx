// O diálogo de apagar uma empresa (LGM-1.6, AC 25). Durante outra gravação, o botão Apagar fica desativado
// (achado REL-002 do gate da LGM-1.3: antes, o diálogo fechava sem apagar).
import type { Lead } from "../lib/tipos";
import { T } from "../textos";
import Dialogo from "./Dialogo";

type Props = {
  alvo?: Lead;
  ocupado: boolean;
  onFechar: () => void;
  onApagar: () => void;
  focoAoFechar: () => HTMLElement | null | undefined;
};

export default function DialogoApagar({ alvo, ocupado, onFechar, onApagar, focoAoFechar }: Props) {
  return (
    <Dialogo aberto={!!alvo} onFechar={onFechar} tituloId="dlgApagarTitulo" titulo={T.dlgApagarTitulo} focoAoFechar={focoAoFechar}>
      <p>{alvo ? T.dlgApagarTexto(alvo.nome) : ""}</p>
      <div className="lgm-acoes">
        <button className="lgm-btn lgm-sec" type="button" onClick={onFechar}>
          {T.cancelar}
        </button>
        <button className="lgm-btn lgm-perigo" type="button" disabled={ocupado} onClick={onApagar}>
          {T.apagar}
        </button>
      </div>
    </Dialogo>
  );
}
