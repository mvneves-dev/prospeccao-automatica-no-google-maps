// A tela única de empresas do Google Maps (LGM-1.3, com os ajustes da LGM-1.6). Usa só db.colecao do ./nucleo:
// a coleção das empresas (COLECAO_EMPRESAS) e 1 registro em "configuracao" (lib/configuracao.ts). A busca passa pela PortaBusca (lib/busca.ts).
// Este arquivo guarda o estado e as gravações; a busca, a importação, a lista e o detalhe ficam em components/.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as nucleoDoSistema from "./nucleo";
import BarraBusca from "./components/BarraBusca";
import DetalheLead from "./components/DetalheLead";
import DialogoApagar from "./components/DialogoApagar";
import DialogoImportar from "./components/DialogoImportar";
import Faixa, { type EstadoDaFaixa } from "./components/Faixa";
import ListaLeads from "./components/ListaLeads";
import { usarSelecao } from "./components/Selecao";
import { ErroAoSalvar, portaDoNucleo, type NucleoDaTela, type PortaBusca } from "./lib/busca";
import { usarConfiguracao } from "./lib/configuracao";
import { baixarArquivo, filtrarLeads, nomeDaPlanilha, proximaParaChamar } from "./lib/formato";
import { chavesLead, gerarCsv, juntarSemDuplicados, semApagadas, semDemonstracao, type LeadNovo } from "./lib/leads";
import { objetivoValido, textoDoObjetivo } from "./lib/mensagens";
import { contarChamada, diaLocal, temAvisoDeRitmo } from "./lib/ritmo";
import { ehCelular, usarAviso, usarCelular, usarFocoDepois } from "./lib/tela";
import { COLECAO_EMPRESAS, type Configuracao, type Lead } from "./lib/tipos";
import { T } from "./textos";

type Props = {
  /** O ./nucleo. Padrão: o módulo ./nucleo (no ambiente, o dele). Os testes passam um simulado. */
  nucleo?: NucleoDaTela;
  /** A porta da busca. Padrão: a do ./nucleo do fork; senão, a real no Apify. */
  busca?: PortaBusca;
};

export default function App({ nucleo = nucleoDoSistema, busca }: Props) {
  const leadsDb = useMemo(() => nucleo.db.colecao<Lead>(COLECAO_EMPRESAS), [nucleo]);
  const configDb = useMemo(() => nucleo.db.colecao<Configuracao>("configuracao"), [nucleo]);
  const porta = useMemo(() => busca ?? portaDoNucleo(nucleo), [busca, nucleo]);

  /* ---------- Dados ---------- */
  const [leads, setLeads] = useState<Lead[]>([]);
  const leadsRef = useRef(leads);
  leadsRef.current = leads;
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState(false);
  const [faixa, setFaixa] = useState<EstadoDaFaixa>(null);
  const erroSalvar = useCallback(() => setFaixa({ tipo: "erro", texto: T.erroSalvar }), []);
  const { config, carregada, mudar } = usarConfiguracao(configDb, erroSalvar);
  const gravando = useRef(false);
  const [ocupado, setOcupado] = useState(false);

  /* ---------- Tela ---------- */
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null);
  const [novos, setNovos] = useState<ReadonlySet<string>>(new Set());
  const [texto, setTexto] = useState("");
  const [soNao, setSoNao] = useState(false);
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [verDetalhe, setVerDetalhe] = useState(false);
  const celular = usarCelular(() => setVerDetalhe(false));
  const { aviso, avisar } = usarAviso();
  const [dlgImportar, setDlgImportar] = useState(false);
  const [apagarId, setApagarId] = useState<string | null>(null);
  const selecao = usarSelecao();

  const termoRef = useRef<HTMLInputElement>(null);
  const btnTopoRef = useRef<HTMLButtonElement>(null);
  const filtroRef = useRef<HTMLInputElement>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  /** Para onde o foco vai quando um diálogo fecha (null: volta para quem o abriu). */
  const focoDepois = useRef<(() => HTMLElement | null) | null>(null);
  const focoNoProximoRender = usarFocoDepois();

  /* ---------- Carga (a primeira cria a configuração; a lista começa vazia) ---------- */
  const carregar = useCallback(async () => {
    setErroCarga(false);
    setCarregando(true);
    try {
      const cfg = (await configDb.listar())[0] ?? (await configDb.criar({}));
      const lista = semDemonstracao(await leadsDb.listar());
      carregada(cfg);
      setLeads(lista);
      setBuscaAberta(!lista.length);
      setSelecionadoId(lista.length && !ehCelular() ? lista[0].id : null);
    } catch {
      setErroCarga(true);
    } finally {
      setCarregando(false);
    }
  }, [configDb, leadsDb, carregada]);

  const carregou = useRef(false);
  useEffect(() => {
    if (carregou.current) return;
    carregou.current = true;
    void carregar();
  }, [carregar]);

  useEffect(() => {
    if (!nucleoDoSistema.compartilhados?.observar) return;
    return nucleoDoSistema.compartilhados.observar(() => { void carregar(); });
  }, [carregar]);

  /* ---------- Ações nas empresas ---------- */
  async function executar(acao: () => Promise<void>) {
    if (gravando.current) return;
    gravando.current = true;
    setOcupado(true);
    try {
      await acao();
    } catch {
      erroSalvar();
    } finally {
      gravando.current = false;
      setOcupado(false);
    }
  }

  const tirarNovo = (id: string) => setNovos((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : s));

  /** Marca ou desmarca. A cada 20 marcadas no dia, o aviso de ritmo (P6) entra no lugar do aviso comum. */
  function marcar(l: Lead, contatado: boolean) {
    void executar(async () => {
      const novo = await leadsDb.atualizar(l.id, { contatado });
      setLeads((x) => x.map((i) => (i.id === l.id ? novo : i)));
      tirarNovo(l.id);
      let n = 0;
      mudar((c) => {
        const dia = contarChamada(c.chamadasDoDia, diaLocal(), contatado ? 1 : -1);
        n = dia.n;
        return { chamadasDoDia: dia };
      });
      avisar(!contatado ? T.avisoDesmarcado : temAvisoDeRitmo(n) ? T.avisoRitmo(n) : T.avisoContatado);
    });
  }

  const filtrada = soNao || !!texto.trim();
  const visiveis = useMemo(() => filtrarLeads(leads, texto, soNao), [leads, texto, soNao]);
  const selecionado = leads.find((l) => l.id === selecionadoId);
  const apagando = leads.find((l) => l.id === apagarId);

  function confirmarApagar() {
    const alvo = apagando;
    if (!alvo || gravando.current) return;
    void executar(async () => {
      await leadsDb.remover(alvo.id);
      // A empresa apagada não volta numa busca nova (P5): guarda só a chave de duplicado.
      mudar((c) => ({ apagadas: [...new Set([...(c.apagadas ?? []), ...chavesLead(alvo)])] }));
      const idx = visiveis.findIndex((l) => l.id === alvo.id);
      const resto = visiveis.filter((l) => l.id !== alvo.id);
      const proximo = resto.length ? resto[Math.min(Math.max(idx, 0), resto.length - 1)].id : null;
      setLeads((x) => x.filter((i) => i.id !== alvo.id));
      setSelecionadoId(proximo);
      setVerDetalhe(false);
      avisar(T.avisoApagado(alvo.nome));
      focoDepois.current = () =>
        document.querySelector<HTMLElement>(`.lgm-item[data-id="${proximo}"]`) ?? filtroRef.current ?? termoRef.current;
    }).finally(() => setApagarId(null)); // Com falha, o diálogo fecha também e a faixa mostra o erro.
  }

  /** Apaga as marcadas, uma a uma, com a P5 para cada. Uma falha no meio tira da lista só as já apagadas. */
  function apagarSelecionadas(alvos: Lead[]) {
    const saiu: Lead[] = [];
    void executar(async () => {
      try {
        for (const l of alvos) await leadsDb.remover(l.id).then(() => saiu.push(l));
      } finally {
        const ids = new Set(saiu.map((l) => l.id));
        if (ids.size) mudar((c) => ({ apagadas: [...new Set([...(c.apagadas ?? []), ...saiu.flatMap(chavesLead)])] }));
        setLeads((x) => x.filter((i) => !ids.has(i.id)));
        setSelecionadoId((s) => (s && ids.has(s) ? null : s));
      }
      avisar(T.avisoApagadas(saiu.length));
      selecao.sair();
      focoNoProximoRender.current = () => filtroRef.current ?? termoRef.current;
    });
  }

  function baixarPlanilha() {
    if (!visiveis.length) return avisar(T.avisoSemEmpresasPlanilha);
    baixarArquivo(nomeDaPlanilha(diaLocal()), gerarCsv(visiveis));
    avisar(T.avisoPlanilha(visiveis.length, filtrada));
  }

  /* ---------- Seleção e celular ---------- */
  function selecionar(l: Lead, focarTitulo = false) {
    setSelecionadoId(l.id);
    tirarNovo(l.id);
    if (celular) {
      setVerDetalhe(true);
      window.scrollTo?.(0, 0);
    }
    if (celular || focarTitulo) focoNoProximoRender.current = () => tituloRef.current;
  }

  function voltarLista() {
    setVerDetalhe(false);
    const b = () => document.querySelector<HTMLElement>(`.lgm-item[data-id="${selecionadoId}"]`);
    focoNoProximoRender.current = () => (b()?.scrollIntoView?.({ block: "center" }), b());
  }

  function alternarBusca() {
    const abrir = !buscaAberta;
    setBuscaAberta(abrir);
    if (abrir) focoNoProximoRender.current = () => termoRef.current;
  }

  /* ---------- Entrada de empresas (busca e importação), sem duplicados e sem as apagadas ---------- */
  // Grava do último para o primeiro (o 1º do resultado fica no alto) e devolve a frase da faixa.
  // Se o ./nucleo falhar no meio, a lista mostra o que já foi gravado e sai ErroAoSalvar (REL-001).
  async function entrar(lista: LeadNovo[]) {
    const { novos: entram, repetidos } = juntarSemDuplicados(semApagadas(lista, config?.apagadas), leadsRef.current);
    const criados: Lead[] = [];
    try {
      for (const n of [...entram].reverse()) criados.unshift(await leadsDb.criar({ ...n, contatado: false }));
    } catch {
      throw new ErroAoSalvar();
    } finally {
      setLeads((x) => [...criados, ...x]);
      setNovos((s) => new Set([...s, ...criados.map((c) => c.id)]));
    }
    setSelecionadoId((s) => s ?? (criados.length && !celular ? criados[0].id : null));
    return T.resultado(criados.length, repetidos);
  }

  /* ---------- Importar arquivo (plano B) ---------- */
  const abrirImportar = () => ((focoDepois.current = null), setDlgImportar(true));
  function importado(frase: string) {
    if (celular) {
      focoDepois.current = () => btnTopoRef.current;
      setBuscaAberta(false);
    }
    setDlgImportar(false);
    setFaixa({ tipo: "ok", texto: frase });
  }

  /* ---------- Tela ---------- */
  const classesShell = ["lgm-shell", buscaAberta && "lgm-busca-aberta", verDetalhe && "lgm-ver-detalhe"].filter(Boolean).join(" ");
  const objetivo = objetivoValido(config?.objetivo);
  const focoDoDialogo = () => focoDepois.current?.();

  return (
    <div className="lgm-app">
      <div className={classesShell} id="shell">
        <BarraBusca
          key={config ? "pronta" : "carregando"}
          {...{ porta, buscaAberta, btnTopoRef, termoRef }}
          ultimaBusca={config?.ultimaBusca}
          onAlternarBusca={alternarBusca}
          onFaixa={setFaixa}
          onImportar={abrirImportar}
          onUltimaBusca={(ultimaBusca) => mudar({ ultimaBusca })}
          onResultado={entrar}
          onBuscaFeita={() => celular && setBuscaAberta(false)}
        />
        <Faixa faixa={faixa} onFechar={() => setFaixa(null)} onImportar={abrirImportar} />

        <ListaLeads
          {...{ leads, visiveis, carregando, erroCarga, selecionado, novos, texto, filtroRef, selecao, ocupado }}
          onTentarDeNovo={() => void carregar()}
          onTexto={setTexto}
          soNaoContatados={soNao}
          onSoNaoContatados={() => setSoNao((s) => !s)}
          onBaixar={baixarPlanilha}
          onApagarSelecionadas={apagarSelecionadas}
          onSelecionar={(l) => selecionar(l)}
        >
          {selecionado && (
            <DetalheLead
              key={selecionado.id}
              lead={selecionado}
              novo={novos.has(selecionado.id)}
              {...{ objetivo, tituloRef }}
              onObjetivo={(o) => mudar({ objetivo: o })}
              modelo={textoDoObjetivo(config?.textos, objetivo)}
              onModelo={(t) => mudar((c) => ({ textos: { ...c.textos, [objetivo]: t } }), true)}
              apresentacao={{ meuNome: config?.meuNome, oferta: config?.oferta }}
              onApresentacao={(a) => mudar(a, true)}
              proxima={proximaParaChamar(visiveis, selecionado.id)}
              onProxima={(l) => selecionar(l, true)}
              onWhats={(l) => !l.contatado && marcar(l, true)}
              onContatado={(l) => marcar(l, !l.contatado)}
              onApagar={(l) => ((focoDepois.current = null), setApagarId(l.id))}
              onVoltar={voltarLista}
            />
          )}
        </ListaLeads>
      </div>

      <DialogoImportar aberto={dlgImportar} onFechar={() => setDlgImportar(false)} onEntrar={entrar} onImportado={importado}
        focoAoFechar={focoDoDialogo} />
      <DialogoApagar alvo={apagando} ocupado={ocupado} onFechar={() => setApagarId(null)} onApagar={confirmarApagar} focoAoFechar={focoDoDialogo} />
      <div className={"lgm-toast" + (aviso ? " lgm-on" : "")} role="status" aria-live="polite">
        {aviso}
      </div>
    </div>
  );
}
