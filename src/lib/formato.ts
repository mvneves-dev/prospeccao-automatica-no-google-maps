// Formatos da tela (prototipos/app.js): nota com 1 casa, milhar, avatar, busca sem acento, filtro da lista,
// próxima empresa, nome da planilha e o download (LGM-1.6).
import type { Lead } from "./tipos";

export const fmtNota = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const fmtMil = (n: number) => n.toLocaleString("pt-BR");

/** A cor do avatar sai do nome: o mesmo nome tem sempre a mesma cor. */
export function corAvatar(nome: string) {
  let h = 0;
  for (const c of nome) h = (h * 31 + c.charCodeAt(0)) % 997;
  return h % 5 ? ` lgm-c${h % 5}` : "";
}

export const inicial = (nome: string) => (nome.trim()[0] || "?").toLocaleUpperCase("pt-BR");

export const semAcento = (s?: string) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Os leads que a lista mostra: texto sem diferença de acento e, se pedido, só os não contatados. */
export function filtrarLeads(leads: Lead[], texto: string, soNaoContatados: boolean) {
  const q = semAcento(texto.trim());
  return leads.filter((l) => {
    if (soNaoContatados && l.contatado) return false;
    if (!q) return true;
    return semAcento([l.nome, l.telefone, l.site, l.endereco, l.termo, l.cidade].join(" ")).includes(q);
  });
}

/** O nome do arquivo da planilha: empresas-AAAA-MM-DD.csv, com a data local (LGM-1.6, AC 27). */
export const nomeDaPlanilha = (dia: string) => `empresas-${dia}.csv`;

/**
 * A próxima empresa ainda não chamada da lista que está na tela, depois da atual (volta ao começo da lista).
 * `undefined` quando todas já foram chamadas (LGM-1.6, AC 13).
 */
export function proximaParaChamar(visiveis: Lead[], atualId?: string): Lead | undefined {
  const i = visiveis.findIndex((l) => l.id === atualId);
  const ordem = i < 0 ? visiveis : [...visiveis.slice(i + 1), ...visiveis.slice(0, i)];
  return ordem.find((l) => !l.contatado && l.id !== atualId);
}

/** Baixa um texto como arquivo no navegador (o mesmo jeito do original 21-06: Blob e link com download). */
export function baixarArquivo(nome: string, conteudo: string, tipo = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
