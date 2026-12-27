/* First screen: pick a game, see it on the big screen */
{
  const screen = document.getElementById('screen'), name = document.getElementById('picked');
  const shots = [...screen.querySelectorAll('img')], picks = [...document.querySelectorAll('#picks button')];
  const show = n => {
    if (shots[n].classList.contains('is-on')) return;
    shots.forEach((img, i) => img.classList.toggle('is-on', i === n));
    picks.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
    screen.href = picks[n].dataset.to;
    screen.setAttribute('aria-label', 'Go to ' + picks[n].dataset.name);
    name.textContent = picks[n].dataset.name;
  };
  picks.forEach((b, i) => {
    b.addEventListener('click', () => show(i));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(i); });
    b.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const n = (i + d + picks.length) % picks.length;
      picks[n].focus(); show(n);
    });
  });
}

/* The large screenshots switch on like an old screen, once */
{
  const io = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { threshold: .2 });
  document.querySelectorAll('[data-power]').forEach(el => io.observe(el));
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
  const links = [...document.querySelectorAll('.bar__links a')];
  const seen = new IntersectionObserver(list => list.forEach(e => {
    const a = links.find(l => l.hash === '#' + e.target.id);
    if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('.game, .small').forEach(s => seen.observe(s));
}
