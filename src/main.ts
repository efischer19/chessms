/**
 * The page: read the game from `?g=`, show it facing the player to move, let
 * them make one move (or another action), then send the new link.
 */
import { headline, lastMoveLine, shareText } from "./core/describe.js";
import { Status, finalPosition, replay, result } from "./core/game.js";
import type { Game, Replay } from "./core/game.js";
import { codeFromSearch, decodeGame, encodeGame } from "./core/link.js";
import { inCheck, kingSquare } from "./core/movegen.js";
import type { Move, PieceType } from "./core/position.js";
import { createBoard } from "./ui/board.js";

/** Something the player has done here but not sent yet. */
type Pending = { readonly kind: "move"; readonly move: Move; readonly offer: boolean };

interface State {
  /** The game as the link we were opened with describes it. */
  readonly base: Game;
  readonly baseReplay: Replay;
  readonly pending: Pending | null;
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

function load(): State | null {
  const saved: unknown = history.state;
  // After a reload with an unsent move, history.state remembers the link we came from.
  const baseCode = typeof saved === "object" && saved !== null && "base" in saved && typeof saved.base === "string"
    ? saved.base : codeFromSearch(location.search);
  if (baseCode === null) {
    const base: Game = { moves: [], status: Status.Playing };
    return { base, baseReplay: replay(base.moves), pending: null };
  }
  const decoded = decodeGame(baseCode);
  if ("error" in decoded) return null;
  let pending: Pending | null = null;
  const here = codeFromSearch(location.search);
  if (here !== null && here !== baseCode) {
    const now = decodeGame(here);
    if (!("error" in now) && now.game.moves.length === decoded.game.moves.length + 1) {
      const move = now.game.moves[now.game.moves.length - 1];
      if (move) pending = { kind: "move", move, offer: now.game.status === Status.DrawOffered };
    }
  }
  return { base: decoded.game, baseReplay: decoded.replay, pending };
}

/** The game as it stands with the pending action applied. */
function current(state: State): Game {
  const p = state.pending;
  if (!p) return state.base;
  return { moves: [...state.base.moves, p.move], status: p.offer ? Status.DrawOffered : Status.Playing };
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

const board = createBoard(boardEl, (from, to) => void onBoardMove(from, to));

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
  state = { ...state, pending };
  const game = current(state);
  const url = pending ? `/play?g=${encodeGame(game)}` : state.base.moves.length || state.base.status
    ? `/play?g=${encodeGame(state.base)}` : "/";
  history.replaceState(pending ? { base: encodeGame(state.base) } : null, "", url);
  render();
  const r = replay(game.moves);
  announce(pending ? `${lastMoveLine(r) ?? ""}. ${headline(r, game.status)}` : "Move taken back.");
}

async function send(button: HTMLButtonElement, tip: HTMLElement): Promise<void> {
  if (!state) return;
  const game = current(state);
  const url = playLink(game);
  const text = shareText(replay(game.moves), game.status);
  const data = { title: "chessms", text, url };
  if (typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(data))) {
    try {
      await navigator.share(data);
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // the player closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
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
  if (s.pending) {
    const wrap = document.createElement("span");
    wrap.className = "copy-wrap";
    const tip = document.createElement("span");
    tip.className = "tip";
    tip.setAttribute("role", "status");
    const sendButton = button("Send move", () => void send(sendButton, tip), "primary");
    wrap.append(sendButton, tip);
    items.push(wrap, button("Take back", () => setPending(null)));
  } else if (result(r, game.status)) {
    const again = document.createElement("a");
    again.className = "button primary";
    again.href = "/";
    again.textContent = "New game";
    items.push(again);
  }
  actionsEl.replaceChildren(...items);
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
  const pos = finalPosition(r);
  const res = result(r, game.status);
  const last = r.moves[r.moves.length - 1] ?? null;
  // The board faces the player whose turn it was when the link was opened.
  const orientation = finalPosition(state.baseReplay).turn;
  board.render({
    position: pos,
    legal: state.pending || res ? null : r.legal,
    lastMove: last,
    orientation,
    check: inCheck(pos) ? kingSquare(pos.board, pos.turn) : -1,
  });
  headlineEl.textContent = headline(r, game.status);
  lastMoveEl.textContent = lastMoveLine(r) ?? "White moves first.";
  document.title = `${headline(r, game.status)} · chessms`;
  noticeEl.hidden = !state.pending;
  if (state.pending) noticeEl.textContent = "Not sent yet. Send the move, or take it back.";
  renderActions(r, game);
}

render();
