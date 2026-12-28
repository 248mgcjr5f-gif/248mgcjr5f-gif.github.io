// Six arenas, path-traced from the scenes in sculpt/arena.py. Each has a room plate, a layer of props in front of it, and an HDR probe that lights the fighters.
// World is 2000 wide, 720 tall; fighters stand on y = FLOOR.
const STAGE = 2000, FLOOR = 632;
// k = parallax of the back wall, kb = of the props layer, top = ceiling height, light = key, rim and fill lights that match the room
const ARENAS = [
{
  id: 'office', file: 'office', name: 'Open Office', sub: 'Fourth floor, no meeting rooms left', tint: '#ffb27a', fans: ['pm', 'recep', 'dev', 'qa', 'help'], fanAt: [820, 1190], k: .69, kb: .826, top: 590, mirror: .45,
  light: { ei: 1, exp: 1, key: '#ffe2c0', ki: 1.7, dir: [-.45, .95, .6], rim: '#ffb37a', ri: 2.4, rdir: [.5, .45, -.9], fill: '#ffe9d4', fi: .3, shadow: .5 },
  music: { bpm: 126, root: 45, prog: [0, 0, -4, -2], scale: [0, 3, 5, 7, 10], seed: 5 },
},
{
  id: 'dc', file: 'datacenter', name: 'Datacenter', sub: 'Cold aisle, 18 degrees, no food or drinks', tint: '#7fc8ff', fans: ['sys', 'syseng', 'sec', 'dev'], fanAt: [1000], k: .743, kb: .833, top: 640, mirror: .75, leds: 1,
  light: { ei: 1, exp: 1.1, key: '#dcebff', ki: 1.7, dir: [-.35, 1, .6], rim: '#4ab4ff', ri: 3.6, rdir: [-.7, .4, -.8], fill: '#c06bff', fi: .9, shadow: .5 },
  music: { bpm: 138, root: 40, prog: [0, 0, 3, -2], scale: [0, 2, 3, 7, 8], seed: 11 },
},
{
  id: 'park', file: 'parking', name: 'Parking Level -2', sub: 'Badge required, no phone signal', tint: '#ffd9a0', fans: ['ceo', 'hr', 'sys', 'help'], fanAt: [985], k: .69, kb: .82, top: 560, mirror: .65,
  light: { ei: 1.1, exp: 1.15, key: '#eef6ff', ki: 1.8, dir: [-.3, 1, .55], rim: '#ffae5c', ri: 3.2, rdir: [-.75, .4, -.8], fill: '#7fb4ff', fi: .6, shadow: .6 },
  music: { bpm: 112, root: 38, prog: [0, -2, -4, -5], scale: [0, 3, 5, 6, 10], seed: 23 },
},
{
  id: 'lunch', file: 'lunch', name: 'Lunch Room', sub: 'Someone microwaved fish again', tint: '#fff0c8', fans: ['hr', 'qa', 'help', 'pm'], fanAt: [860, 1240], k: .7, kb: .826, top: 590, mirror: .5,
  light: { ei: 1, exp: 1.05, key: '#fff0d8', ki: 1.8, dir: [.35, 1, .6], rim: '#cfe4ff', ri: 2.4, rdir: [.7, .4, -.8], fill: '#ffd9a8', fi: .35, shadow: .5 },
  music: { bpm: 132, root: 43, prog: [0, 5, -3, 2], scale: [0, 2, 4, 7, 9], seed: 31 },
},
{
  id: 'board', file: 'boardroom', name: 'Boardroom', sub: 'Top floor, this could have been an email', tint: '#ffb86a', fans: ['ceo', 'sales', 'arch', 'pm', 'hr'], fanAt: [620, 1400], k: .69, kb: .81, top: 600, mirror: .7,
  light: { ei: 1.15, exp: 1.15, key: '#ffe0b8', ki: 1.8, dir: [-.4, 1, .6], rim: '#8f96ff', ri: 3.4, rdir: [-.7, .45, -.85], fill: '#ff9a5c', fi: .5, shadow: .55 },
  music: { bpm: 104, root: 41, prog: [0, -4, -2, 3], scale: [0, 2, 3, 7, 10], seed: 41 },
},
{
  id: 'toilet', file: 'toilets', name: 'Toilets', sub: 'Someone is in a meeting in there', tint: '#ffc4cc', fans: ['help', 'recep', 'syseng', 'dev', 'sales'], fanAt: [880], k: .69, kb: .812, top: 590, mirror: .7,
  light: { ei: 1, exp: 1, key: '#f4fff8', ki: 1.8, dir: [-.3, 1, .6], rim: '#ff9fb4', ri: 2.6, rdir: [.7, .4, -.85], fill: '#aef0d8', fi: .35, shadow: .5 },
  music: { bpm: 144, root: 47, prog: [0, 0, 5, -2], scale: [0, 2, 4, 7, 9], seed: 57 },
},
];
// daylight studio used by the menus, the versus card and close-ups
const STUDIO = { env: 'studio', ei: .8, exp: 1, key: '#fff1dc', ki: 2.5, dir: [-.5, .85, .8], rim: '#a9ccff', ri: 3, rdir: [.6, .5, -.9], fill: '#ffd9b0', fi: .4, shadow: .5 };
