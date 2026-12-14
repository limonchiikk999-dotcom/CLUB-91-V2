(()=>{'use strict';
if(document.getElementById('c91Transition'))return;
const overlay=document.createElement('div');overlay.id='c91Transition';overlay.innerHTML='<div class="c91-transition-core"><div class="c91-progress"></div><div class="c91-transition-mark">91</div><div class="c91-transition-caption">CLUB 91 · LOADING EXPERIENCE</div></div>';document.body.appendChild(overlay);
const progress=overlay.querySelector('.c91-progress');let timer=0,locked=false;
function run(){if(locked)return;locked=true;clearTimeout(timer);overlay.classList.add('active');progress.style.setProperty('--c91-progress','0%');let start=performance.now();function tick(now){let p=Math.min(100,Math.round((now-start)/620*100));progress.style.setProperty('--c91-progress',p+'%');if(p<100)requestAnimationFrame(tick);else timer=setTimeout(()=>{overlay.classList.remove('active');locked=false},100)}requestAnimationFrame(tick)}
document.addEventListener('click',e=>{const target=e.target.closest('.nav button,[data-go],a[href*="lesson.html"],a[href*="index.html?academy"]');if(!target)return;if(target.matches('a')&&target.href===location.href)return;run()},true);
window.addEventListener('pageshow',()=>{overlay.classList.remove('active');locked=false});
const welcome=document.getElementById('welcomeScreen');if(welcome){const enter=document.getElementById('welcomeEnter');const seen=localStorage.getItem('club91_welcome_seen');if(seen)welcome.classList.add('welcome-hidden');if(enter)enter.addEventListener('click',()=>localStorage.setItem('club91_welcome_seen','1'),{once:true})}
})();