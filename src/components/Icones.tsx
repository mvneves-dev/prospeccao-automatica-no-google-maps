// Os ícones do protótipo aprovado (SVG embutido, sem biblioteca e sem rede). Todos decorativos: aria-hidden.
import type { ReactElement } from "react";

type P = { tamanho?: number };

const svg = (tamanho: number, filho: ReactElement) => (
  <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} aria-hidden="true">
    {filho}
  </svg>
);

export const IconeMapa = ({ tamanho = 20 }: P) =>
  svg(tamanho, <path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />);

export const IconeLupa = ({ tamanho = 18 }: P) =>
  svg(tamanho, <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="m20 20-4.2-4.2M10.5 17a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13Z" />);

export const IconeBaixar = ({ tamanho = 16 }: P) =>
  svg(tamanho, <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />);

export const IconeLixo = ({ tamanho = 20 }: P) =>
  svg(tamanho, <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />);

export const IconeVoltar = ({ tamanho = 22 }: P) =>
  svg(tamanho, <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M15 5l-7 7 7 7" />);

export const IconeSeta = ({ tamanho = 18 }: P) =>
  svg(tamanho, <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="m7 10 5 5 5-5" />);

export const IconeFechar = ({ tamanho = 18 }: P) =>
  svg(tamanho, <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />);

export const IconeWhats = ({ tamanho = 18 }: P) =>
  svg(
    tamanho,
    <path
      fill="currentColor"
      d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"
    />,
  );
