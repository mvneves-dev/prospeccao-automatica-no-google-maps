// O plano B: importar o arquivo baixado do Apify (JSON ou CSV). O diálogo mostra 3 passos numerados; o passo 1 tem o
// link do ator no Apify, que abre numa janela nova (LGM-1.6, AC 28 e 29). Não existe caixa de colar.
import { useRef, useState } from "react";
import { LINK_DO_ATOR } from "../lib/apify";
import { lerResultadoDetalhado, type LeadNovo } from "../lib/leads";
import { T } from "../textos";
import Dialogo from "./Dialogo";

type Props = {
  aberto: boolean;
  onFechar: () => void;
  /** Põe as empresas na lista (mesma regra de duplicados da busca) e devolve a frase do resultado. */
  onEntrar: (lista: LeadNovo[]) => Promise<string>;
  /** A importação deu certo: a frase vai para a faixa. */
  onImportado: (frase: string) => void;
  focoAoFechar: () => HTMLElement | null | undefined;
};

export default function DialogoImportar(p: Props) {
  const arquivoRef = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState("");

  async function processar(texto: string) {
    let leitura;
    try {
      leitura = lerResultadoDetalhado(texto);
    } catch {
      return setErro(T.erroImportarIlegivel);
    }
    if (!leitura.leads.length) return setErro(T.erroImportarSemEmpresas);
    let frase: string;
    try {
      frase = await p.onEntrar(leitura.leads.map((d) => ({ ...d, termo: d.termo || T.termoImportado, cidade: d.cidade || "" })));
    } catch {
      return setErro(T.erroSalvar);
    }
    p.onImportado(frase + (leitura.ignorados > 0 || leitura.incompleto ? " " + T.linhasDeFora : ""));
  }

  function importar() {
    const arq = arquivoRef.current?.files?.[0];
    if (!arq) return setErro(T.erroImportarVazio);
    setErro("");
    const fr = new FileReader();
    fr.onload = () => void processar(String(fr.result ?? ""));
    fr.onerror = () => setErro(T.erroAbrirArquivo);
    fr.readAsText(arq);
  }

  return (
    <Dialogo
      aberto={p.aberto}
      onFechar={() => {
        setErro("");
        p.onFechar();
      }}
      tituloId="dlgImportarTitulo"
      titulo={T.dlgImportarTitulo}
      focoAoFechar={p.focoAoFechar}
    >
      <ol className="lgm-passos">
        <li>
          <a href={LINK_DO_ATOR} target="_blank" rel="noopener noreferrer">
            {T.importarPasso1}
            <span className="lgm-sr"> {T.abreEmOutraAba}</span>
          </a>
          .
        </li>
        <li>{T.importarPasso2}</li>
        <li>{T.importarPasso3}</li>
      </ol>
      <label className="lgm-campo">
        <span>{T.arquivo}</span>
        <input ref={arquivoRef} id="arquivo" type="file" accept=".json,.csv,application/json,text/csv" />
      </label>
      <p className="lgm-erro-msg" role="alert">
        {erro}
      </p>
      <div className="lgm-acoes">
        <button className="lgm-btn lgm-sec" type="button" onClick={p.onFechar}>
          {T.cancelar}
        </button>
        <button className="lgm-btn lgm-pri" type="button" onClick={importar}>
          {T.importar}
        </button>
      </div>
    </Dialogo>
  );
}
