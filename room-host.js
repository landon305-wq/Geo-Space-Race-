// GEO-SPACERACE: who hosts an online room (Space Race, Clue Duo, Head to Head).
// The host used to be whoever had the earliest join time, but each device stamps that time with its own
// clock, so a guest whose clock ran a little behind "joined first" and took the host away. Now every player
// says in their presence who they think the host is. The person who makes a room hosts it from the start,
// and anyone who joins goes along with the host the room already has. Only when the host leaves (no one
// points at anyone still in the room) is a new host picked, by join time.
// Someone who just joined doesn't vote for themselves for the first few seconds, so they can't grab the
// host before they've heard from the people already in the room.
window.RoomHost = (function () {
    const byJoin = (a, b) => ((a.joinedAt || 0) - (b.joinedAt || 0)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    // list: [{ id, joinedAt, host }] from presence. Returns the host's id (or null for an empty room).
    function pick(list) {
        if (!list.length) return null;
        const here = new Set(list.map(p => p.id)), votes = {};
        list.forEach(p => { if (p.host && here.has(p.host)) votes[p.host] = (votes[p.host] || 0) + 1; });
        const ids = Object.keys(votes);
        if (ids.length) {
            const joinRank = id => list.slice().sort(byJoin).findIndex(p => p.id === id);
            return ids.sort((a, b) => (votes[b] - votes[a]) || (joinRank(a) - joinRank(b)))[0];
        }
        return list.slice().sort(byJoin)[0].id;
    }
    // the same players with the host first, then everyone else in join order
    function arrange(list) {
        const host = pick(list);
        const rest = list.filter(p => p.id !== host).sort(byJoin);
        const h = list.find(p => p.id === host);
        return { hostId: host, list: h ? [h, ...rest] : rest };
    }
    const SETTLE_MS = 3000;
    // what to put in my presence as my vote. room: { hostId, creator, openedAt (performance.now() when I joined) }
    function vote(room, me) {
        if (room.hostId === me && !room.creator && performance.now() - (room.openedAt || 0) < SETTLE_MS) return null;
        return room.hostId || null;
    }
    return { pick, arrange, vote, SETTLE_MS };
})();
