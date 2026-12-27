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
      set = [...b.closest('.game, .smalls').querySelectorAll('.shot img')];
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

/* Mark the game you are looking at in the bar */
{
  const links = [...document.querySelectorAll('.bar div a')];
  const seen = new IntersectionObserver(list => list.forEach(e => {
    const a = links.find(l => l.hash === '#' + e.target.id);
    if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('.game, .small').forEach(s => seen.observe(s));
}
