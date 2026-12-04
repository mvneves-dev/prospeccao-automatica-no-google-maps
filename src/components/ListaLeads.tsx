// A lista de empresas (achar na lista, filtro "Falta chamar", planilha, Selecionar, contagem) e, ao lado, o
// detalhe da empresa escolhida (children). No celular, a lista ocupa a tela e o detalhe abre no lugar dela
// (classe .lgm-ver-detalhe no tema). Sem empresas, o detalhe mostra os 3 passos (LGM-1.6, AC 24). No celular, a classe
// .lgm-sem-empresas mostra os 3 passos embaixo da lista vazia, como no computador (REQ-001).
import type { ReactElement, ReactNode, Ref } from "react";
import { corAvatar, fmtMil, fmtNota, inicial } from "../lib/formato";
import type { Lead } from "../lib/tipos";
import { T } from "../textos";
import { IconeBaixar, IconeLupa } from "./Icones";
import BarraSelecao, { type Selecao } from "./Selecao";

type Props = {
  leads: Lead[];
  visiveis: Lead[];
  carregando: boolean;
  erroCarga: boolean;
  onTentarDeNovo: () => void;
  selecionado?: Lead;
  novos: ReadonlySet<string>;
  texto: string;
  onTexto: (t: string) => void;
  soNaoContatados: boolean;
  onSoNaoContatados: () => void;
  onBaixar: () => void;
  onSelecionar: (l: Lead) => void;
  /** O modo de seleção (várias empresas de uma vez). */
  selecao: Selecao;
  ocupado: boolean;
  onApagarSelecionadas: (alvos: Lead[]) => void;
  filtroRef: Ref<HTMLInputElement>;
  /** O detalhe da empresa escolhida. */
  children?: ReactNode;
};

function Rotulo({ lead, novo }: { lead: Lead; novo: boolean }) {
  if (lead.contatado) return <span className="lgm-rotulo lgm-contatado">{T.rotuloContatado}</span>;
  if (novo) return <span className="lgm-rotulo lgm-novo">{T.rotuloNovo}</span>;
  return null;
}

/** O que o item mostra: avatar, nome, telefone, nota e rótulo. */
function Conteudo({ lead: l, novo }: { lead: Lead; novo: boolean }) {
  return (
    <>
      <span className={"lgm-av" + corAvatar(l.nome)} aria-hidden="true">
        {inicial(l.nome)}
      </span>
      <span className="lgm-item-meio">
        <span className="lgm-item-nome">{l.nome}</span>
        {l.telefone ? <span className="lgm-item-tel">{l.telefone}</span> : <span className="lgm-item-tel lgm-sem">{T.semTelefone}</span>}
      </span>
      <span className="lgm-item-lado">
        {typeof l.nota === "number" && (
          <span className="lgm-nota">
            <b>{fmtNota(l.nota)} ★</b> ({fmtMil(l.avaliacoes || 0)})
          </span>
        )}
        <Rotulo lead={l} novo={novo} />
      </span>
    </>
  );
}

function DetalheVazio({ temLeads }: { temLeads: boolean }) {
  if (temLeads)
    return (
      <div className="lgm-vazio">
        <p>{T.detalheVazioComLeads}</p>
        <p>{T.detalheVazioComLeads2}</p>
      </div>
    );
  return (
    <ol className="lgm-vazio lgm-passos">
      {T.passos.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ol>
  );
}

export default function ListaLeads(p: Props) {
  const total = p.leads.length;
  const falta = p.leads.filter((l) => !l.contatado).length;
  const filtrada = p.soNaoContatados || !!p.texto.trim();
  const sel = p.selecao;

  let vazio: ReactElement | null = null;
  if (p.carregando) vazio = <p className="lgm-vazio">{T.carregando}</p>;
  else if (p.erroCarga)
    vazio = (
      <p className="lgm-vazio" role="alert">
        {T.erroCarregar}{" "}
        <button className="lgm-link" type="button" onClick={p.onTentarDeNovo}>
          {T.tentarDeNovo}
        </button>
      </p>
    );
  else if (!total) vazio = <p className="lgm-vazio">{T.listaVazia}</p>;
  else if (!p.visiveis.length) vazio = <p className="lgm-vazio">{T.nadaEncontrado}</p>;

  return (
    <div className={"lgm-corpo" + (!p.carregando && !p.erroCarga && !total ? " lgm-sem-empresas" : "")}>
      <section className="lgm-lista" aria-labelledby="tituloLista">
        <h2 className="lgm-sr" id="tituloLista">
          {T.tituloLista}
        </h2>
        <div className="lgm-lista-ferramentas" hidden={p.carregando || p.erroCarga || !total}>
          <label className="lgm-busca-lista">
            <span className="lgm-sr">{T.buscarNaLista}</span>
            <IconeLupa />
            <input
              id="filtroTexto"
              ref={p.filtroRef}
              type="search"
              placeholder={T.buscarNaListaExemplo}
              autoComplete="off"
              value={p.texto}
              onChange={(e) => p.onTexto(e.target.value)}
            />
          </label>
          <div className="lgm-linha-filtros">
            <button className="lgm-pilula" type="button" aria-pressed={p.soNaoContatados} onClick={p.onSoNaoContatados}>
              {T.faltaChamar}
            </button>
            <button className="lgm-btn lgm-sec lgm-peq" type="button" onClick={p.onBaixar}>
              <IconeBaixar />
              {T.baixarPlanilha(filtrada ? p.visiveis.length : undefined)}
            </button>
          </div>
          {sel.ativa && <BarraSelecao selecao={sel} visiveis={p.visiveis} ocupado={p.ocupado} onApagar={p.onApagarSelecionadas} />}
          <div className="lgm-linha-contagem">
            <p className="lgm-contagem">{T.contagem(total, falta)}</p>
            {!sel.ativa && (
              <button className="lgm-pilula lgm-btn-selecionar" type="button" onClick={sel.entrar}>
                {T.selecionar}
              </button>
            )}
          </div>
        </div>
        {vazio}
        <ul className="lgm-itens">
          {!p.carregando &&
            !p.erroCarga &&
            p.visiveis.map((l) => (
              <li key={l.id}>
                {sel.ativa ? (
                  <label className="lgm-item lgm-item-marcavel" data-id={l.id}>
                    <input type="checkbox" checked={sel.marcadas.has(l.id)} onChange={() => sel.alternar(l.id)} />
                    <Conteudo lead={l} novo={p.novos.has(l.id)} />
                  </label>
                ) : (
                  <button
                    className="lgm-item"
                    type="button"
                    data-id={l.id}
                    aria-current={l.id === p.selecionado?.id ? "true" : undefined}
                    onClick={() => p.onSelecionar(l)}
                  >
                    <Conteudo lead={l} novo={p.novos.has(l.id)} />
                  </button>
                )}
              </li>
            ))}
        </ul>
      </section>

      <section className="lgm-detalhe" aria-labelledby="nomeLead" tabIndex={-1}>
        {!p.carregando && !p.erroCarga && (p.children ?? <DetalheVazio temLeads={total > 0} />)}
      </section>
    </div>
  );
}
