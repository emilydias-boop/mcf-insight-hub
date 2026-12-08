// Stage 3 of the MCF restyle: DOM annotations the shared Table uses under `.tema-mcf`.
// Presentation only — it writes data-* attributes that tema-mcf.css reads; it never touches data or handlers.

export type CartoesConfig = {
  /** Header text of the column shown as the card title (default: first labelled column). */
  titulo?: string;
  /** Header text of the status column (default: "Status" / "Situação"). */
  status?: string;
  /** Header text of the highlighted amount (default: first "Saldo/Valor/Total…" column). */
  valor?: string;
};

const NUMERICO = /^(R\$\s*)?[-+−]?\s*(R\$\s*)?\d[\d.,]*\s*(%|x|pts?)?$/i;
const VAZIO = /^[-—–]?$/;
const AMOSTRA = 15;

const limpo = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const igual = (a: string, b?: string) => !!b && a.localeCompare(b, "pt-BR", { sensitivity: "base" }) === 0;
const temSelecao = (el: Element) => !!el.querySelector('[role="checkbox"], input[type="checkbox"], input[type="radio"]');
const marcar = (el: Element, nome: string, valor: string | null) => {
  if (valor === null) {
    if (el.hasAttribute(nome)) el.removeAttribute(nome);
  } else if (el.getAttribute(nome) !== valor) el.setAttribute(nome, valor);
};

type Papel = "selecao" | "titulo" | "status" | "valor" | "acoes";

export function rotularTabela(table: HTMLTableElement, cartoes: boolean | CartoesConfig | undefined) {
  const linhaCab = table.tHead?.rows[table.tHead.rows.length - 1];
  const colunas: { th: HTMLTableCellElement; rotulo: string }[] = [];
  if (linhaCab) {
    for (const th of Array.from(linhaCab.cells)) {
      const rotulo = th.getAttribute("data-rotulo-fixo") ?? limpo(th.textContent);
      for (let i = 0; i < (th.colSpan || 1); i++) colunas.push({ th, rotulo });
    }
  }
  const n = colunas.length;
  if (!n) return;

  const linhas: HTMLTableRowElement[] = [];
  for (const corpo of Array.from(table.tBodies)) linhas.push(...Array.from(corpo.rows));
  if (table.tFoot) linhas.push(...Array.from(table.tFoot.rows));

  // Map every body cell to its column, honouring colSpan.
  const grade = linhas.map((tr) => {
    const celulas: { td: HTMLTableCellElement; col: number; cheio: boolean }[] = [];
    let col = 0;
    for (const td of Array.from(tr.cells)) {
      const span = td.colSpan || 1;
      celulas.push({ td, col, cheio: span >= n || (tr.cells.length === 1 && n > 1) });
      col += span;
    }
    return celulas;
  });

  // Numeric columns: every sampled non-empty value looks like a number/currency/percentage.
  const numerica = colunas.map(() => false);
  for (let c = 0; c < n; c++) {
    let vistos = 0;
    let ok = true;
    for (const celulas of grade) {
      if (vistos >= AMOSTRA) break;
      const cel = celulas.find((x) => x.col === c && !x.cheio && (x.td.colSpan || 1) === 1);
      if (!cel) continue;
      if (/text-(center|left)/.test(cel.td.className)) { ok = false; break; }
      const texto = limpo(cel.td.textContent);
      if (VAZIO.test(texto)) continue;
      vistos++;
      if (!NUMERICO.test(texto)) { ok = false; break; }
    }
    numerica[c] = ok && vistos > 0 && !/text-(center|left)/.test(colunas[c].th.className);
  }

  // Card roles (only for tables that opted into card mode).
  const papeis: (Papel | null)[] = colunas.map(() => null);
  if (cartoes) {
    const cfg: CartoesConfig = typeof cartoes === "object" ? cartoes : {};
    const primeira = grade.find((l) => l.length > 1) ?? [];
    colunas.forEach(({ th, rotulo }, c) => {
      const cel = primeira.find((x) => x.col === c)?.td;
      const interativo = !!cel && (temSelecao(cel) || !!cel.querySelector("button, [role='button']"));
      // Leading slot: select-all header, or an unlabelled first column holding a checkbox / expand button.
      if (temSelecao(th) || (!rotulo && c === 0 && interativo && !limpo(cel!.textContent))) papeis[c] = "selecao";
      else if (/^aç(ão|ões)$/i.test(rotulo) || (!rotulo && c === n - 1)) papeis[c] = "acoes";
    });
    const livre = (c: number) => papeis[c] === null;
    const achar = (alvo: string | undefined, padrao: RegExp | null) => {
      let c = alvo ? colunas.findIndex((x, i) => livre(i) && igual(x.rotulo, alvo)) : -1;
      if (c < 0 && padrao) c = colunas.findIndex((x, i) => livre(i) && padrao.test(x.rotulo));
      return c;
    };
    let t = achar(cfg.titulo, null);
    if (t < 0) t = achar(undefined, /^(cliente|nome|usuário|colaborador|pagador|closer|sdr|lead|título)/i);
    if (t < 0) t = colunas.findIndex((x, i) => livre(i) && !!x.rotulo);
    if (t >= 0) papeis[t] = "titulo";
    const s = achar(cfg.status, /^(status|situação)$/i);
    if (s >= 0) papeis[s] = "status";
    const v = achar(cfg.valor, /^(saldo|valor|total)/i);
    if (v >= 0) papeis[v] = "valor";
  }

  // A lone icon button sits beside the title; if any row has several buttons or a labelled one,
  // the whole column moves to its own row so every card looks the same.
  const acoesBarra = colunas.map(() => false);
  if (cartoes) {
    for (const celulas of grade) {
      for (const { td, col, cheio } of celulas) {
        if (cheio || col >= n || papeis[col] !== "acoes" || acoesBarra[col]) continue;
        if (td.querySelectorAll("button, a[href], [role='button']").length > 1 || limpo(td.textContent)) acoesBarra[col] = true;
      }
    }
  }

  const feitos = new Set<Element>();
  colunas.forEach(({ th }, c) => {
    if (feitos.has(th)) return;
    feitos.add(th);
    marcar(th, "data-num", numerica[c] ? "" : null);
    marcar(th, "data-papel", papeis[c]);
    const ordenavel = cartoes && (temSelecao(th) || /cursor-pointer/.test(th.className) || !!th.querySelector("button, [role='button']"));
    marcar(th, "data-ordenavel", ordenavel ? "" : null);
  });

  for (const celulas of grade) {
    for (const { td, col, cheio } of celulas) {
      if (cheio || col >= n) {
        marcar(td, "data-papel", cartoes ? "cheio" : null);
        marcar(td, "data-num", null);
        continue;
      }
      marcar(td, "data-num", numerica[col] && (td.colSpan || 1) === 1 ? "" : null);
      if (!cartoes) continue;
      marcar(td, "data-rotulo", colunas[col].rotulo);
      let papel: string | null = papeis[col];
      if (papel === "acoes") papel = !td.querySelector("button, a[href], [role='button']") && !limpo(td.textContent) ? "acoes-vazio" : acoesBarra[col] ? "acoes-barra" : "acoes";
      marcar(td, "data-papel", papel);
    }
  }
}

/** Keeps a table annotated while its rows change. Does nothing outside the logged-in MCF theme. */
export function observarTabela(table: HTMLTableElement, cartoes: boolean | CartoesConfig | undefined) {
  if (typeof MutationObserver === "undefined" || !document.documentElement.classList.contains("tema-mcf")) return () => {};
  let quadro = 0;
  const rodar = () => {
    quadro = 0;
    rotularTabela(table, cartoes);
  };
  const agendar = () => {
    if (!quadro) quadro = requestAnimationFrame(rodar);
  };
  rodar();
  const obs = new MutationObserver(agendar);
  obs.observe(table, { childList: true, subtree: true, characterData: true });
  return () => {
    obs.disconnect();
    if (quadro) cancelAnimationFrame(quadro);
  };
}
