/**
 * The board: 64 squares in an ARIA grid with a roving tabindex. Moves are made
 * by tapping a piece then a square, by dragging (Pointer Events), or with the
 * arrow keys and Enter/Space. The board only reports from/to; the caller works
 * out promotion and plays the move.
 */
import { PIECE_NAMES, PIECE_SHAPES, OUTLINE } from "../core/pieces.js";
import { WHITE, colorOf, squareName, typeOf } from "../core/position.js";
import type { Color, Move, PieceType, Position } from "../core/position.js";

export interface BoardView {
  readonly position: Position;
  /** Legal moves the viewer may make, or null when the board is read-only. */
  readonly legal: readonly Move[] | null;
  readonly lastMove: Move | null;
  /** The colour at the bottom of the board. */
  readonly orientation: Color;
  /** The checked king's square, or -1. */
  readonly check: number;
}

export interface Board {
  render(view: BoardView): void;
  /** Moves keyboard focus onto the board (the focused square, or the first). */
  focus(): void;
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** Adds the piece symbols (`#piece-w1` … `#piece-b6`) to the page once. */
export function installPieceSprites(doc: Document): void {
  if (doc.getElementById("piece-sprites")) return;
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.id = "piece-sprites";
  svg.setAttribute("aria-hidden", "true");
  svg.style.display = "none";
  for (const color of ["w", "b"]) {
    for (const [type, shapes] of Object.entries(PIECE_SHAPES)) {
      const symbol = doc.createElementNS(SVG_NS, "symbol");
      symbol.id = `piece-${color}${type}`;
      symbol.setAttribute("viewBox", "0 0 100 100");
      symbol.setAttribute("class", `piece-art piece-${color === "w" ? "white" : "black"}`);
      for (const s of shapes) {
        let el: SVGElement;
        if (s.kind === "poly") {
          el = doc.createElementNS(SVG_NS, "polygon");
          el.setAttribute("points", s.points.map((p) => p.join(",")).join(" "));
        } else if (s.kind === "circle") {
          el = doc.createElementNS(SVG_NS, "circle");
          el.setAttribute("cx", String(s.cx));
          el.setAttribute("cy", String(s.cy));
          el.setAttribute("r", String(s.r));
        } else {
          el = doc.createElementNS(SVG_NS, "line");
          el.setAttribute("x1", String(s.from[0]));
          el.setAttribute("y1", String(s.from[1]));
          el.setAttribute("x2", String(s.to[0]));
          el.setAttribute("y2", String(s.to[1]));
          el.setAttribute("class", "detail");
        }
        el.setAttribute("stroke-width", String(OUTLINE));
        symbol.append(el);
      }
      svg.append(symbol);
    }
  }
  doc.body.prepend(svg);
}

export function pieceLabel(p: number): string {
  return `${colorOf(p) === WHITE ? "white" : "black"} ${PIECE_NAMES[typeOf(p) as PieceType]}`;
}

function pieceSvg(doc: Document, p: number): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "piece");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("aria-hidden", "true");
  const use = doc.createElementNS(SVG_NS, "use");
  use.setAttribute("href", `#piece-${colorOf(p) === WHITE ? "w" : "b"}${typeOf(p)}`);
  svg.append(use);
  return svg;
}

export function createBoard(
  root: HTMLElement,
  onMove: (from: number, to: number) => void,
  announce: (message: string) => void = () => {},
): Board {
  const doc = root.ownerDocument;
  installPieceSprites(doc);
  root.setAttribute("role", "grid");
  const rows: HTMLElement[] = [];
  const cells = new Map<number, HTMLElement>();
  for (let i = 0; i < 8; i++) {
    const row = doc.createElement("div");
    row.setAttribute("role", "row");
    row.className = "rank";
    rows.push(row);
    root.append(row);
  }
  for (let sq = 0; sq < 64; sq++) {
    const cell = doc.createElement("div");
    cell.setAttribute("role", "gridcell");
    cell.className = `square ${((sq >> 3) + (sq & 7)) % 2 === 0 ? "dark" : "light"}`;
    cell.dataset["sq"] = String(sq);
    cell.tabIndex = -1;
    cells.set(sq, cell);
  }

  let view: BoardView | null = null;
  let selected = -1;
  let focused = 12; // e2: a sensible first stop
  let drag: { from: number; pointer: number; x: number; y: number; ghost: SVGSVGElement | null } | null = null;

  const movesFrom = (sq: number): readonly Move[] => view?.legal?.filter((m) => m.from === sq) ?? [];
  const canSelect = (sq: number): boolean => movesFrom(sq).length > 0;

  function layout(orientation: Color): void {
    // Visual order: the bottom-left square is a1 for White, h8 for Black.
    for (let vr = 0; vr < 8; vr++) {
      const row = rows[vr];
      if (!row) continue;
      const rank = orientation === WHITE ? 7 - vr : vr;
      const ordered: HTMLElement[] = [];
      for (let vf = 0; vf < 8; vf++) {
        const file = orientation === WHITE ? vf : 7 - vf;
        const cell = cells.get(rank * 8 + file);
        if (cell) ordered.push(cell);
      }
      row.replaceChildren(...ordered);
    }
    // Coordinates along the bottom and left edges.
    for (const [sq, cell] of cells) {
      for (const c of cell.querySelectorAll(".coord")) c.remove();
      const name = squareName(sq);
      const addCoord = (kind: string, text: string): void => {
        const span = doc.createElement("span");
        span.className = `coord ${kind}`;
        span.setAttribute("aria-hidden", "true");
        span.textContent = text;
        cell.prepend(span);
      };
      if (sq >> 3 === (orientation === WHITE ? 0 : 7)) addCoord("file", name[0] ?? "");
      if ((sq & 7) === (orientation === WHITE ? 0 : 7)) addCoord("rank", name[1] ?? "");
    }
  }

  function paint(): void {
    if (!view) return;
    const targets = new Set(selected >= 0 ? movesFrom(selected).map((m) => m.to) : []);
    for (const [sq, cell] of cells) {
      const p = view.position.board[sq] ?? 0;
      const name = squareName(sq);
      const parts = [name, p ? pieceLabel(p) : "empty"];
      if (sq === view.check) parts.push("in check");
      if (view.lastMove && (sq === view.lastMove.from || sq === view.lastMove.to)) parts.push("last move");
      if (targets.has(sq)) parts.push("can move here");
      cell.setAttribute("aria-label", parts.join(", "));
      cell.setAttribute("aria-selected", String(sq === selected));
      cell.toggleAttribute("data-last", Boolean(view.lastMove && (sq === view.lastMove.from || sq === view.lastMove.to)));
      cell.toggleAttribute("data-target", targets.has(sq));
      cell.toggleAttribute("data-capture", targets.has(sq) && p !== 0);
      cell.toggleAttribute("data-check", sq === view.check);
      cell.toggleAttribute("data-movable", canSelect(sq));
      cell.tabIndex = sq === focused ? 0 : -1;
      const want = p ? `${p}` : "";
      if (cell.dataset["piece"] !== want) {
        cell.dataset["piece"] = want;
        cell.querySelector(".piece")?.remove();
        if (p) cell.append(pieceSvg(doc, p));
      }
    }
    root.toggleAttribute("data-locked", view.legal === null);
    root.setAttribute("aria-readonly", String(view.legal === null));
  }

  /** A tap or Enter on a square. */
  function activate(sq: number): void {
    if (!view?.legal) return;
    if (selected >= 0 && movesFrom(selected).some((m) => m.to === sq)) {
      const from = selected;
      selected = -1;
      paint();
      onMove(from, sq);
      return;
    }
    const was = selected;
    selected = canSelect(sq) && sq !== selected ? sq : -1;
    paint();
    const p = view.position.board[sq] ?? 0;
    if (selected >= 0) {
      const n = movesFrom(selected).length;
      announce(`${pieceLabel(p)} on ${squareName(sq)} selected: ${n} ${n === 1 ? "move" : "moves"}. Choose a square.`);
    } else if (was >= 0) {
      announce("Selection cleared.");
    }
  }

  const squareAt = (x: number, y: number): number => {
    const el = doc.elementFromPoint(x, y)?.closest<HTMLElement>("[data-sq]");
    return el && root.contains(el) ? Number(el.dataset["sq"]) : -1;
  };

  root.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !view?.legal) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (sq < 0) return;
    focused = sq;
    if (canSelect(sq)) {
      e.preventDefault(); // no text selection or native image drag
      drag = { from: sq, pointer: e.pointerId, x: e.clientX, y: e.clientY, ghost: null };
      root.setPointerCapture(e.pointerId);
    }
  });

  root.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      const p = view?.position.board[drag.from] ?? 0;
      const cell = cells.get(drag.from);
      drag.ghost = pieceSvg(doc, p);
      drag.ghost.classList.add("ghost");
      const size = cell?.getBoundingClientRect().width ?? 48;
      drag.ghost.style.inlineSize = `${size * 1.15}px`;
      doc.body.append(drag.ghost);
      cell?.setAttribute("data-dragging", "");
      selected = drag.from;
      paint();
    }
    drag.ghost.style.translate = `${e.clientX}px ${e.clientY}px`;
  });

  const endDrag = (e: PointerEvent, cancelled: boolean): void => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const { from, ghost } = drag;
    drag = null;
    cells.get(from)?.removeAttribute("data-dragging");
    if (!ghost) {
      if (!cancelled) activate(from);
      return;
    }
    ghost.remove();
    const to = cancelled ? -1 : squareAt(e.clientX, e.clientY);
    if (to >= 0 && to !== from && movesFrom(from).some((m) => m.to === to)) {
      selected = -1;
      paint();
      onMove(from, to);
    } else {
      selected = to === from ? from : -1;
      paint();
    }
  };
  root.addEventListener("pointerup", (e) => endDrag(e, false));
  root.addEventListener("pointercancel", (e) => endDrag(e, true));

  // A tap on an empty or enemy square (no drag started) still needs handling.
  root.addEventListener("click", (e) => {
    if (e.detail === 0) return; // keyboard "clicks" are handled in keydown
    const sq = squareAt(e.clientX, e.clientY);
    if (sq >= 0 && !canSelect(sq)) {
      focused = sq;
      activate(sq);
    }
  });

  root.addEventListener("keydown", (e) => {
    if (!view) return;
    const flip = view.orientation === WHITE ? 1 : -1;
    const deltas: Record<string, [number, number]> = {
      ArrowUp: [0, flip], ArrowDown: [0, -flip], ArrowLeft: [-flip, 0], ArrowRight: [flip, 0],
    };
    const d = deltas[e.key];
    if (d) {
      const f = (focused & 7) + d[0];
      const r = (focused >> 3) + d[1];
      if (f < 0 || f > 7 || r < 0 || r > 7) return; // at the edge: leave the key to the browser
      e.preventDefault();
      focused = r * 8 + f;
      paint();
      cells.get(focused)?.focus();
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate(focused);
    } else if (e.key === "Escape" && selected >= 0) {
      selected = -1;
      paint();
      announce("Selection cleared.");
    }
  });

  root.addEventListener("focusin", (e) => {
    const sq = Number((e.target as HTMLElement).dataset["sq"] ?? -1);
    if (sq >= 0 && sq !== focused) {
      focused = sq;
      paint();
    }
  });

  return {
    render(next) {
      const flipped = view?.orientation !== next.orientation;
      view = next;
      if (selected >= 0 && !canSelect(selected)) selected = -1;
      if (flipped) layout(next.orientation);
      paint();
    },
    focus() {
      cells.get(focused)?.focus();
    },
  };
}
