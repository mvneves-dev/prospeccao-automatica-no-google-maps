// A dica de telefone fixo (LGM-1.6, AC 14; AUDITORIA-UX.md, item 10 e risco R4). É só uma dica: o botão continua ativo.
import { soDigitos } from "./leads";

/**
 * O número parece fixo: 8 dígitos depois do DDD, começando com 2, 3, 4 ou 5. Aceita o 55 do Brasil na frente.
 * Celulares (9 dígitos depois do DDD) e números de outro tamanho não são fixos.
 */
export function pareceFixo(tel?: string) {
  let d = soDigitos(tel);
  if (d.length === 12 && d.startsWith("55")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d.length === 10 && /^[2-5]$/.test(d[2]);
}
