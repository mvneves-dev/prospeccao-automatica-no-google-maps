// Diálogo dentro da página, com o <dialog> do navegador (como no protótipo): prende o foco, fecha com Esc e com
// clique fora da caixa, e devolve o foco a quem o abriu.
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

type Props = {
  aberto: boolean;
  onFechar: () => void;
  /** id do título, para aria-labelledby. */
  tituloId: string;
  titulo: string;
  children: ReactNode;
  /** Quem recebe o foco ao fechar. Sem ele, volta para quem estava com o foco ao abrir. */
  focoAoFechar?: () => HTMLElement | null | undefined;
};

function visivel(el: Element | null): el is HTMLElement {
  return !!el && el instanceof HTMLElement && el.isConnected && !(el as HTMLButtonElement).disabled && !el.closest("[hidden]");
}

export default function Dialogo({ aberto, onFechar, tituloId, titulo, children, focoAoFechar }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const antes = useRef<Element | null>(null);
  const fecharRef = useRef(onFechar);
  fecharRef.current = onFechar;
  const focoRef = useRef(focoAoFechar);
  focoRef.current = focoAoFechar;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.hasAttribute("open")) {
      antes.current = document.activeElement;
      d.showModal();
    } else if (!aberto && d.hasAttribute("open")) {
      d.close();
    }
  }, [aberto]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const aoFechar = () => {
      const alvo = focoRef.current?.() ?? antes.current;
      if (visivel(alvo)) alvo.focus();
      fecharRef.current();
    };
    d.addEventListener("close", aoFechar);
    return () => d.removeEventListener("close", aoFechar);
  }, []);

  function cliqueFora(e: MouseEvent<HTMLDialogElement>) {
    if (e.target !== ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) ref.current.close();
  }

  return (
    <dialog ref={ref} className="lgm-dialogo" aria-labelledby={tituloId} onClick={cliqueFora}>
      <h2 id={tituloId}>{titulo}</h2>
      {aberto && children}
    </dialog>
  );
}
