const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],lime='#c0ff49';
const en=document.documentElement.lang==='en';
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
$('header').addEventListener('click',e=>{if(e.target.closest('a')){$('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')}})
function active(){let idx=all('section').filter(el=>el.getBoundingClientRect().top<innerHeight*.35).length-1;if(scrollY+innerHeight>=document.body.offsetHeight-2)idx=4;all('nav a').forEach((a,i)=>a.classList.toggle('active',i===idx))}
window.addEventListener('scroll',active);active()
const films=all('video')
const posters=new IntersectionObserver(entries=>entries.forEach(entry=>{
 if(entry.isIntersecting){entry.target.poster=entry.target.dataset.poster;posters.unobserve(entry.target)}
}),{rootMargin:'250px'})
all('video[data-poster]').forEach(video=>posters.observe(video))
films.forEach(v=>v.addEventListener('play',()=>films.forEach(other=>{if(other!==v)other.pause()})))
if(location.hash==='#lab')location.replace('#proyectos')
function showModule(key){
 all('[data-unit]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.unit===key)))
 all('.unit').forEach(u=>u.hidden=u.id!=='unit'+key)
}
all('[data-unit]').forEach(b=>b.onclick=()=>showModule(b.dataset.unit))
