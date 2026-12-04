// Ganchos da tela (LGM-1.6, tirados do App.tsx para ele caber em 300 linhas): o aviso rápido, a largura de celular
// e o foco levado depois do próximo desenho da tela.
import { useCallback, useEffect, useRef, useState } from "react";

/** A largura em que a tela vira a de celular (a mesma do tema). */
export const CELULAR = "(max-width: 760px)";

export const ehCelular = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(CELULAR).matches;

/** O aviso rápido (toast): some depois de 2,6 s. O mesmo texto repetido aparece de novo (contador `n`). */
export function usarAviso() {
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null);
  const avisar = useCallback((t: string) => setAviso((a) => ({ texto: t, n: (a?.n ?? 0) + 1 })), []);
  useEffect(() => {
    if (!aviso) return;
    const id = setTimeout(() => setAviso(null), 2600);
    return () => clearTimeout(id);
  }, [aviso]);
  return { aviso: aviso?.texto, avisar };
}

/** Acompanha a largura da tela. `aoSairDoCelular` roda quando a tela deixa de ser de celular. */
export function usarCelular(aoSairDoCelular: () => void) {
  const [celular, setCelular] = useState(ehCelular);
  const sair = useRef(aoSairDoCelular);
  sair.current = aoSairDoCelular;
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const m = window.matchMedia(CELULAR);
    const mudou = () => {
      setCelular(m.matches);
      if (!m.matches) sair.current();
    };
    m.addEventListener("change", mudou);
    return () => m.removeEventListener("change", mudou);
  }, []);
  return celular;
}

/** Leva o foco a um elemento depois do próximo desenho da tela (quando ele já existe). */
export function usarFocoDepois() {
  const alvo = useRef<(() => HTMLElement | null) | null>(null);
  useEffect(() => {
    const el = alvo.current?.();
    alvo.current = null;
    el?.focus();
  });
  return alvo;
}
