/* Coast Racer: one frame, four landscapes. The chosen one opens, the rest fold to slivers. */
{
  const road = document.getElementById('road');
  const shots = [...road.children];
  const stops = [...document.querySelectorAll('.stops button')];
  const FOLD = 4; // width of a folded landscape, in percent
  let held = -1;
  const show = n => {
    let x = 0;
    shots.forEach((img, i) => {
      const w = n < 0 ? 100 / shots.length : i === n ? 100 - FOLD * (shots.length - 1) : FOLD;
      img.style.clipPath = `inset(0 ${100 - x - w}% 0 ${x}%)`;
      x += w;
    });
    stops.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
  };
  const under = e => {
    const r = road.getBoundingClientRect();
    return Math.min(shots.length - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * shots.length)));
  };
  road.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') show(under(e)); });
  road.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') show(held); });
  const hold = n => { held = held === n ? -1 : n; show(held); };
  road.addEventListener('click', e => hold(under(e)));
  stops.forEach((b, i) => b.addEventListener('click', () => hold(i)));
  show(-1);
}

/* Larger screenshots */
{
  const $ = id => document.getElementById(id), box = $('box');
  let set = [], at = 0;
  const show = n => {
    at = (n + set.length) % set.length;
    const img = set[at];
    $('boxImg').src = img.currentSrc || img.src;
    $('boxImg').alt = img.alt;
    $('boxTxt').textContent = img.alt;
    if (!box.open) box.showModal();
  };
  document.querySelectorAll('.shot').forEach(b => {
    const img = b.firstElementChild;
    b.setAttribute('aria-label', 'Enlarge: ' + img.alt);
    b.addEventListener('click', () => {
      set = [...b.closest('section').querySelectorAll('.shot img')];
      show(set.indexOf(img));
    });
  });
  $('prev').onclick = () => show(at - 1);
  $('next').onclick = () => show(at + 1);
  $('shut').onclick = () => box.close();
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(at + 1);
    if (e.key === 'ArrowLeft') show(at - 1);
  });
}
