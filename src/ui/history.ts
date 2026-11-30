/**
 * The move list and the back/forward controls. Shows which ply is on the board;
 * choosing one asks the page to show that position.
 */
export interface HistoryView {
  readonly san: readonly string[];
  /** Plies shown on the board: 0 is the start, san.length the latest. */
  readonly shown: number;
}

export interface History {
  render(view: HistoryView): void;
}

export function createHistory(root: HTMLElement, onShow: (ply: number) => void): History {
  const doc = root.ownerDocument;
  root.className = "history";
  root.setAttribute("aria-label", "Moves");
  const nav = doc.createElement("div");
  nav.className = "history-nav";
  const mk = (label: string, text: string, keys: string): HTMLButtonElement => {
    const b = doc.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    b.setAttribute("aria-keyshortcuts", keys);
    return b;
  };
  const first = mk("Start of the game", "⏮", "Home");
  const back = mk("Previous move", "◀", "ArrowLeft");
  const where = doc.createElement("output");
  const forward = mk("Next move", "▶", "ArrowRight");
  const latest = mk("Latest move", "⏭", "End");
  nav.append(first, back, where, forward, latest);
  const list = doc.createElement("ol");
  list.className = "moves";
  root.append(nav, list);

  let view: HistoryView = { san: [], shown: 0 };
  const go = (ply: number): void => {
    const target = Math.max(0, Math.min(view.san.length, ply));
    if (target !== view.shown) onShow(target);
  };
  first.addEventListener("click", () => go(0));
  back.addEventListener("click", () => go(view.shown - 1));
  forward.addEventListener("click", () => go(view.shown + 1));
  latest.addEventListener("click", () => go(view.san.length));
  list.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-ply]");
    if (b) go(Number(b.dataset["ply"]));
  });
  // Arrow keys step through the game, except where they mean something else.
  doc.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement;
    if (e.altKey || e.ctrlKey || e.metaKey || t.closest("[role=grid], input, textarea, select, dialog")) return;
    const step: Record<string, () => number> = {
      ArrowLeft: () => view.shown - 1, ArrowRight: () => view.shown + 1, Home: () => 0, End: () => view.san.length,
    };
    const f = step[e.key];
    if (f && view.san.length > 0) {
      e.preventDefault();
      go(f());
    }
  });

  return {
    render(next) {
      view = next;
      const n = next.san.length;
      root.hidden = n === 0;
      first.disabled = back.disabled = next.shown === 0;
      forward.disabled = latest.disabled = next.shown === n;
      where.textContent = next.shown === n ? `Latest (${n} ${n === 1 ? "ply" : "plies"})`
        : next.shown === 0 ? "Start" : `Ply ${next.shown} of ${n}`;
      const items: HTMLLIElement[] = [];
      for (let i = 0; i < n; i += 2) {
        const li = doc.createElement("li");
        const num = doc.createElement("span");
        num.className = "num";
        num.textContent = `${i / 2 + 1}.`;
        li.append(num);
        for (const ply of [i + 1, i + 2]) {
          const san = next.san[ply - 1];
          if (san === undefined) continue;
          const b = doc.createElement("button");
          b.type = "button";
          b.dataset["ply"] = String(ply);
          b.textContent = san;
          b.setAttribute("aria-label", `${ply % 2 === 1 ? "White" : "Black"} ${san}, move ${i / 2 + 1}`);
          if (ply === next.shown) b.setAttribute("aria-current", "true");
          li.append(b);
        }
        items.push(li);
      }
      list.replaceChildren(...items);
      list.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
    },
  };
}
