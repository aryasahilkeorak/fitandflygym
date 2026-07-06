document.getElementById('year') && (document.getElementById('year').textContent = new Date().getFullYear());

/* ---------- NAV ---------- */
const header = document.getElementById('siteHeader');
if(header){
  window.addEventListener('scroll', ()=>{ header.classList.toggle('solid', window.scrollY > 40); });
}
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');
if(burger && navLinks){
  burger.addEventListener('click', ()=> navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach(a=>a.addEventListener('click', ()=>navLinks.classList.remove('open')));
}

/* ---------- REVEAL ON SCROLL ---------- */
const revealEls = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
},{threshold:.15});
revealEls.forEach(el=>io.observe(el));
