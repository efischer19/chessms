# ADR-003: A game is a list of move indices, packed into one number

Status: Accepted (2026-11-29)

## Context
The whole game must fit in a URL that survives SMS and chat apps, and links get long: PGN for a 100-move game is over 1 KB. Every position has a list of legal moves that both players' browsers (and the Worker) can generate identically, so a move can be stored as its position in that list.

## Decision
- `legalMoves(position)` returns moves in a **fixed order**: by from-square (a1 = 0 … h8 = 63), then to-square, then promotion piece (knight, bishop, rook, queen). A move is stored as its index in that list.
- A game is packed into one non-negative `BigInt` in **mixed radix**. From least significant: a status digit (base 8), the ply count (base 4096), then each move's index in the base of that ply's legal-move count, first move first. This is as small as the information allows: about 4.9 bits per ply in typical play, so a 200-ply game is about 125 bytes.
- The number is written in **unpadded base64url** (`A–Z a–z 0–9 - _`), least significant 6 bits last, after one **version character**. Version `A` is this format. An empty game is `?g=A`.
- **Status digit:** 0 in progress, 1 draw offered by the player who just moved, 2 draw agreed, 3 the player to move resigned, 4 draw claimed (threefold repetition or the 50-move rule). Values 5–7 are reserved. Checkmate, stalemate and automatic draws are worked out from the moves and aren't stored.
- Decoding checks everything: the version, the alphabet, every index against its ply's move count, no moves after a finished game, a status that fits the position, and nothing left over. A link that fails any check is rejected, never half-loaded.

## Consequences
- Links are short, and a forged link can only ever describe a legal game.
- **The move order and the codec can never change** for version `A`: either change silently rewrites every game in progress. A new format means a new version character, and the old version keeps decoding.
- Encoding and decoding replay the game, which is a few milliseconds even for long games.
- Games are capped at 4095 plies. No real game gets close; the fivefold and 75-move rules end games long before that.
