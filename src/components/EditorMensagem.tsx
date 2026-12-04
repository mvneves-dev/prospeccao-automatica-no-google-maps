// A mensagem que vai no WhatsApp (LGM-1.6, AC 1 a 8): o título com o link "Mudar a mensagem", o seletor
// "Objetivo da mensagem" acima da prévia, a prévia em balão e o editor (Seu nome, O que você oferece, Sua mensagem).
// Na caixa, os marcadores aparecem como [nome da empresa], [seu nome] e [o que você oferece] (lib/mensagens.ts).
import { useEffect, useRef, useState } from "react";
import { daCaixa, paraCaixa, type Apresentacao, type CampoDaApresentacao } from "../lib/mensagens";
import { T } from "../textos";
import { NOMES_DOS_OBJETIVOS, OBJETIVOS, type Objetivo } from "../textos/mensagens";

type Props = {
  aberto: boolean;
  onAlternar: () => void;
  objetivo: Objetivo;
  onObjetivo: (o: Objetivo) => void;
  /** O texto do objetivo, na forma guardada ({nome}, {meu_nome}, {oferta}). */
  modelo: string;
  onModelo: (guardado: string) => void;
  apresentacao: Apresentacao;
  onApresentacao: (a: Apresentacao) => void;
  /** A mensagem pronta para a empresa. */
  previa: string;
  /** Pede o foco num campo da apresentação (a proteção do AC 7). `n` muda a cada pedido. */
  foco?: { campo: CampoDaApresentacao; n: number };
};

/** A caixa guarda o que o aluno digita: a troca de marcadores não mexe no cursor. Volta ao trocar o objetivo. */
function CaixaDaMensagem({ modelo, onModelo }: Pick<Props, "modelo" | "onModelo">) {
  const [caixa, setCaixa] = useState(() => paraCaixa(modelo));
  return (
    <label className="lgm-campo">
      <span>{T.campoCaixa}</span>
      <textarea
        id="modelo"
        rows={5}
        value={caixa}
        onChange={(e) => {
          setCaixa(e.target.value);
          onModelo(daCaixa(e.target.value));
        }}
      />
    </label>
  );
}

export default function EditorMensagem(p: Props) {
  const meuNomeRef = useRef<HTMLInputElement>(null);
  const ofertaRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!p.foco) return;
    (p.foco.campo === "meuNome" ? meuNomeRef : ofertaRef).current?.focus();
  }, [p.foco]);

  return (
    <div className="lgm-bloco-msg">
      <div className="lgm-msg-cab">
        <h3>{T.mensagemWhats}</h3>
        <button className="lgm-link" type="button" aria-expanded={p.aberto} aria-controls="editorMsg" onClick={p.onAlternar}>
          {p.aberto ? T.fecharEditor : T.mudarMensagem}
        </button>
      </div>
      <label className="lgm-campo">
        <span>{T.objetivo}</span>
        <select id="objetivo" value={p.objetivo} onChange={(e) => p.onObjetivo(e.target.value as Objetivo)}>
          {OBJETIVOS.map((o) => (
            <option key={o} value={o}>
              {NOMES_DOS_OBJETIVOS[o]}
            </option>
          ))}
        </select>
      </label>
      <p className="lgm-bolha" id="previa">
        {p.previa}
      </p>
      <div className="lgm-editor" id="editorMsg" hidden={!p.aberto}>
        <label className="lgm-campo">
          <span>{T.campoMeuNome}</span>
          <input
            ref={meuNomeRef}
            id="meuNome"
            type="text"
            value={p.apresentacao.meuNome ?? ""}
            placeholder={T.campoMeuNomeExemplo}
            autoComplete="off"
            aria-describedby={p.foco?.campo === "meuNome" ? "dicaLead" : undefined}
            onChange={(e) => p.onApresentacao({ meuNome: e.target.value })}
          />
        </label>
        <label className="lgm-campo">
          <span>{T.campoOferta}</span>
          <input
            ref={ofertaRef}
            id="oferta"
            type="text"
            value={p.apresentacao.oferta ?? ""}
            placeholder={T.campoOfertaExemplo}
            autoComplete="off"
            aria-describedby={p.foco?.campo === "oferta" ? "dicaLead" : undefined}
            onChange={(e) => p.onApresentacao({ oferta: e.target.value })}
          />
        </label>
        <CaixaDaMensagem key={p.objetivo} modelo={p.modelo} onModelo={p.onModelo} />
      </div>
    </div>
  );
}
