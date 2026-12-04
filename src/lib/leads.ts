// A lógica dos leads: ler o resultado do Apify (JSON ou CSV), achar duplicados, montar o link do WhatsApp e gerar o CSV.
// Base: referencia/lib/util.ts (original 21-06), com os ajustes do protótipo aprovado (prototipos/app.js) e as
// 3 correções da revisão (LGM-1.2, Change Log 0.2): CSV lido caractere a caractere, site normalizado e CSV sem fórmula.
import type { Lead, Registro } from "./tipos";

/** As quantidades por busca oferecidas na tela. A tela e a busca usam só estas constantes. */
export const QUANTIDADES = [10, 20, 50, 100] as const;
export const QUANTIDADE_PADRAO = 20;
export const QUANTIDADE_MAXIMA = 100;

/** Um lead antes de ser salvo (sem os campos do ./nucleo). */
export type LeadNovo = Omit<Lead, keyof Registro>;

export function soDigitos(t?: string) {
  return (t || "").replace(/\D/g, "");
}

/** Os dígitos do telefone com o 55 do Brasil quando faltar (10 ou 11 dígitos). */
function telefoneComPais(tel?: string) {
  const d = soDigitos(tel);
  return d.length === 10 || d.length === 11 ? "55" + d : d;
}

/** Celular ou tablet: o link abre o app do WhatsApp. No computador, abre direto o WhatsApp Web. */
export function ehCelular(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
}

/** No computador, o wa.me para numa página do WhatsApp com o botão "Continuar para o WhatsApp Web"; por isso vai direto ao Web. */
export function linkWhats(tel?: string, msg = "", celular = ehCelular()) {
  const d = telefoneComPais(tel);
  if (!d) return "";
  const texto = encodeURIComponent(msg);
  return celular ? `https://wa.me/${d}?text=${texto}` : `https://web.whatsapp.com/send?phone=${d}&text=${texto}`;
}

/** Troca todas as ocorrências de {nome} pelo nome do lead. A troca usa função: `$&` no nome sai igual. */
export function preencherMensagem(modelo: string, lead: Pick<Lead, "nome">) {
  return modelo.replace(/\{nome\}/g, () => lead.nome);
}

/**
 * O site na forma de comparar: sem protocolo, sem `www.`, sem parâmetros, sem âncora, sem `/` no fim, em minúsculas.
 * O caminho fica: `instagram.com/a` e `instagram.com/b` são empresas diferentes.
 */
export function normalizarSite(site?: string) {
  return (site || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "");
}

/** As chaves de um lead: telefone e site; sem os dois, nome + endereço. Leads com chave em comum são duplicados. */
export function chavesLead(l: Pick<LeadNovo, "nome" | "telefone" | "site" | "endereco">): string[] {
  const tel = telefoneComPais(l.telefone);
  const site = normalizarSite(l.site);
  const chaves = [tel && "tel:" + tel, site && "site:" + site].filter(Boolean) as string[];
  return chaves.length ? chaves : ["nome:" + (l.nome + "|" + (l.endereco || "")).trim().toLocaleLowerCase("pt-BR")];
}

/**
 * Os novos que não repetem chave dos salvos nem de um novo anterior (fica o primeiro), e quantos foram descartados.
 */
export function juntarSemDuplicados<T extends Pick<LeadNovo, "nome" | "telefone" | "site" | "endereco">>(
  novos: T[],
  salvos: Pick<LeadNovo, "nome" | "telefone" | "site" | "endereco">[],
): { novos: T[]; repetidos: number } {
  const vistas = new Set(salvos.flatMap(chavesLead));
  const entram: T[] = [];
  let repetidos = 0;
  for (const n of novos) {
    const ch = chavesLead(n);
    if (ch.some((k) => vistas.has(k))) {
      repetidos++;
      continue;
    }
    ch.forEach((k) => vistas.add(k));
    entram.push(n);
  }
  return { novos: entram, repetidos };
}

/** Tira da lista as empresas que o aluno apagou antes (P5): uma chave em comum com as apagadas barra a entrada. */
export function semApagadas<T extends Pick<LeadNovo, "nome" | "telefone" | "site" | "endereco">>(
  lista: T[],
  apagadas: readonly string[] = [],
): T[] {
  if (!apagadas.length) return lista;
  const barradas = new Set(apagadas);
  return lista.filter((l) => !chavesLead(l).some((k) => barradas.has(k)));
}

/**
 * Dado salvo por uma versão antiga deste sistema pode trazer empresas de demonstração, marcadas com o campo
 * `exemplo: true`. A tela ignora essas empresas: elas não aparecem, não contam e não vão para a planilha. Nada é
 * apagado na carga (a carga não grava nada nas empresas).
 */
export function semDemonstracao<T extends object>(lista: T[]): T[] {
  return lista.filter((l) => (l as { exemplo?: unknown }).exemplo !== true);
}

/* ---------- CSV exportado ---------- */

/** Começo de campo que o Excel lê como fórmula. */
const INICIO_DE_FORMULA = /^[=+\-@\t\r]/;

/** Põe um apóstrofo na frente do campo que viraria fórmula no Excel. */
function semFormula(s: string) {
  return INICIO_DE_FORMULA.test(s) ? "'" + s : s;
}

/** Tira o apóstrofo que a exportação pôs (só quando ele protege um começo de fórmula). */
function tirarProtecao(s: string) {
  return s.startsWith("'") && INICIO_DE_FORMULA.test(s.slice(1)) ? s.slice(1) : s;
}

function aspas(v: unknown) {
  const s = v === undefined || v === null ? "" : String(v);
  return `"${semFormula(s).replace(/"/g, '""')}"`;
}

const nota1Casa = (n?: number) => (typeof n === "number" && isFinite(n) ? n.toFixed(1).replace(".", ",") : "");

export const COLUNAS_CSV = ["Nome", "Telefone", "Site", "Endereço", "Nota", "Avaliações", "Busca", "Cidade", "Contatado"] as const;

/** O CSV para o Excel: BOM, `;`, `\r\n`, tudo entre aspas, nota com vírgula e 1 casa, Contatado "Sim" ou "Não". */
export function gerarCsv(leads: LeadNovo[]) {
  const linhas = leads.map((l) =>
    [l.nome, l.telefone, l.site, l.endereco, nota1Casa(l.nota), l.avaliacoes, l.termo, l.cidade, l.contatado ? "Sim" : "Não"]
      .map(aspas)
      .join(";"),
  );
  return "\uFEFF" + [COLUNAS_CSV.map(aspas).join(";"), ...linhas].join("\r\n");
}

/* ---------- Leitura do resultado (JSON ou CSV) ---------- */

type Bruto = Record<string, unknown>;

function num(v: unknown): number | undefined {
  if (typeof v === "number") return isFinite(v) ? v : undefined;
  if (typeof v === "string" && v.trim()) {
    const n = parseFloat(v.replace(",", "."));
    return isNaN(n) ? undefined : n;
  }
  return undefined;
}

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

/** Um item do Apify (ou uma linha do CSV) vira lead. Nomes do Apify, do original e das colunas do CSV exportado. */
function converter(o: unknown): LeadNovo | null {
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const b = o as Bruto;
  const nome = str(b.title) || str(b.nome) || str(b.name) || str(b.Nome);
  if (!nome) return null;
  return {
    nome,
    telefone: str(b.phone) || str(b.phoneUnformatted) || str(b.telefone) || str(b.Telefone),
    site: str(b.website) || str(b.site) || str(b.Site),
    endereco: str(b.address) || str(b.endereco) || str(b["endereço"]) || str(b["Endereço"]),
    nota: num(b.totalScore) ?? num(b.rating) ?? num(b.nota) ?? num(b.Nota),
    avaliacoes: num(b.reviewsCount) ?? num(b.reviews) ?? num(b.avaliacoes) ?? num(b["avaliações"]) ?? num(b["Avaliações"]),
    termo: str(b.searchString) || str(b.Busca),
    cidade: str(b.city) || str(b.Cidade),
  };
}

/** O separador: o que mais aparece (fora de aspas) na primeira linha. Empate fica com `,`. */
function acharSeparador(t: string) {
  let dentro = false;
  let pv = 0;
  let vg = 0;
  for (const c of t) {
    if (c === '"') dentro = !dentro;
    else if (!dentro && (c === "\n" || c === "\r")) break;
    else if (!dentro && c === ";") pv++;
    else if (!dentro && c === ",") vg++;
  }
  return pv > vg ? ";" : ",";
}

/**
 * Lê o CSV caractere a caractere: as aspas valem antes das linhas, então a quebra de linha dentro de campo fica no campo.
 * A aspa só abre um campo entre aspas no começo do campo (LGM-1.3, REL-001): `Bar 5" TV` fica como está.
 * `aberto` diz que o arquivo terminou com uma aspa sem fechar; nesse caso, linhas podem ter ficado de fora.
 */
function lerLinhasCsv(t: string, sep: string): { linhas: string[][]; aberto: boolean } {
  const linhas: string[][] = [];
  let linha: string[] = [];
  let campo = "";
  let dentro = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dentro) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          campo += '"';
          i++;
        } else dentro = false;
      } else campo += c;
    } else if (c === '"' && !campo.trim()) {
      dentro = true;
      campo = "";
    } else if (c === sep) {
      linha.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo);
      linhas.push(linha);
      linha = [];
      campo = "";
    } else campo += c;
  }
  linha.push(campo);
  linhas.push(linha);
  return { linhas: linhas.filter((l) => l.some((c) => c.trim())), aberto: dentro };
}

/** O que a leitura achou: os leads, quantos itens ou linhas ficaram de fora e se o arquivo terminou com aspa aberta. */
export type Leitura = {
  leads: LeadNovo[];
  /** Itens do JSON ou linhas do CSV que não viraram lead (como os sem nome). */
  ignorados: number;
  /** O CSV terminou com uma aspa sem fechar: o resto do arquivo pode ter virado um campo só. */
  incompleto: boolean;
};

/**
 * Lê o resultado do Apify (JSON em lista ou objeto, ou CSV com `;` ou `,`) e conta o que ficou de fora.
 * JSON inválido lança o erro do JSON.parse: quem chama mostra a frase da tela (LGM-1.3, REL-002).
 */
export function lerResultadoDetalhado(texto: string): Leitura {
  const t = texto.replace(/^\uFEFF/, "").trim();
  if (!t) return { leads: [], ignorados: 0, incompleto: false };
  if (t.startsWith("[") || t.startsWith("{")) {
    const dados: unknown = JSON.parse(t);
    const lista = Array.isArray(dados) ? dados : [dados];
    const leads = lista.map(converter).filter((x): x is LeadNovo => !!x);
    return { leads, ignorados: lista.length - leads.length, incompleto: false };
  }
  const sep = acharSeparador(t);
  const { linhas, aberto } = lerLinhasCsv(t, sep);
  if (linhas.length < 2) return { leads: [], ignorados: 0, incompleto: aberto };
  const cab = linhas[0].map((c) => c.trim());
  const leads = linhas
    .slice(1)
    .map((cols) => {
      const o: Bruto = {};
      cab.forEach((c, i) => (o[c] = cols[i] === undefined ? undefined : tirarProtecao(cols[i])));
      return converter(o);
    })
    .filter((x): x is LeadNovo => !!x);
  return { leads, ignorados: linhas.length - 1 - leads.length, incompleto: aberto };
}

/** Lê o resultado do Apify (JSON em lista ou objeto, ou CSV com `;` ou `,`). Itens sem nome ficam de fora. */
export function lerResultado(texto: string): LeadNovo[] {
  return lerResultadoDetalhado(texto).leads;
}
