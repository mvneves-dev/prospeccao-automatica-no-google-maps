// A faixa de estado da busca e da importação (buscando, resultado, erro e sem conexão), com o link do plano B e o
// botão de fechar. Uma região "status" escondida repete o texto para o leitor de tela.
import { T } from "../textos";
import { IconeFechar } from "./Icones";

export type EstadoDaFaixa = { tipo: "carregando" | "ok" | "erro"; texto: string; link?: string } | null;

type Props = {
  faixa: EstadoDaFaixa;
  onFechar: () => void;
  onImportar: () => void;
};

export default function Faixa({ faixa, onFechar, onImportar }: Props) {
  return (
    <>
      {faixa && (
        <div className={"lgm-faixa lgm-" + faixa.tipo} id="faixa">
          {faixa.tipo === "carregando" && <span className="lgm-giro" aria-hidden="true" />}
          <span className="lgm-faixa-txt">
            {faixa.texto}
            {faixa.link && (
              <>
                {" "}
                <button className="lgm-link" type="button" onClick={onImportar}>
                  {faixa.link}
                </button>
              </>
            )}
          </span>
          {faixa.tipo !== "carregando" && (
            <button className="lgm-icone" type="button" aria-label={T.fecharAviso} onClick={onFechar}>
              <IconeFechar />
            </button>
          )}
        </div>
      )}
      <div className="lgm-sr" role="status" aria-live="polite">
        {faixa ? faixa.texto + (faixa.link ? " " + faixa.link : "") : ""}
      </div>
    </>
  );
}
