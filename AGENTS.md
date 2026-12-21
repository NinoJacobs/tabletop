# Tabletop game conventions

For every new or updated online multiplayer game linked from Tabletop:

- Show the other players when a seated player explicitly leaves. If the player just loses their connection or closes the tab, show them as offline after a short grace period, not as if they chose to leave.
- Preserve their seat, game progress and private information so they can rejoin from the same browser using the invite. Do not reveal their hand or let another player take the seat.
- Keep **Leave room** separate from **End game**. Only the host can end a room for everyone, and they must confirm. A host who only leaves can rejoin.
- An ended room tells connected players what happened and rejects further moves and joins. A disconnected guest is never silently promoted to host.
- Before shipping, test explicit leave, reconnect after a disconnect, same-browser rejoin, guest denial of End, and host End using independent browser sessions. Keep local solo and pass-and-play modes unchanged.
