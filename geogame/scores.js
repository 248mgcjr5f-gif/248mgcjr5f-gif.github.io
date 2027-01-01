// Top lists. This is the only file that knows where scores are stored.
// To move to Firebase later, keep these two async functions and replace their bodies.
const Scores = (() => {
  const KEY = 'geogame.scores.v1', KEEP = 20;
  let memory = {};
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || memory } catch { return memory } };
  // higher score first (only the shape quiz has one), then the fastest time
  const order = (a, b) => (b.score ?? 0) - (a.score ?? 0) || a.ms - b.ms;
  return {
    async list(board) { return (read()[board] || []).slice().sort(order) },
    // entry: {name, ms, score?}. Keeps each player's best. Returns {rank, best, stored}; rank is 0 when off the list.
    async add(board, entry) {
      const all = read(), same = e => e.name.toLowerCase() === entry.name.toLowerCase();
      const rows = all[board] || [], old = rows.find(same), best = !old || order(entry, old) < 0;
      if (best) all[board] = [...rows.filter(e => !same(e)), { ...entry, at: Date.now() }].sort(order).slice(0, KEEP);
      memory = all;
      let stored = true;
      try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { stored = false }
      return { rank: all[board].findIndex(same) + 1, best, stored };
    }
  };
})();
