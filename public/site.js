{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const clamp = (v,a=0,b=1) => Math.min(b, Math.max(a, v));
const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); };
const money = n => '$' + (Math.round(n*100)/100).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0});

/* ---------- mobile menu ---------- */
document.querySelectorAll('.menu-btn').forEach(b=>{
  const nav=b.closest('nav');
  const close=()=>{nav.classList.remove('open');b.setAttribute('aria-expanded','false');};
  b.addEventListener('click',e=>{e.stopPropagation();const o=nav.classList.toggle('open');b.setAttribute('aria-expanded',o);});
  document.addEventListener('click',e=>{if(!nav.contains(e.target))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
});
const hasHero=!!$("framesWide");
let render=()=>{}, wrap=null;
if(hasHero){
/* ---------- hero frames ---------- */
const FRAMES = 8;
const ALTS = ['A hand holds a bare cake pop above a bowl of blue marble coating','The cake pop touches the marble surface','The hand twists the cake pop on the surface','The marble swirls up the cake pop','The cake pop is wrapped in blue marble','The cake pop lifts out with a drip','The hand turns the cake pop','The finished blue marble cake pop held up'];
function buildFrames(box, idPrefix){
  const imgs=[];
  for(let i=0;i<FRAMES;i++){
    const im=document.createElement('img');
    im.src=`img/hero-0${i+1}.webp`; im.alt=''; im.decoding='async'; im.width=1920; im.height=1086;
    if(i===0){im.className='f0';im.fetchPriority='high';}
    box.appendChild(im); imgs.push(im);
  }
  return imgs;
}
const wideImgs = buildFrames($('framesWide'));
const narrowImgs = buildFrames($('framesNarrow'));
const stickers=[$('sticker'),document.querySelector('.sticker-n')], sticker=$('sticker'), cue=$('cue');
wrap=document.querySelector('.hero-wrap');

render=function(p){
  const pos = p*(FRAMES-1), i = Math.min(FRAMES-2, Math.floor(pos)), f = pos - i;
  const mix = smooth(.3,.7,f);
  [wideImgs, narrowImgs].forEach(set=>{
    set.forEach((im,k)=>{
      let o = 0;
      if(k===i) o = 1;
      else if(k===i+1) o = mix;
      im.style.opacity = o;
      im.style.zIndex = k===i+1 ? 2 : (k===i ? 1 : 0);
    });
  });
  const z = 1 + .06*p;
  $('framesWide').style.transform = `scale(${z.toFixed(4)})`;
  $('framesNarrow').style.transform = `scale(${z.toFixed(4)})`;
  const s = smooth(.88,.96,p);
  stickers.forEach(st=>{ st.style.opacity = s.toFixed(3); st.style.transform = `rotate(${st===sticker?8:-6}deg) scale(${(0.6+0.4*s + 0.06*Math.sin(s*Math.PI)).toFixed(3)})`; });
  cue.classList.toggle('gone', p>.02);
}


}
const hasSteps=!!$("steps");
let layoutPipe=()=>{}, stepsUpdate=()=>{};
if(hasSteps){
/* ---------- how ordering works ---------- */
const steps=$('steps'), cards=[...steps.querySelectorAll('.card')], pA=$('pipeA'), pB=$('pipeB');
let anchors=[], len=0;
const BURST=[[-46,-40,140,'#6EC8F5'],[-20,-58,-90,'#FFFFFF'],[16,-60,120,'#6EC8F5'],[44,-38,-150,'#FFFFFF'],[56,-6,80,'#6EC8F5'],[-58,-4,-60,'#FFFFFF'],[-32,-70,40,'#B4E5FC'],[34,-72,-30,'#B4E5FC']];
cards.forEach(cd=>{const b=cd.querySelector('.burst');BURST.forEach(([dx,dy,r,c])=>{const i=document.createElement('i');i.style.cssText=`--dx:${dx}px;--dy:${dy}px;--r:${r}deg;background:${c}`;b.appendChild(i);});});
layoutPipe=function(){
  const sr=steps.getBoundingClientRect();
  const boxes=cards.map(c=>{const r=c.getBoundingClientRect();return {l:r.left-sr.left,t:r.top-sr.top,w:r.width,h:r.height};});
  const vertical = boxes.length>1 && Math.abs(boxes[1].l-boxes[0].l)<4 && boxes[1].t>boxes[0].t+boxes[0].h-4;
  let d='';
  if(vertical){
    const x=boxes[0].l-22, pts=boxes.map(b=>b.t+80), y0=pts[0]-60;
    d=`M${x} ${y0}`; let y=y0;
    pts.forEach(py=>{const mid=(y+py)/2; d+=` C${x+16} ${mid} ${x-16} ${mid} ${x} ${py}`; y=py;});
    d+=` C${x+16} ${y+50} ${x-16} ${y+60} ${x} ${y+110}`;
    anchors=pts.map(py=>(py-y0)/((y+110)-y0));
  } else {
    const pts=boxes.map(b=>({x:b.l+b.w/2,y:b.t+b.h/2}));
    const start={x:pts[0].x-boxes[0].w/2-30,y:pts[0].y};
    d=`M${start.x} ${start.y}`; let prev=start;
    pts.forEach(pt=>{const mx=(prev.x+pt.x)/2;d+=` C${mx} ${prev.y-46} ${mx} ${pt.y+46} ${pt.x} ${pt.y}`;prev=pt;});
    const last=pts[pts.length-1], end={x:last.x+boxes[boxes.length-1].w/2+30,y:last.y};
    d+=` C${(last.x+end.x)/2} ${last.y-30} ${(last.x+end.x)/2} ${end.y+30} ${end.x} ${end.y}`;
    const all=[start,...pts,end]; let acc=[0];
    for(let k=1;k<all.length;k++)acc.push(acc[k-1]+Math.hypot(all[k].x-all[k-1].x,all[k].y-all[k-1].y));
    anchors=pts.map((_,k)=>acc[k+1]/acc[acc.length-1]);
  }
  pA.setAttribute('d',d); pB.setAttribute('d',d);
  len=pA.getTotalLength(); [pA,pB].forEach(p=>p.style.strokeDasharray=len);
}
stepsUpdate=function(){
  if(reduce){[pA,pB].forEach(p=>p.style.strokeDashoffset=0);cards.forEach(c=>c.classList.add('on'));return;}
  const r=steps.getBoundingClientRect(), vh=innerHeight;
  const prog=clamp((vh*.88-r.top)/(r.height*.95));
  [pA,pB].forEach(p=>p.style.strokeDashoffset=(len*(1-prog)).toFixed(1));
  cards.forEach((c,k)=>c.classList.toggle('on', prog>=anchors[k]-.02));
}


}
/* ---------- scroll loop ---------- */
let ticking=false;
function update(){
  ticking=false;
  if(hasHero && !reduce){const r=wrap.getBoundingClientRect(), total=wrap.offsetHeight-innerHeight; render(total>0?clamp(-r.top/total):1);}
  if(hasSteps) stepsUpdate();
}
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(update);}},{passive:true});
addEventListener('resize',()=>{if(hasSteps)layoutPipe();update();});
if(hasHero && reduce) render(1);
const relayout=()=>{if(hasSteps)layoutPipe();update();};
relayout();
document.fonts && document.fonts.ready.then(relayout);
addEventListener('load',relayout);
/* ---------- order form ---------- */
const form=$('orderForm');
if(form){
const PKG=[{id:'small',name:'Small package',price:85},{id:'medium',name:'Medium package',price:110},{id:'large',name:'Large package',price:135}];
const ITEMS=[{id:'oreos',name:'Dipped Oreos',price:25},{id:'pretzels',name:'Dipped pretzels',price:25},{id:'cakepops',name:'Cake pops',price:38},{id:'rkt',name:'Rice Krispies treats',price:25}];
const ADD={marble:{name:'Marble',lo:7,hi:7},splatter:{name:'Gold / silver splatter',lo:3,hi:3},sprinkles:{name:'Sprinkles / pearls',lo:3,hi:3},molds:{name:'Molds',lo:5,hi:7},wrapped:{name:'Individually wrapped',lo:10,hi:10}};
const qty={oreos:0,pretzels:0,cakepops:0,rkt:0};
const pq={small:0,medium:0,large:0};

const stepperRow=(store,key,name,sub,unit)=>`<div class="qty"><span class="name">${name}<small>${sub}</small></span><span class="stepper"><button type="button" data-s="${store}" data-q="${key}" data-d="-1" aria-label="One less ${unit} of ${name}">&minus;</button><output id="${store}-${key}" aria-live="polite">0</output><button type="button" data-s="${store}" data-q="${key}" data-d="1" aria-label="One more ${unit} of ${name}">+</button></span></div>`;
$('qtyGrid').innerHTML=ITEMS.map(it=>stepperRow('q',it.id,it.name,`$${it.price} per dozen`,'dozen')).join('');
$('pkgGrid').innerHTML=PKG.map(p=>stepperRow('p',p.id,p.name.replace(' package',''),`$${p.price} each`,'package')).join('');
function setQty(store,k,v){const o=store==='p'?pq:qty;o[k]=Math.max(0,Math.min(20,v));$(store+'-'+k).textContent=o[k];}
form.addEventListener('click',e=>{const b=e.target.closest('button[data-q]');if(!b)return;const o=b.dataset.s==='p'?pq:qty;setQty(b.dataset.s,b.dataset.q,o[b.dataset.q]+Number(b.dataset.d));calc();});

// arriving from a "Book Small/Medium/Large" button on the pricing page
const pre=new URLSearchParams(location.search).get('package');
if(pre && pre in pq) setQty('p',pre,1);

const today=new Date(); today.setHours(0,0,0,0);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
$('evDate').min=iso(today); $('pickDate').min=iso(today);
const fmtDate=d=>d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});

function val(n){const el=form.querySelector(`[name="${n}"]:checked`);return el?el.value:'';}
function vals(n){return [...form.querySelectorAll(`[name="${n}"]:checked`)].map(e=>e.value);}

function state(){
  const mode=val('mode');
  const packages = mode==='package' ? PKG.reduce((s,p)=>s+pq[p.id],0) : 0;
  const dozens = mode==='dozen' ? ITEMS.reduce((s,it)=>s+qty[it.id],0) : 0;
  const hasPretzel = mode==='package' ? packages>0 : qty.pretzels>0;
  const hasPops = mode==='package' ? pq.large>0 : qty.cakepops>0;
  const delivery = val('fulfilment')==='Delivery';
  return {mode,packages,dozens,hasPretzel,hasPops,delivery};
}
function rushInfo(){
  const v=$('evDate').value; if(!v) return null;
  const [y,m,d]=v.split('-').map(Number); const ev=new Date(y,m-1,d);
  const days=Math.round((ev-today)/864e5);
  return {ev,days,rush:days<7};
}
let pickDateTouched=false;
$('pickDate').addEventListener('input',()=>{pickDateTouched=true;});
$('evDate').addEventListener('change',()=>{ if(!pickDateTouched) $('pickDate').value=$('evDate').value; });

function calc(){
  const st=state(), lines=[]; let lo=0, hi=0;
  $('pkgBox').classList.toggle('hidden', st.mode!=='package');
  $('dozBox').classList.toggle('hidden', st.mode!=='dozen');
  $('pretzelBox').classList.toggle('hidden', !st.hasPretzel);
  $('flavourBox').classList.toggle('hidden', !st.hasPops);
  $('perHint').textContent = st.mode==='package' ? '(per package)' : '(per dozen)';
  $('customBox').classList.toggle('hidden', val('custom')!=='yes');
  $('addrBox').classList.toggle('hidden', !st.delivery);
  const word = st.delivery ? 'delivery' : 'pickup';
  $('pickDateLbl').textContent=`Preferred ${word} date`;
  $('pickTimeLbl').textContent=`Preferred ${word} time`;

  let units=0;
  if(st.mode==='package'){ PKG.forEach(p=>{ if(pq[p.id]){ const c=pq[p.id]*p.price; lines.push([pq[p.id]>1?`${p.name} × ${pq[p.id]}`:p.name,money(c)]); lo+=c; hi+=c; } }); units=st.packages; }
  if(st.mode==='dozen'){ ITEMS.forEach(it=>{ if(qty[it.id]){ const c=qty[it.id]*it.price; lines.push([`${it.name} × ${qty[it.id]} doz`,money(c)]); lo+=c; hi+=c; } }); units=st.dozens; }
  if(units>0){
    const per = units>1 ? (st.mode==='dozen' ? ` × ${units} doz` : ` × ${units}`) : '';
    if(val('colour_count')==='3+'){ const c=10*units; lines.push(['3+ colors'+per,money(c)]); lo+=c; hi+=c; }
    vals('addons').forEach(k=>{ const a=ADD[k]; const l=a.lo*units, h=a.hi*units; lines.push([a.name+per, l===h?money(l):`${money(l)}–${money(h)}`]); lo+=l; hi+=h; });
    const r=rushInfo(); if(r&&r.rush&&r.days>=0){ lines.push(['Rush fee','$25']); lo+=25; hi+=25; }
    if(st.delivery) lines.push(['Delivery','By distance']);
    if(val('custom')==='yes') lines.push(['Custom design','Quoted by B']);
  }
  $('sumLines').innerHTML = lines.length ? lines.map(([a,b])=>`<li><span>${a}</span><span>${b}</span></li>`).join('') : '<li class="empty">Choose a package or some treats to see your estimate.</li>';
  $('sumTotal').textContent = lo===hi ? money(lo) : `${money(lo)}–${money(hi)}`;

  const r=rushInfo(), box=$('rushMsg');
  if(!r){box.classList.add('hidden');}
  else{
    box.classList.remove('hidden');
    if(r.days<0){box.className='rush warn';box.textContent='That date has already passed. Please choose your event date.';}
    else if(r.rush){box.className='rush warn';box.textContent=`That's ${r.days===0?'today':r.days===1?'tomorrow':r.days+' days away'}, so a $25 rush fee applies. B will confirm she can fit it in.`;}
    else{box.className='rush ok';box.textContent=`That's ${r.days} days away, so there's no rush fee.`;}
  }
}
form.addEventListener('input',calc); form.addEventListener('change',calc);

// inspiration photos: shrink in the browser so the email stays small
const photos=[];
$('photos').addEventListener('change',async e=>{
  const files=[...e.target.files].slice(0,4-photos.length);
  for(const f of files){
    try{
      const bmp=await createImageBitmap(f); const s=Math.min(1,1280/Math.max(bmp.width,bmp.height));
      const c=document.createElement('canvas'); c.width=Math.round(bmp.width*s); c.height=Math.round(bmp.height*s);
      c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
      const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.8)); photos.push({name:f.name,blob});
    }catch(err){}
  }
  $('thumbs').innerHTML=''; photos.forEach(p=>{const im=document.createElement('img');im.src=URL.createObjectURL(p.blob);im.alt='Inspiration photo '+p.name;$('thumbs').appendChild(im);});
  e.target.value='';
});

form.addEventListener('submit',async e=>{
  e.preventDefault();
  const st=state(), errs=[];
  if(!$('evDate').value) errs.push('your event date');
  if(st.mode==='package'&&st.packages===0) errs.push('at least one package');
  if(st.mode==='dozen'&&st.dozens===0) errs.push('at least one dozen');
  if(st.delivery&&!$('address').value.trim()) errs.push('your delivery address');
  if(!$('name').value.trim()) errs.push('your name');
  if(!$('phone').value.trim()) errs.push('your phone number');
  if(!/^\S+@\S+\.\S+$/.test($('email').value)) errs.push('a valid email');
  const err=$('formErr');
  if(errs.length){err.textContent='Please add '+errs.join(', ')+'.';err.classList.remove('hidden');err.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'});return;}
  err.classList.add('hidden');

  const fd=new FormData(form);
  if(!st.delivery) fd.delete('address');
  PKG.forEach(p=>fd.set('package_'+p.id, st.mode==='package'?pq[p.id]:0));
  ITEMS.forEach(it=>fd.set('dozen_'+it.id, st.mode==='dozen'?qty[it.id]:0));
  fd.set('estimate',$('sumTotal').textContent);
  const r=rushInfo(); fd.set('rush', r&&r.rush?'yes':'no');
  photos.forEach((p,i)=>fd.append('photo_'+(i+1),p.blob,p.name));

  let sent=false, preview=false;
  const btn=$('sendBtn'); btn.disabled=true; btn.textContent='Sending…';
  try{
    const res=await fetch('/api/order',{method:'POST',body:fd});
    if(res.ok) sent=true;
    else if(res.status===404||res.status===405) preview=true;
    else { const j=await res.json().catch(()=>({})); err.textContent=j.error||'Your request didn\'t send. Please try again in a minute.'; err.classList.remove('hidden'); }
  }catch(_){ preview=true; }
  btn.disabled=false; btn.textContent='Send my order request';
  if(!sent&&!preview) return;
  $('bookGrid').classList.add('hidden');
  const done=$('doneBox'); done.classList.remove('hidden');
  done.querySelector('h3').textContent = sent ? 'Request sent' : 'Request ready';
  done.querySelector('.preview').classList.toggle('hidden', sent);
  $('doneText').textContent=`Thanks, ${$('name').value.trim().split(' ')[0]}. B will email a quote to ${$('email').value.trim()} for your ${fmtDate(r.ev)} event. Your starting estimate is ${$('sumTotal').textContent}.`;
  done.focus();
});
$('againBtn').addEventListener('click',()=>{ $('doneBox').classList.add('hidden'); $('bookGrid').classList.remove('hidden'); });
calc();
}

if(document.querySelector(".hero-logo")){
// centre the hero logo over the word "Dipped"
const heroLogo=document.querySelector('.hero-logo'), dippedWord=document.querySelector('.copy h1 span');
function alignLogo(){
  const rg=document.createRange(); rg.selectNodeContents(dippedWord);
  const w=rg.getBoundingClientRect().width, lw=heroLogo.getBoundingClientRect().width / (heroLogo.style.transform ? 1 : 1);
  heroLogo.style.marginLeft=Math.max(0,(w-heroLogo.offsetWidth)/2).toFixed(1)+'px';
}
alignLogo(); addEventListener('resize',alignLogo); document.fonts&&document.fonts.ready.then(alignLogo); heroLogo.addEventListener('load',alignLogo);

}
/* ---------- motion ---------- */
requestAnimationFrame(()=>document.body.classList.add('loaded'));
document.querySelectorAll('.sec-head h2, .sec-head .h2').forEach(h=>{
  h.insertAdjacentHTML('beforeend','<svg class="squiggle" viewBox="0 0 260 18" preserveAspectRatio="none" aria-hidden="true"><path d="M4 10 C24 2 40 2 60 10 S96 18 116 10 S152 2 172 10 S208 18 228 10 S250 4 256 8"/></svg>');
});
const groups=[['.sec-head',false],['.pk',true],['.treat',true],['.price-list li',true],['.addons-grid > img',false],['.menu-note',false],['.faq details',true],['.book fieldset',false],['.summary',false],['.foot > *',true],['.pk-foot',false],['.gal-note',false],['.fee',true],['.book-cta',false],['.make-grid figure',true],['.see-more',false]];
const revealEls=[];
groups.forEach(([sel,stagger])=>{document.querySelectorAll(sel).forEach((el,k)=>{el.setAttribute('data-reveal','');if(stagger)el.style.setProperty('--i',k);revealEls.push(el);});});
const counters=[...document.querySelectorAll('.pk .price')];
function countUp(el){
  const target=Number(el.textContent.replace(/\D/g,'')); if(reduce){return;}
  const t0=performance.now(), dur=900;
  (function tick(t){const k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3); el.textContent='$'+Math.round(target*e); if(k<1) requestAnimationFrame(tick);})(t0);
}
const io=new IntersectionObserver(es=>es.forEach(e=>{
  if(e.isIntersecting){
    e.target.classList.add('in'); io.unobserve(e.target);
    const pr=e.target.querySelector && e.target.querySelector('.pk .price, .price'); if(e.target.classList.contains('pk')&&pr) setTimeout(()=>countUp(pr), (Number(e.target.style.getPropertyValue('--i'))||0)*90+150);
  }
}),{threshold:.18,rootMargin:'0px 0px -6% 0px'});
revealEls.forEach(el=>io.observe(el));
document.querySelectorAll('.gal-grid').forEach(gal=>{
  const figs=[...gal.querySelectorAll('figure')];
  figs.forEach((f,k)=>{f.setAttribute('data-reveal','');f.style.setProperty('--i',k);});
  const gio=new IntersectionObserver(es=>{ if(es[0].isIntersecting){ figs.forEach(f=>f.classList.add('in')); gio.disconnect(); } },{threshold:.12});
  gio.observe(gal);
});

// tilt + shine on package cards
if(!reduce && matchMedia('(hover:hover)').matches){
  document.querySelectorAll('.pk').forEach(card=>{
    card.addEventListener('pointermove',e=>{
      const r=card.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
      card.style.setProperty('--ry',((x-.5)*7).toFixed(2)+'deg');
      card.style.setProperty('--rx',((.5-y)*6).toFixed(2)+'deg');
      card.style.setProperty('--mx',(x*100).toFixed(1)+'%');
      card.style.setProperty('--my',(y*100).toFixed(1)+'%');
    });
    card.addEventListener('pointerleave',()=>{card.style.setProperty('--rx','0deg');card.style.setProperty('--ry','0deg');});
  });
}

// estimate bump
const totalEl=$('sumTotal');
if(totalEl){ let lastTotal=totalEl.textContent;
new MutationObserver(()=>{ if(totalEl.textContent!==lastTotal){ lastTotal=totalEl.textContent; totalEl.classList.remove('bump'); void totalEl.offsetWidth; totalEl.classList.add('bump'); } }).observe(totalEl,{childList:true,characterData:true,subtree:true}); }
}
