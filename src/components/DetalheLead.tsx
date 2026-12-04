// O detalhe da empresa escolhida: dados, mensagem (EditorMensagem), "Abrir no WhatsApp" (marca como contatada),
// "Marcar como contatada", "Próxima empresa", a linha de dica e apagar. No celular, ocupa a tela no lugar da lista e
// tem o botão "Voltar para a lista". A lista monta um detalhe novo por empresa (key): o editor já vem aberto
// quando falta "Seu nome" ou "O que você oferece" (C3).
import { useState, type MouseEvent, type Ref } from "react";
import { corAvatar, fmtMil, fmtNota, inicial } from "../lib/formato";
import { linkWhats } from "../lib/leads";
import {
  apresentacaoIncompleta,
  campoQueFalta,
  montarMensagem,
  type Apresentacao,
  type CampoDaApresentacao,
} from "../lib/mensagens";
import { pareceFixo } from "../lib/telefone";
import type { Lead } from "../lib/tipos";
import { T } from "../textos";
import type { Objetivo } from "../textos/mensagens";
import EditorMensagem from "./EditorMensagem";
import { IconeLixo, IconeVoltar, IconeWhats } from "./Icones";

type Props = {
  lead: Lead;
  novo: boolean;
  objetivo: Objetivo;
  onObjetivo: (o: Objetivo) => void;
  modelo: string;
  onModelo: (guardado: string) => void;
  apresentacao: Apresentacao;
  onApresentacao: (a: Apresentacao) => void;
  /** A próxima empresa ainda não chamada da lista da tela (só conta com a empresa já contatada). */
  proxima?: Lead;
  onProxima: (l: Lead) => void;
  /** "Abrir no WhatsApp" abriu o WhatsApp (Web no computador, app no celular): a empresa fica contatada. */
  onWhats: (l: Lead) => void;
  onContatado: (l: Lead) => void;
  onApagar: (l: Lead) => void;
  onVoltar: () => void;
  tituloRef: Ref<HTMLHeadingElement>;
};

export default function DetalheLead(p: Props) {
  const l = p.lead;
  const [aberto, setAberto] = useState(() => apresentacaoIncompleta(p.apresentacao));
  const [foco, setFoco] = useState<{ campo: CampoDaApresentacao; n: number }>();

  const texto = montarMensagem(p.modelo, l.nome, p.apresentacao);
  const link = linkWhats(l.telefone, texto);

  function abrirWhats(e: MouseEvent<HTMLAnchorElement>) {
    const falta = campoQueFalta(p.modelo, p.apresentacao);
    if (falta) {
      // Nunca sai "[seu nome]" para um cliente: o WhatsApp não abre e o cursor vai para o campo vazio.
      e.preventDefault();
      setAberto(true);
      setFoco((f) => ({ campo: falta, n: (f?.n ?? 0) + 1 }));
      return;
    }
    p.onWhats(l);
  }

  const faltaAgora = foco ? campoQueFalta(p.modelo, p.apresentacao) : null;
  let dica = "";
  if (faltaAgora) dica = T.dicaPreencha(faltaAgora);
  else if (!link) dica = l.site ? T.dicaSemTelefone : T.dicaSemTelefoneNemSite;
  else if (l.contatado && !p.proxima) dica = T.dicaFimDaLista;
  else if (pareceFixo(l.telefone)) dica = T.dicaFixo;

  const rotulo = l.contatado ? (
    <span className="lgm-rotulo lgm-contatado">{T.rotuloContatado}</span>
  ) : p.novo ? (
    <span className="lgm-rotulo lgm-novo">{T.rotuloNovo}</span>
  ) : null;
  const semDado = (t: string) => <span className="lgm-sem">{t}</span>;
  const site = l.site ? (
    <a href={"https://" + l.site.replace(/^https?:\/\//i, "")} target="_blank" rel="noopener noreferrer">
      {l.site}
    </a>
  ) : (
    semDado(T.semSite)
  );
  const nota =
    typeof l.nota === "number"
      ? `${fmtNota(l.nota)} ★ · ${fmtMil(l.avaliacoes || 0)} ${T.avaliacoes(l.avaliacoes || 0)}`
      : semDado(T.semNota);

  return (
    <div className="lgm-det-in">
      <div className="lgm-det-topo">
        <button className="lgm-icone lgm-voltar" type="button" aria-label={T.voltarLista} onClick={p.onVoltar}>
          <IconeVoltar />
        </button>
        <span className={"lgm-av lgm-grande" + corAvatar(l.nome)} aria-hidden="true">
          {inicial(l.nome)}
        </span>
        <div className="lgm-det-titulo">
          <h2 id="nomeLead" tabIndex={-1} ref={p.tituloRef}>
            {l.nome}
          </h2>
          {rotulo}
        </div>
        <button className="lgm-icone lgm-apagar" type="button" aria-label={T.apagar} title={T.apagar} onClick={() => p.onApagar(l)}>
          <IconeLixo />
        </button>
      </div>

      <dl className="lgm-dados">
        <div>
          <dt>{T.telefone}</dt>
          <dd>{l.telefone || semDado(T.semTelefone)}</dd>
        </div>
        <div>
          <dt>{T.site}</dt>
          <dd>{site}</dd>
        </div>
        <div>
          <dt>{T.endereco}</dt>
          <dd>{l.endereco || semDado(T.semEndereco)}</dd>
        </div>
        <div>
          <dt>{T.nota}</dt>
          <dd>{nota}</dd>
        </div>
      </dl>

      <EditorMensagem
        aberto={aberto}
        onAlternar={() => setAberto((a) => !a)}
        objetivo={p.objetivo}
        onObjetivo={p.onObjetivo}
        modelo={p.modelo}
        onModelo={p.onModelo}
        apresentacao={p.apresentacao}
        onApresentacao={p.onApresentacao}
        previa={texto}
        foco={foco}
      />

      <div className="lgm-acoes-lead">
        {link ? (
          <a className="lgm-btn lgm-pri" href={link} target="_blank" rel="noopener noreferrer" onClick={abrirWhats}>
            <IconeWhats />
            {T.abrirWhats}
          </a>
        ) : (
          <button className="lgm-btn lgm-pri" type="button" aria-disabled="true" aria-describedby="dicaLead">
            <IconeWhats />
            {T.abrirWhats}
          </button>
        )}
        <button
          className={"lgm-btn lgm-sec" + (l.contatado ? " lgm-feito" : "")}
          type="button"
          aria-pressed={!!l.contatado}
          onClick={() => p.onContatado(l)}
        >
          {l.contatado ? T.contatadoFeito : T.marcarContatado}
        </button>
      </div>
      {l.contatado && p.proxima && (
        <button className="lgm-btn lgm-sec lgm-proxima" type="button" onClick={() => p.onProxima(p.proxima as Lead)}>
          {T.proximaEmpresa}
        </button>
      )}
      {dica && (
        <p className="lgm-dica" id="dicaLead">
          {dica}
        </p>
      )}
    </div>
  );
}
