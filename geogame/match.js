// Turns typed or spoken text into countries and states.
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ')
  .replace(/[^a-z0-9]+/g, ' ').replace(/\bst\b/g, 'saint').trim();

// Names people try that are not on the 195 list. They are recognised so that the game can say why.
const OFF_LIST = ['Kosovo', 'Taiwan', 'Greenland', 'Western Sahara', 'Puerto Rico', 'French Guiana', 'American Samoa', 'England', 'Scotland',
  'Wales', 'Northern Ireland', 'Hong Kong', 'Macau', 'Somaliland', 'Northern Cyprus', 'New Caledonia', 'French Polynesia', 'Faroe Islands',
  'Gibraltar', 'Bermuda', 'Aruba', 'Curaçao', 'Cook Islands', 'Niue', 'Guam', 'South Georgia', 'New Guinea'];

// What speech recognition tends to hear instead of a name. Used for voice only.
const MISHEARD = { chat: 'Chad', molly: 'Mali', marley: 'Mali', 'to go': 'Togo', benign: 'Benin', 'ben in': 'Benin', 'le soto': 'Lesotho', lesoto: 'Lesotho',
  'sea shells': 'Seychelles', 'say shells': 'Seychelles', 'check republic': 'Czechia', chechia: 'Czechia', hungry: 'Hungary', grease: 'Greece',
  'oh man': 'Oman', omen: 'Oman', cutter: 'Qatar', catar: 'Qatar', 'i ran': 'Iran', 'i rack': 'Iraq', louse: 'Laos', 'guy on a': 'Guyana',
  'new roo': 'Nauru', palao: 'Palau', 'kiri bass': 'Kiribati', kiribas: 'Kiribati', jabuti: 'Djibouti', 'ivory coasts': 'Ivory Coast',
  main: 'Maine', 'or a gun': 'Oregon', 'road island': 'Rhode Island', 'new hamster': 'New Hampshire', 'i do ho': 'Idaho' };

function distance(a, b) {
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
    p = c;
  }
  return p[b.length];
}

function Matcher(targets, everything) {
  const keys = new Map(), put = (k, v) => keys.has(k) || keys.set(k, v);
  const load = (x, v) => [x.name, ...(x.a || [])].forEach(n => put(norm(n), v));
  targets.forEach(x => load(x, { id: x.id, name: x.name }));
  const mine = [...keys];
  everything.forEach(x => load(x, { name: x.name, off: 'place' }));
  OFF_LIST.forEach(n => put(norm(n), { name: n, off: 'list' }));
  // true when more letters could still turn this text into another name (Niger, Nigeria)
  const open = t => mine.some(([k]) => k.length > t.length && k.startsWith(t));
  const exact = t => keys.get(norm(t));
  function fuzzy(text) {
    const t = norm(text), max = t.length > 8 ? 2 : t.length > 4 ? 1 : 0;
    if (!max) return;
    let best = max + 1, hit, tie;
    for (const [k, v] of mine) {
      if (Math.abs(k.length - t.length) > max) continue;
      const d = distance(t, k);
      if (d < best) { best = d; hit = v; tie = false } else if (d === best && v.id !== hit?.id) tie = true;
    }
    return tie ? undefined : hit;
  }
  // every name inside a longer text, longest first: "guinea bissau mali" gives Guinea-Bissau, Mali
  function scan(text, { final = true, voice = false } = {}) {
    const w = norm(text).split(' ').filter(Boolean), hits = [];
    let i = 0, rest = 0;
    while (i < w.length) {
      if (!final && i && open(w.slice(i).join(' '))) break;
      if (!final && open(w.join(' ')) && !i) break;
      let n = Math.min(7, w.length - i), v;
      for (; n; n--) {
        const t = w.slice(i, i + n).join(' ');
        v = keys.get(t) || (voice && MISHEARD[t] && keys.get(norm(MISHEARD[t])));
        if (!v && voice && final && n < 4 && t.length > 5) v = fuzzy(t);
        if (v) break;
      }
      if (v) { hits.push(v); i += n; rest = i } else i++;
    }
    return { hits, rest: w.slice(rest).join(' ') };
  }
  return { exact, open, fuzzy, scan };
}
