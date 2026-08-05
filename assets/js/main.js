document.getElementById('year') && (document.getElementById('year').textContent = new Date().getFullYear());

/* ---------- NAV ---------- */
const header = document.getElementById('siteHeader');
if(header){
  window.addEventListener('scroll', ()=>{ header.classList.toggle('solid', window.scrollY > 40); });
}
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');
const navClose = document.getElementById('navClose');
if(burger && navLinks){
  burger.addEventListener('click', ()=> navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach(a=>a.addEventListener('click', ()=>navLinks.classList.remove('open')));
}
if(navClose && navLinks){
  navClose.addEventListener('click', ()=> navLinks.classList.remove('open'));
}
document.addEventListener('keydown', (e)=>{
  if(e.key === 'Escape' && navLinks) navLinks.classList.remove('open');
});

/* ---------- REVEAL ON SCROLL ---------- */
const revealEls = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
},{threshold:.15});
revealEls.forEach(el=>io.observe(el));

/* ---------- CUSTOM DROPDOWNS ---------- */
/* A native <select>'s open list is drawn by the OS, so CSS can't theme it.
   This wraps each select in a themed trigger + option list, keeping the
   original <select> in the DOM (hidden) as the source of truth for .value. */
function buildCustomSelect(select){
  if(select.dataset.customized) return;
  select.dataset.customized = 'true';

  const wrap = document.createElement('div');
  wrap.className = 'csel';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'csel-trigger';
  trigger.innerHTML = '<span class="csel-value"></span><i class="fa-solid fa-chevron-down"></i>';

  const list = document.createElement('ul');
  list.className = 'csel-list';
  list.setAttribute('role', 'listbox');

  function syncFromSelect(){
    const opt = select.options[select.selectedIndex];
    trigger.querySelector('.csel-value').textContent = opt ? opt.textContent : '';
    list.querySelectorAll('.csel-option').forEach(li=>{
      li.classList.toggle('active', li.dataset.value === select.value);
    });
  }

  [...select.options].forEach(opt=>{
    const li = document.createElement('li');
    li.className = 'csel-option';
    li.dataset.value = opt.value;
    li.textContent = opt.textContent;
    li.setAttribute('role', 'option');
    li.addEventListener('click', ()=>{
      select.value = opt.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      syncFromSelect();
      wrap.classList.remove('open');
    });
    list.appendChild(li);
  });

  trigger.addEventListener('click', ()=>{
    document.querySelectorAll('.csel.open').forEach(o=>{ if(o !== wrap) o.classList.remove('open'); });
    wrap.classList.toggle('open');
  });

  document.addEventListener('click', (e)=>{
    if(!wrap.contains(e.target)) wrap.classList.remove('open');
  });

  select.addEventListener('change', syncFromSelect);
  select.classList.add('csel-native');

  select.parentNode.insertBefore(wrap, select);
  wrap.appendChild(select);
  wrap.appendChild(trigger);
  wrap.appendChild(list);

  syncFromSelect();
}
document.querySelectorAll('.calc-form select').forEach(buildCustomSelect);

/* ---------- CARD CAROUSELS ---------- */
/* Turns any card grid (features, trainers, plans, branches, leaders) into an
   auto-sliding, swipeable carousel - but only on phones (<=760px, matching
   the CSS breakpoint that switches the grid to a flex track). On tablet and
   up the cards just sit in a normal static grid, so this stays fully torn
   down there - no dots, no autoplay, no listeners.
   Call again after re-rendering a track's innerHTML (e.g. the plans toggle)
   - it tears down its own previous instance (including the resize watcher)
   first, so it's safe to call repeatedly on the same element. */
function initCardCarousel(track, opts) {
  opts = opts || {};
  if (!track) return;
  if (typeof track._ccDestroyAll === 'function') track._ccDestroyAll();

  const mq = window.matchMedia('(max-width:760px)');
  let active = false;
  let teardown = null;

  function setup() {
    if (active) return;
    active = true;

    const slides = [...track.children];
    if (!slides.length) { active = false; return; }

    // Dots sit either right after the track itself, or after a `.carousel`
    // wrapper around it (the gallery's arrow-button layout) - support both.
    let dotsWrap = null;
    if (track.nextElementSibling && track.nextElementSibling.classList.contains('carousel-dots')) {
      dotsWrap = track.nextElementSibling;
    } else {
      const wrap = track.parentElement;
      if (wrap && wrap.nextElementSibling && wrap.nextElementSibling.classList.contains('carousel-dots')) {
        dotsWrap = wrap.nextElementSibling;
      }
    }
    const wrap = track.parentElement;
    const prevBtn = wrap ? wrap.querySelector('.car-prev') : null;
    const nextBtn = wrap ? wrap.querySelector('.car-next') : null;

    if (dotsWrap) {
      dotsWrap.innerHTML = slides.map((_, i) =>
        `<button class="car-dot ${i === 0 ? 'active' : ''}" data-i="${i}" aria-label="Go to slide ${i + 1}"></button>`
      ).join('');
    }
    const dots = dotsWrap ? [...dotsWrap.querySelectorAll('.car-dot')] : [];

    let current = 0;
    function setActive(i) {
      current = i;
      dots.forEach(d => d.classList.remove('active'));
      if (dots[i]) dots[i].classList.add('active');
    }
    function scrollToSlide(i) {
      i = (i + slides.length) % slides.length;
      const slide = slides[i];
      // Scroll the track's own horizontal axis only - scrollIntoView() can also
      // drag the whole page's vertical scroll to "reveal" the slide, which turns
      // into a visible up/down jump once autoplay is firing this every few seconds.
      const targetLeft = slide.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
      track.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }

    const onPrev = () => { pauseAutoplay(); scrollToSlide(current - 1); };
    const onNext = () => { pauseAutoplay(); scrollToSlide(current + 1); };
    if (prevBtn) prevBtn.addEventListener('click', onPrev);
    if (nextBtn) nextBtn.addEventListener('click', onNext);
    dots.forEach(d => d.addEventListener('click', () => { pauseAutoplay(); scrollToSlide(parseInt(d.dataset.i, 10)); }));

    const ccIo = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const i = slides.indexOf(e.target);
          if (i !== -1) setActive(i);
        }
      });
    }, { root: track, threshold: .6 });
    slides.forEach(s => ccIo.observe(s));

    const interval = opts.interval || 4200;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timer = null, resumeTimeout = null;
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function play() {
      if (reduceMotion || slides.length < 2) return;
      stop();
      timer = setInterval(() => scrollToSlide(current + 1), interval);
    }
    function pauseAutoplay() {
      stop();
      clearTimeout(resumeTimeout);
      resumeTimeout = setTimeout(play, interval * 1.6);
    }

    function onVisibility() { if (document.hidden) stop(); else play(); }

    track.addEventListener('pointerdown', pauseAutoplay, { passive: true });
    track.addEventListener('mouseenter', stop);
    track.addEventListener('mouseleave', play);
    document.addEventListener('visibilitychange', onVisibility);

    teardown = function () {
      stop();
      clearTimeout(resumeTimeout);
      ccIo.disconnect();
      if (prevBtn) prevBtn.removeEventListener('click', onPrev);
      if (nextBtn) nextBtn.removeEventListener('click', onNext);
      track.removeEventListener('pointerdown', pauseAutoplay);
      track.removeEventListener('mouseenter', stop);
      track.removeEventListener('mouseleave', play);
      document.removeEventListener('visibilitychange', onVisibility);
      if (dotsWrap) dotsWrap.innerHTML = '';
      teardown = null;
      active = false;
    };

    play();
  }

  function tearDown() {
    if (!active) return;
    if (typeof teardown === 'function') teardown();
    active = false;
  }

  function sync() { if (mq.matches) setup(); else tearDown(); }

  mq.addEventListener('change', sync);
  sync();

  track._ccDestroyAll = function () {
    tearDown();
    mq.removeEventListener('change', sync);
  };
}

// Static card grids (no JS rendering involved) can init immediately.
document.querySelectorAll('.feat-grid').forEach(t => initCardCarousel(t));
