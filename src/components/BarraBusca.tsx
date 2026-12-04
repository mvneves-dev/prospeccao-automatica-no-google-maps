// O topo da tela: a marca, a busca ("O que procurar", "Cidade", "Quantas empresas", Buscar), o link do plano B e o
// diálogo que confirma a busca. No celular, a busca fica recolhida atrás do botão do topo (T.novaBusca).
// Os campos começam vazios na primeira vez e depois voltam com a última busca (LGM-1.6, AC 19).
import { useRef, useState, type FormEvent, type RefObject } from "react";
import { lerConfiguracaoApify, salvarConfiguracaoApify, testarApify } from "../nucleo";
import { ErroDaBusca } from "../lib/apify";
import { ErroAoSalvar, type PedidoBusca, type PortaBusca } from "../lib/busca";
import { QUANTIDADES, QUANTIDADE_PADRAO, type LeadNovo } from "../lib/leads";
import { T } from "../textos";
import Dialogo from "./Dialogo";
import type { EstadoDaFaixa } from "./Faixa";
import { IconeMapa } from "./Icones";

type Props = {
  porta: PortaBusca;
  ultimaBusca?: { termo: string; cidade: string };
  buscaAberta: boolean;
  onAlternarBusca: () => void;
  btnTopoRef: RefObject<HTMLButtonElement>;
  termoRef: RefObject<HTMLInputElement>;
  onFaixa: (f: EstadoDaFaixa) => void;
  onImportar: () => void;
  /** Guarda a última busca (registro de configuração). */
  onUltimaBusca: (b: { termo: string; cidade: string }) => void;
  /** Põe as empresas na lista e devolve a frase do resultado para a faixa. */
  onResultado: (lista: LeadNovo[]) => Promise<string>;
  /** A busca terminou bem (no celular, a busca recolhe). */
  onBuscaFeita: () => void;
};

export default function BarraBusca(p: Props) {
  const [termo, setTermo] = useState(p.ultimaBusca?.termo ?? "");
  const [cidade, setCidade] = useState(p.ultimaBusca?.cidade ?? "");
  const [quantidade, setQuantidade] = useState<number>(QUANTIDADE_PADRAO);
  const [erroTermo, setErroTermo] = useState(false);
  const [erroCidade, setErroCidade] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [dlg, setDlg] = useState(false);
  const [dlgApi, setDlgApi] = useState(false);
  const [api, setApi] = useState(() => lerConfiguracaoApify());
  const [apiStatus, setApiStatus] = useState("");
  const [testandoApi, setTestandoApi] = useState(false);
  const cidadeRef = useRef<HTMLInputElement>(null);
  /** Para onde o foco vai quando o diálogo fecha (null: volta para quem o abriu). */
  const focoDepois = useRef<(() => HTMLElement | null) | null>(null);
  const semConexao: EstadoDaFaixa = { tipo: "erro", texto: T.semConexao, link: T.semConexaoLink };

  async function pedir(e: FormEvent) {
    e.preventDefault();
    if (buscando) return;
    const t = termo.trim();
    const c = cidade.trim();
    setErroTermo(!t);
    setErroCidade(!c);
    if (!t) return p.termoRef.current?.focus();
    if (!c) return cidadeRef.current?.focus();
    let conectado: boolean;
    try {
      conectado = await p.porta.conectado();
    } catch {
      p.onFaixa({ tipo: "erro", texto: T.erroBusca, link: T.erroBuscaLink });
      return;
    }
    // Sem o Apify, a frase aparece logo no clique, sem diálogo de custo e sem espera (decisão do Uriel).
    if (!conectado) return p.onFaixa(semConexao);
    focoDepois.current = null;
    setDlg(true);
  }

  async function confirmar() {
    const pedido: PedidoBusca = { termo: termo.trim(), cidade: cidade.trim(), quantidade };
    focoDepois.current = () => p.termoRef.current;
    setDlg(false);
    setBuscando(true);
    p.onUltimaBusca({ termo: pedido.termo, cidade: pedido.cidade });
    p.onFaixa({ tipo: "carregando", texto: T.carregandoBusca(pedido.termo) });
    try {
      const r = await p.porta.buscar(pedido);
      if (r.tipo === "sem-conexao") return p.onFaixa(semConexao);
      const texto = await p.onResultado(r.leads.map((l) => ({ ...l, termo: pedido.termo, cidade: pedido.cidade })));
      p.onFaixa({ tipo: "ok", texto });
      p.onBuscaFeita();
    } catch (e) {
      // A busca real traz a frase do caso (lib/apify.ts). Toda falha da busca mostra o plano B "Importar arquivo".
      // Falha ao gravar as empresas não é da busca: a frase é a de salvar, sem o plano B (REL-001).
      if (e instanceof ErroAoSalvar) p.onFaixa({ tipo: "erro", texto: T.erroSalvar });
      else if (e instanceof ErroDaBusca) p.onFaixa({ tipo: "erro", texto: e.message, link: e.link });
      else p.onFaixa({ tipo: "erro", texto: T.erroBusca, link: T.erroBuscaLink });
    } finally {
      setBuscando(false);
    }
  }

  return (
    <>
      <header className="lgm-topo">
        <div className="lgm-marca">
          <span className="lgm-logo" aria-hidden="true">
            <IconeMapa />
          </span>
          <h1>{T.titulo}</h1>
        </div>
        <button className="lgm-icone" type="button" aria-label="Configurar integração do Apify" title="Configurar integração do Apify" onClick={() => { setApi(lerConfiguracaoApify()); setApiStatus(""); setDlgApi(true); }}>⚙</button>
        <button
          ref={p.btnTopoRef}
          className={"lgm-btn lgm-peq lgm-so-celular " + (p.buscaAberta ? "lgm-sec" : "lgm-pri")}
          type="button"
          aria-expanded={p.buscaAberta}
          aria-controls="buscaArea"
          onClick={p.onAlternarBusca}
        >
          {p.buscaAberta ? T.fecharBusca : T.novaBusca}
        </button>

        <div className="lgm-busca-area" id="buscaArea">
          <form className="lgm-busca-form" noValidate onSubmit={pedir}>
            <div className="lgm-campo lgm-c-termo">
              <label htmlFor="termo">{T.campoTermo}</label>
              <input
                ref={p.termoRef}
                id="termo"
                name="termo"
                type="text"
                value={termo}
                placeholder={T.campoTermoExemplo}
                autoComplete="off"
                aria-describedby={erroTermo ? "erroTermo" : undefined}
                aria-invalid={erroTermo || undefined}
                onChange={(e) => {
                  setTermo(e.target.value);
                  setErroTermo(false);
                }}
              />
              <small className="lgm-erro-campo" id="erroTermo" hidden={!erroTermo}>
                {T.erroTermo}
              </small>
            </div>
            <div className="lgm-campo lgm-c-cidade">
              <label htmlFor="cidade">{T.campoCidade}</label>
              <input
                ref={cidadeRef}
                id="cidade"
                name="cidade"
                type="text"
                value={cidade}
                placeholder={T.campoCidadeExemplo}
                autoComplete="off"
                aria-describedby={erroCidade ? "erroCidade" : undefined}
                aria-invalid={erroCidade || undefined}
                onChange={(e) => {
                  setCidade(e.target.value);
                  setErroCidade(false);
                }}
              />
              <small className="lgm-erro-campo" id="erroCidade" hidden={!erroCidade}>
                {T.erroCidade}
              </small>
            </div>
            <label className="lgm-campo lgm-c-qtd">
              <span>{T.campoQuantidade}</span>
              <select id="qtd" name="qtd" value={quantidade} onChange={(e) => setQuantidade(Number(e.target.value))}>
                {QUANTIDADES.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </label>
            <button className={"lgm-btn lgm-pri" + (buscando ? " lgm-btn-carregando" : "")} type="submit" disabled={buscando}>
              {buscando ? T.buscando : T.buscar}
            </button>
          </form>
          <button className="lgm-link" type="button" onClick={p.onImportar}>
            {T.linkImportarAbaixo}
          </button>
        </div>
      </header>

      <Dialogo
        aberto={dlg}
        onFechar={() => setDlg(false)}
        tituloId="dlgBuscaTitulo"
        titulo={T.dlgBuscaTitulo(quantidade, termo.trim(), cidade.trim())}
        focoAoFechar={() => focoDepois.current?.()}
      >
        <p>{T.dlgBuscaTexto}</p>
        <div className="lgm-acoes">
          <button className="lgm-btn lgm-sec" type="button" onClick={() => setDlg(false)}>
            {T.cancelar}
          </button>
          <button className="lgm-btn lgm-pri" type="button" onClick={() => void confirmar()}>
            {T.buscar}
          </button>
        </div>
      </Dialogo>
      <Dialogo aberto={dlgApi} onFechar={() => setDlgApi(false)} tituloId="dlgApiTitulo" titulo="Integração do Apify">
        <p>Configure o token da API do Apify para buscar empresas diretamente. O token fica salvo neste navegador.</p>
        <label className="lgm-campo"><span>Token da API</span><input type="password" autoComplete="off" value={api.apiKey} onChange={e => setApi({ ...api, apiKey: e.target.value })} placeholder="apify_api_…" /></label>
        <label className="lgm-campo"><span>Base URL</span><input type="text" value={api.baseUrl} onChange={e => setApi({ ...api, baseUrl: e.target.value })} /></label>
        {apiStatus && <p role="status" className="lgm-erro-msg">{apiStatus}</p>}
        <div className="lgm-acoes"><button className="lgm-btn lgm-sec" type="button" onClick={() => setDlgApi(false)}>Fechar</button><button className="lgm-btn lgm-sec" type="button" disabled={testandoApi} onClick={async () => { setTestandoApi(true); setApiStatus(""); try { salvarConfiguracaoApify(api); await testarApify(); setApiStatus("Conexão com Apify confirmada."); } catch (e) { setApiStatus(e instanceof Error ? e.message : "Falha ao testar a conexão."); } finally { setTestandoApi(false); } }}>{testandoApi ? "Testando…" : "Salvar e testar"}</button><button className="lgm-btn lgm-pri" type="button" onClick={() => { try { salvarConfiguracaoApify(api); setApiStatus("Configuração salva neste navegador."); } catch (e) { setApiStatus(e instanceof Error ? e.message : "Falha ao salvar."); } }}>Salvar</button></div>
      </Dialogo>
    </>
  );
}
