/**
 * The page: read the game from `?g=`, show it facing the player to move, let
 * them make one move (or another action), then send the new link.
 */
import { colorName, headline, lastMoveLine, shareText } from "./core/describe.js";
import { Status, claimableDraws, finalPosition, replay, result } from "./core/game.js";
import type { Game, Replay } from "./core/game.js";
import { codeFromSearch, decodeGame, encodeGame } from "./core/link.js";
import { inCheck, kingSquare } from "./core/movegen.js";
import { other } from "./core/position.js";
import type { Move, PieceType } from "./core/position.js";
import { createBoard } from "./ui/board.js";
import { createHistory } from "./ui/history.js";
import { bindThemeToggle } from "./ui/theme.js";

/** Something the player has done here but not sent yet. */
type Pending =
  | { readonly kind: "move"; readonly move: Move; readonly offer: boolean }
  | { readonly kind: "resign" }
  | { readonly kind: "accept" }
  | { readonly kind: "claim" };

interface State {
  /** The game as the link we were opened with describes it. */
  readonly base: Game;
  readonly baseReplay: Replay;
  readonly pending: Pending | null;
  /** The ply shown on the board when looking back through the game, or null for the latest. */
  readonly viewing: number | null;
}

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing`);
  return el as T;
};

const boardEl = $("board");
const headlineEl = $("headline");
const lastMoveEl = $("last-move");
const noticeEl = $("notice");
const actionsEl = $("actions");
const announceEl = $("announce");
const promotionDialog = $<HTMLDialogElement>("promotion");
const resignDialog = $<HTMLDialogElement>("confirm-resign");

function load(): State | null {
  const saved: unknown = history.state;
  // After a reload with an unsent move, history.state remembers the link we came from.
  const baseCode = typeof saved === "object" && saved !== null && "base" in saved && typeof saved.base === "string"
    ? saved.base : codeFromSearch(location.search);
  if (baseCode === null) {
    const base: Game = { moves: [], status: Status.Playing };
    return { base, baseReplay: replay(base.moves), pending: null, viewing: null };
  }
  const decoded = decodeGame(baseCode);
  if ("error" in decoded) return null;
  let pending: Pending | null = null;
  const here = codeFromSearch(location.search);
  if (here !== null && here !== baseCode) {
    const now = decodeGame(here);
    if (!("error" in now)) {
      const extra = now.game.moves.length - decoded.game.moves.length;
      const move = now.game.moves[now.game.moves.length - 1];
      if (extra === 1 && move) pending = { kind: "move", move, offer: now.game.status === Status.DrawOffered };
      else if (extra === 0 && now.game.status === Status.Resigned) pending = { kind: "resign" };
      else if (extra === 0 && now.game.status === Status.DrawAgreed) pending = { kind: "accept" };
      else if (extra === 0 && now.game.status === Status.DrawClaimed) pending = { kind: "claim" };
    }
  }
  return { base: decoded.game, baseReplay: decoded.replay, pending, viewing: null };
}

/** The game as it stands with the pending action applied. */
function current(state: State): Game {
  const p = state.pending;
  const moves = state.base.moves;
  switch (p?.kind) {
    case undefined: return state.base;
    case "move": return { moves: [...moves, p.move], status: p.offer ? Status.DrawOffered : Status.Playing };
    case "resign": return { moves, status: Status.Resigned };
    case "accept": return { moves, status: Status.DrawAgreed };
    case "claim": return { moves, status: Status.DrawClaimed };
  }
}

let state = load();
let lastAnnouncement = "";

function announce(message: string): void {
  // VoiceOver skips a repeat of the last message, so make repeats differ.
  const text = message === lastAnnouncement ? `${message} ` : message;
  lastAnnouncement = text;
  announceEl.textContent = text;
}

function playLink(game: Game): string {
  return new URL(`/play?g=${encodeGame(game)}`, location.origin).href;
}

const board = createBoard(boardEl, (from, to) => void onBoardMove(from, to), (m) => announce(m));
const moveList = createHistory($("history"), (ply) => {
  if (!state) return;
  const latest = current(state).moves.length;
  state = { ...state, viewing: ply === latest ? null : ply };
  render();
  announce(ply === latest ? "Back to the latest position." : `Showing the position after ply ${ply}.`);
});

async function choosePromotion(): Promise<PieceType | null> {
  promotionDialog.returnValue = "";
  promotionDialog.showModal();
  await new Promise((resolve) => promotionDialog.addEventListener("close", resolve, { once: true }));
  const value = Number(promotionDialog.returnValue);
  promotionDialog.returnValue = "";
  return value >= 2 && value <= 5 ? (value as PieceType) : null;
}

async function onBoardMove(from: number, to: number): Promise<void> {
  if (!state || state.pending) return;
  const candidates = state.baseReplay.legal.filter((m) => m.from === from && m.to === to);
  let move = candidates[0];
  if (candidates.length > 1) {
    const promotion = await choosePromotion();
    move = candidates.find((m) => m.promotion === promotion);
  }
  if (!move) {
    board.focus();
    return;
  }
  setPending({ kind: "move", move, offer: false });
}

function setPending(pending: Pending | null): void {
  if (!state) return;
  state = { ...state, pending, viewing: null };
  const game = current(state);
  const url = pending ? `/play?g=${encodeGame(game)}` : state.base.moves.length || state.base.status
    ? `/play?g=${encodeGame(state.base)}` : "/";
  history.replaceState(pending ? { base: encodeGame(state.base) } : null, "", url);
  render();
  // Keyboard focus goes where the next step is: Send, or back to the board.
  if (pending) actionsEl.querySelector<HTMLButtonElement>("button.primary")?.focus();
  else board.focus();
  const r = replay(game.moves);
  if (!pending) announce("Taken back.");
  else if (pending.kind === "move") announce(`${lastMoveLine(r) ?? ""}. ${headline(r, game.status)}`);
  else announce(headline(r, game.status));
}

async function send(button: HTMLButtonElement, tip: HTMLElement): Promise<void> {
  if (!state) return;
  const game = current(state);
  const url = playLink(game);
  // The link goes inside the text, on its own line, so the message reads as
  // written ("1. e4 e5" then the link) wherever it's shared.
  const message = `${shareText(replay(game.moves), game.status)}\n${url}`;
  const data = { text: message };
  if (typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(data))) {
    try {
      await navigator.share(data);
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // the player closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(message);
    report(button, tip, "Link copied. Paste it in your chat.");
  } catch {
    report(button, tip, "Couldn't copy. Copy the address bar instead.");
  }
}

const tipTimers = new WeakMap<HTMLElement, number>();
function report(button: HTMLButtonElement, tip: HTMLElement, message: string): void {
  clearTimeout(tipTimers.get(tip));
  tip.textContent = "";
  requestAnimationFrame(() => { tip.textContent = message; });
  button.dataset["done"] = "";
  tipTimers.set(tip, window.setTimeout(() => { tip.textContent = ""; delete button.dataset["done"]; }, 3000));
}

function button(label: string, onClick: () => void, className = ""): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  if (className) b.className = className;
  b.addEventListener("click", onClick);
  return b;
}

function renderActions(r: Replay, game: Game): void {
  const s = state;
  if (!s) return;
  const items: HTMLElement[] = [];
  const p = s.pending;
  if (p) {
    const wrap = document.createElement("span");
    wrap.className = "copy-wrap";
    const tip = document.createElement("span");
    tip.className = "tip";
    tip.setAttribute("role", "status");
    const label = p.kind === "move" ? "Send move" : p.kind === "resign" ? "Send resignation" : "Send";
    const sendButton = button(label, () => void send(sendButton, tip), "primary");
    wrap.append(sendButton, tip);
    items.push(wrap, button("Take back", () => setPending(null)));
    if (p.kind === "move" && !result(r, game.status)) {
      const offer = document.createElement("label");
      offer.className = "check wide";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = p.offer;
      box.addEventListener("change", () => setPending({ ...p, offer: box.checked }));
      offer.append(box, "Offer a draw with this move");
      items.push(offer);
    }
  } else if (result(r, game.status)) {
    const again = document.createElement("a");
    again.className = "button primary";
    again.href = "/";
    again.textContent = "Start a new game";
    items.push(again);
  } else {
    if (game.status === Status.DrawOffered) {
      items.push(button("Accept draw", () => setPending({ kind: "accept" }), "primary"));
    }
    if (claimableDraws(r).length > 0) {
      items.push(button("Claim draw", () => setPending({ kind: "claim" })));
    }
    items.push(button("Resign", () => void confirmResign(), "danger"));
  }
  actionsEl.replaceChildren(...items);
}

async function confirmResign(): Promise<void> {
  resignDialog.returnValue = "";
  resignDialog.showModal();
  await new Promise((resolve) => resignDialog.addEventListener("close", resolve, { once: true }));
  const yes = resignDialog.returnValue === "resign";
  resignDialog.returnValue = "";
  if (yes) setPending({ kind: "resign" });
}

/** What the notice under the board says, if anything. */
function noticeText(r: Replay, game: Game): string | null {
  const s = state;
  if (!s) return null;
  const turn = colorName(finalPosition(s.baseReplay).turn);
  const opponent = colorName(other(finalPosition(s.baseReplay).turn));
  switch (s.pending?.kind) {
    case "move": return "Not sent yet. Send the move, or take it back.";
    case "resign": return `You resigned as ${turn}. Send it so ${opponent} knows.`;
    case "accept": return `You accepted the draw. Send it so ${opponent} knows.`;
    case "claim": return `You claimed a draw. Send it so ${opponent} knows.`;
    default:
      if (result(r, game.status)) return null;
      if (game.status === Status.DrawOffered) return `${opponent} offers a draw. Accept it, or decline by making your move.`;
      if (claimableDraws(r).length > 0) {
        return claimableDraws(r)[0] === "threefold"
          ? "This position has appeared three times: you may claim a draw."
          : "50 moves without a capture or pawn move: you may claim a draw.";
      }
      return null;
  }
}

function render(): void {
  if (!state) {
    $("error").hidden = false;
    boardEl.hidden = true;
    headlineEl.textContent = "Link not recognised";
    document.title = "chessms";
    return;
  }
  const game = current(state);
  const r = state.pending ? replay(game.moves) : state.baseReplay;
  const res = result(r, game.status);
  const viewing = state.viewing;
  const shownPly = viewing ?? r.moves.length;
  const pos = r.positions[shownPly] ?? finalPosition(r);
  const last = r.moves[shownPly - 1] ?? null;
  // The board faces the player whose turn it was when the link was opened.
  const orientation = finalPosition(state.baseReplay).turn;
  board.render({
    position: pos,
    legal: state.pending || res || viewing !== null ? null : r.legal,
    lastMove: last,
    orientation,
    check: inCheck(pos) ? kingSquare(pos.board, pos.turn) : -1,
  });
  boardEl.toggleAttribute("data-history", viewing !== null);
  moveList.render({ san: r.san, shown: shownPly });
  headlineEl.textContent = headline(r, game.status);
  lastMoveEl.textContent = lastMoveLine(r) ?? "White moves first.";
  document.title = `${headline(r, game.status)} · chessms`;
  const notice = viewing !== null
    ? `Looking back: ${viewing === 0 ? "the starting position" : `after ${r.san[viewing - 1] ?? ""} (ply ${viewing} of ${r.moves.length})`}. Press ⏭ to return.`
    : noticeText(r, game);
  noticeEl.hidden = notice === null;
  noticeEl.textContent = notice ?? "";
  renderActions(r, game);
}

bindThemeToggle($<HTMLButtonElement>("theme-toggle"));
render();
