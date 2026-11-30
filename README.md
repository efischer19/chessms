# chessms

Correspondence chess by link. Make a move, tap **Send move**, and the link goes into whatever chat you already use: iMessage, WhatsApp, SMS, Discord. Your friend opens it, sees your move, makes theirs and sends one back.

**Play:** <https://chess.eric-fischer.codes> *(not live yet)*

- No accounts, no app to install, no database. The whole game is in the link.
- Links unfurl into a picture of the board and the last move ("Move 14: White played Nf3").
- Full rules: castling, en passant, promotion, check, mate, stalemate and the draw rules. Offer a draw, accept one or resign.
- Step back through the game to see how you got here, or spot that you've opened an old link.
- Our own piece designs. The rules of chess are traditional; this project copies no existing product's art or look.

Not in scope: accounts, matchmaking, ratings, clocks (which need a trusted server clock) and chat.

## Develop

```sh
npm ci
npm run build      # compile to dist/
npm test           # unit tests (node:test)
npm run serve      # http://localhost:8000, Worker routes included
```

No runtime dependencies, no bundler: see [ADR-002](meta/adr/ADR-002-vanilla-platform-stack.md). How a game fits in a link: [ADR-003](meta/adr/ADR-003-move-index-link-codec.md). Decisions are indexed in [meta/decisions.md](meta/decisions.md), and the work queue is in [issues/](issues/).

## Licence

[MIT](LICENSE).
