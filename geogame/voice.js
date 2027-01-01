// Voice input. Uses claude.ai's dictation where the page offers it, otherwise the browser's own speech recognition.
// Where neither works (the Claude phone apps, Firefox) start() reports 'none' and the keyboard's own mic key is the way.
const Voice = (() => {
  let dict = null, rec = null, on = false, hear = () => {}, change = () => {}, blocked = false;
  const Rec = self.SpeechRecognition || self.webkitSpeechRecognition;
  const set = (v, why) => { on = v; change(v, why) };
  self.claude?.use?.('dictation').then(d => {
    if (!d) return;
    dict = d;
    d.onPartial(e => e.text && hear(e.text, false));
    d.onFinal(e => hear(e.text, true));
    d.onState(e => set(e.state === 'starting' || e.state === 'listening', e.reason));
  }).catch(() => {});
  function browser() {
    if (!Rec || blocked) return change(false, 'none');
    rec = new Rec(); rec.lang = 'en-US'; rec.continuous = true; rec.interimResults = true;
    const mine = rec;
    let heard = false, tries = 0;  // home screen apps on iPhone have the button but no recognition: give up after two silent failures
    const none = () => { blocked = true; on = false; rec = null; change(false, 'none') };
    rec.onstart = () => { heard = true };
    if (navigator.standalone) setTimeout(() => { if (on && !heard && rec === mine) none() }, 8000);
    rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) hear(e.results[i][0].transcript, e.results[i].isFinal) };
    rec.onerror = e => {
      if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) { blocked = e.error !== 'audio-capture'; on = false; change(false, 'none') }
    };
    // browsers stop after a silence: keep going until the player switches it off
    rec.onend = () => { if (on && rec === mine && !heard && ++tries > 1) return none(); if (on && rec === mine) setTimeout(() => { if (on && rec === mine) try { mine.start() } catch { set(false) } }, 250) };
    set(true);
    try { rec.start() } catch { set(false, 'none') }
  }
  return {
    get on() { return on },
    listen(onText, onChange) { hear = onText; change = onChange },
    start() {  // call straight from a click
      if (dict) dict.start({ language: 'en' }).catch(e => { if (e?.code === 'unavailable') dict = null; change(false, e?.code || 'upstream_error') });
      else browser();
    },
    stop() { if (dict?.active()) dict.stop().catch(() => {}); if (rec) { const r = rec; rec = null; try { r.stop() } catch {} } if (on) set(false, 'stopped') }
  };
})();
