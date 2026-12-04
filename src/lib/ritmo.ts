// O aviso de ritmo no WhatsApp (LGM-1.6, AC 12; C8 da auditoria; pendência P6 do Uriel): a cada 20 empresas marcadas
// como contatadas no mesmo dia, o aviso rápido lembra de ir aos poucos. Não trava nada. O 20 é escolha de UX.

/** A cada quantas empresas chamadas no dia o aviso aparece. */
export const AVISO_A_CADA = 20;

/** A contagem do dia, guardada no registro de configuração. `dia` é a data local (AAAA-MM-DD). */
export type ChamadasDoDia = { dia: string; n: number };

const dois = (n: number) => String(n).padStart(2, "0");

/** A data local no formato AAAA-MM-DD. */
export function diaLocal(d: Date = new Date()) {
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/**
 * A contagem depois de marcar (+1) ou desmarcar (-1) uma empresa. Em outro dia, a contagem recomeça do zero.
 * Nunca fica negativa.
 */
export function contarChamada(atual: ChamadasDoDia | undefined, dia: string, delta: 1 | -1): ChamadasDoDia {
  const base = atual && atual.dia === dia && Number.isFinite(atual.n) ? atual.n : 0;
  return { dia, n: Math.max(0, base + delta) };
}

/** O aviso aparece na 20ª, 40ª, 60ª... empresa marcada no dia. */
export const temAvisoDeRitmo = (n: number) => n > 0 && n % AVISO_A_CADA === 0;
