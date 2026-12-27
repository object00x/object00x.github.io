/* OBJECT.00X / archive interface. All inventory and photographs continue to come
   from the existing Sheet and immutable archive assets; no invented product facts. */
let currentGroup='ALL',selected=null,shot=0,frameList=[],lastCard=null,activeSection='object',accordionOpen=new Set(),returnHash='#catalog',closingByRoute=false,zoomed=false;
const tabs=[['object','ОБЪЕКТ'],['anatomy','АНАТОМИЯ'],['dimensions','РАЗМЕРЫ'],['details','ДЕТАЛИ']];
const navLabel=g=>g==='ALL'?'ALL OBJECTS':g;
const claspAdvance={"-":0.384,".":0.218,"/":0.415,"0":0.628,"1":0.398,"2":0.59,"3":0.578,"4":0.584,"5":0.58,"6":0.59,"7":0.562,"8":0.586,"9":0.59,"A":0.717,"B":0.66,"C":0.717,"D":0.705,"E":0.602,"F":0.577,"G":0.739,"H":0.688,"I":0.233,"J":0.545,"K":0.688,"L":0.561,"M":0.802,"N":0.688,"O":0.754,"P":0.636,"Q":0.754,"R":0.666,"S":0.604,"T":0.628,"U":0.686,"V":0.689,"W":0.995,"X":0.68,"Y":0.651,"Z":0.644,"_":0.575};
const skuWidth=id=>[...id.toUpperCase()].reduce((sum,c)=>sum+(claspAdvance[c]??1),.16);
const stars='<span class="star-decoration" aria-hidden="true">✦✦✦✦</span>';
const category=x=>{
 const g=(x.rawGroup||x.group||'').trim().toUpperCase();
 if(g==='STUDIO EXCLUSIVE'||(x.id.startsWith('SE.')&&g===studioGroup))return 'STUDIO EXCLUSIVE';
 return normalizeGroup(g);
};
const isSold=x=>/^продан/i.test(x.status||'');
const labelMat=x=>x.mat.replace(/\s*Длина\s*:?\s*[\d.,]+\s*(мм|см)\.?/i,'').replace(/\.$/,'').replace(/титановый пирсинг/gi,'Титан пирсинг');
const routeHash=g=>g==='ALL'?'#catalog':'#collection='+encodeURIComponent(g);
const logo=document.querySelector('#site-header .brand img');
$('product-logo').src=logo.src;
// Loop the supplied, silent 1.5-second chrome emblem on the first mobile header view.
const mobileHeaderMedia=matchMedia('(max-width:820px)');
const reduceHeaderMotion=matchMedia('(prefers-reduced-motion: reduce)');
let headerAnimationStarted=false,headerObserver=null;
function playMobileEmblem(){
 if(headerAnimationStarted||!mobileHeaderMedia.matches||detail.open||location.hash.startsWith('#item='))return;
 const holder=document.querySelector('#site-header .mobile-emblem');
 if(!holder)return;
 const bounds=holder.getBoundingClientRect();
 // Safari pauses autoplay when the media is off screen. Start on its first visible header view.
 if(bounds.height<=0||Math.min(innerHeight,bounds.bottom)-Math.max(0,bounds.top)<bounds.height*.5)return;
 headerAnimationStarted=true;headerObserver?.disconnect();
 if(reduceHeaderMotion.matches)return;
 const video=document.createElement('video');video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;video.setAttribute('loop','');
 video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('aria-hidden','true');
 video.disablePictureInPicture=true;video.preload='auto';video.poster='header/clasp-still.png';
 let failSafe;
 const finish=()=>{clearTimeout(failSafe);video.pause();video.remove()};
 video.addEventListener('error',finish,{once:true});
 // Keep a static poster when autoplay is denied or stalls. Regular time updates keep a healthy loop running.
 const watch=()=>{clearTimeout(failSafe);failSafe=setTimeout(()=>{
  const r=holder.getBoundingClientRect();
  if(document.hidden||r.bottom<=0||r.top>=innerHeight){watch();return}
  finish()
 },5000)};
 video.addEventListener('playing',watch);video.addEventListener('timeupdate',watch);
 holder.append(video);video.src='header/clasp-light.mp4';watch();
 video.play().catch(finish);
}
const onMobileHeaderChange=()=>playMobileEmblem();
if(mobileHeaderMedia.addEventListener)mobileHeaderMedia.addEventListener('change',onMobileHeaderChange);
else mobileHeaderMedia.addListener(onMobileHeaderChange);
detail.addEventListener('close',()=>requestAnimationFrame(playMobileEmblem));
if('IntersectionObserver' in window){headerObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.5))playMobileEmblem()},{threshold:.5});headerObserver.observe(document.querySelector('#site-header'))}
requestAnimationFrame(playMobileEmblem);

function toggleMenu(header,open){
 const btn=header.querySelector('.nav-toggle');
 btn.setAttribute('aria-expanded',String(open));header.classList.toggle('menu-open',open);
}
document.querySelectorAll('.nav-toggle').forEach(b=>b.onclick=()=>toggleMenu(b.parentElement,b.getAttribute('aria-expanded')!=='true'));
function renderNav(){
 for(const n of [nav,$('product-nav')]){
  n.replaceChildren();
  for(const g of groups){
   const b=document.createElement('a');b.href=routeHash(g);b.textContent=navLabel(g);b.className='nav-link'+(!aboutOpen&&(n===nav?currentGroup:(selected?category(selected):currentGroup))===g?' active':'');
   if(!aboutOpen&&(n===nav?currentGroup:(selected?category(selected):currentGroup))===g)b.setAttribute('aria-current','page');
   b.onclick=()=>{toggleMenu(n.parentElement,false);if(location.hash===b.hash){closeForNavigation();setAbout(false);show(g);catalogSection.scrollIntoView()}};
   n.append(b);
  }
  const a=document.createElement('a');a.className='nav-link about-tab'+(aboutOpen?' active':'');a.href='#about';a.textContent='ОБ АВТОРЕ';if(aboutOpen)a.setAttribute('aria-current','page');a.onclick=()=>toggleMenu(n.parentElement,false);n.append(a);
 }
}
function cardKey(x){return long(x)?'long/'+x.group:x.id}
function catalogCards(group=currentGroup){
 const list=items.filter(x=>group==='ALL'||category(x)===group);
 const seen=new Set(),shown=[];
 for(const x of list){
  const key=cardKey(x);
  if(seen.has(key))continue;seen.add(key);shown.push(x)
 }
 // Display the three LONG colors together immediately after the original MACE DROP.
 const base=shown.findIndex(x=>x.id==='OBJECT.001'),model=shown.findIndex(long);
 if(base>=0&&model>=0&&model!==base+1){const [entry]=shown.splice(model,1);shown.splice(shown.findIndex(x=>x.id==='OBJECT.001')+1,0,entry)}
 // Keep the native catalog order within each group; never hide a sold listing.
 // A multi-color model is sold only if all of its variants are sold.
 const soldCard=x=>similar(x).every(isSold);
 return [...shown.filter(x=>x.newRelease&&!soldCard(x)),...shown.filter(x=>!x.newRelease&&!soldCard(x)),...shown.filter(soldCard)]
}
function renderGrid(){
 if(aboutOpen)return;
 const shown=catalogCards();
 $('desc').textContent=currentGroup==='ALL'?'Авторские украшения':navLabel(currentGroup);
 $('count').textContent=pad(shown.length)+' / OBJECTS';
 const fragment=document.createDocumentFragment();
 for(const x of shown){
  const vs=similar(x),multi=vs.length>1;
  const card=document.createElement('button');card.className='card'+(x.id.startsWith('SE.')?' se':'');card.dataset.item=x.id;
  const price=Math.min(...vs.map(v=>v.price)),different=vs.some(v=>v.price!==price);
  const state=vs.every(v=>available(v)===available(x))?available(x):'Наличие по цветам';
  const picture=document.createElement('div');picture.className='catalog-image';
  const im=new Image();im.loading='lazy';im.alt=x.name;im.src=frontPhoto(x);picture.append(im);
  if(vs.every(isSold))picture.insertAdjacentHTML('beforeend',soldBadge());
  else if(x.newRelease)picture.insertAdjacentHTML('beforeend','<span class="new-badge">NEW</span>');
  card.append(picture);
  const meta=document.createElement('div');meta.className='meta';
  meta.innerHTML='<small><span class="sku-label" style="--sku-width-em:'+skuWidth(x.id)+'">'+safe(x.id)+'</span>'+(multi?' / '+vs.length+' ЦВЕТА':'')+'</small><strong>'+(multi?'MACE DROP LONG':safe(x.name))+'</strong>'+
   (multi?'<span class="chips">'+vs.map(gem).join('')+'</span>':'')+'<span class="price">'+(different?'от ':'')+money(price)+(pair(x)?' / пара':'')+'</span><small class="stock">'+safe(state)+'</small>';
  card.append(meta);
  card.onclick=()=>{lastCard=card;returnHash=routeHash(currentGroup);if(location.hash==='#item='+encodeURIComponent(x.id))openItem(x);else location.hash='item='+encodeURIComponent(x.id)};
  fragment.append(card)
 }
 if(!shown.length){const empty=document.createElement('p');empty.className='catalog-empty micro';empty.textContent='В этой коллекции пока нет опубликованных объектов.';fragment.append(empty)}
 grid.replaceChildren(fragment);if(detail.open&&selected&&$('item-pagination'))updateProductPagination($('item-pagination'),selected)
}
function show(g){if(aboutOpen)return;currentGroup=g;renderNav();renderGrid();if(location.hash.startsWith('#collection='))requestAnimationFrame(()=>catalogSection.scrollIntoView())}
function soldBadge(){return '<span class="sold-badge" aria-label="Продано"><i></i><i></i><i></i><i></i>SOLD</span>'}
function imgFor(x,source=frontPhoto(x),cls=''){const im=new Image();im.className=cls;im.alt=x.name;im.src=source;return im}
const spineSource=x=>x.id==='OBJECT.013'&&x.img==='https://object00x.github.io/SpineDrop.png';
// Crops will be supplied by the approved original photo, not generated.
const spineDetailFrames=[
 {src:'details/spine/01.png',label:'Конго и крепление',pixels:[440,440]},
 {src:'details/spine/02.png',label:'Переплетение цепей и сферы',pixels:[440,440]},
 {src:'details/spine/03.png',label:'Шипы и пирсинг',pixels:[440,440]},
 {src:'details/spine/04.png',label:'Нижний удлинённый шип',pixels:[440,440]}
];
function macroFrames(x){
 if(spineSource(x))return spineDetailFrames.map(f=>({...f,rect:[0,0,1,1],stageRect:[0,0,1,1],kind:'detail'}));
 const auditedExtra={'OMI.015':'Omi015.PNG','OMI.016':'Omi016.PNG','OMI.017':'Omi017.PNG','OMI.018':'Omi018.PNG'};
 const known=originalItems.find(v=>v.id===x.id)?.img===x.img||(auditedExtra[x.id]&&x.img==='https://object00x.github.io/'+auditedExtra[x.id]);
 const approved=known?realDetails[x.id]:null,entries=known&&typeof macroCropData!=='undefined'?macroCropData[x.id]||[]:[];
 const quality=known&&typeof macroQualityData!=='undefined'?macroQualityData[x.id]||[]:[];
 if(quality.length)return quality.filter(e=>e.source!=='detail'||approved).map((e,i)=>({src:e.source==='detail'?e.path:frontPhoto(x),rect:e.rect,stageRect:e.stageRect,pixels:e.pixels,label:'Деталь '+pad(i+1),kind:e.source}));
 if(entries.length)return entries.filter(e=>e.source!=='detail'||approved).map((e,i)=>({src:e.source==='detail'?approved:frontPhoto(x),rect:e.rect,label:'Деталь '+pad(i+1),kind:e.source}));
 return approved?[{src:approved,rect:[0,0,1,1],kind:'detail',label:'Деталь 01'}]:[]
}
function galleryFrames(x){
 const result=[{src:frontPhoto(x),label:'Объект',kind:'front'}];
 result.push(...macroFrames(x));
 for(const [key,label] of [['side','Сбоку'],['back','Сзади'],['macro','Макро']])if(x[key]&&!result.some(f=>f.src===x[key]))result.push({src:x[key],label,kind:'extra'});
 return result
}
function frameElement(x,f,mode='thumb'){
 const rect=mode==='thumb'?f.rect:f.stageRect||f.rect;
 const host=document.createElement('div');host.className='media-frame '+(rect?'is-crop':'whole-frame');
 const im=imgFor(x,f.src,f.kind==='detail'||f.kind==='extra'?'no-mask':'');
 im.alt=x.name+' / '+f.label;im.draggable=false;
 if(!rect){host.append(im);return host}
 const [cx,cy,w,h]=rect;
 const windowEl=document.createElement('div');windowEl.className='crop-window';
 if(f.pixels&&mode!=='thumb'){const density=Math.min(1.65,Math.max(1.25,devicePixelRatio||1));windowEl.style.setProperty('--native-width',Math.floor(f.pixels[0]/density)+'px')}
 im.style.width=100/w+'%';im.style.height=100/h+'%';im.style.left=-100*cx/w+'%';im.style.top=-100*cy/h+'%';
 const ratio=()=>{if(im.naturalHeight)windowEl.style.setProperty('--ratio',String((im.naturalWidth*w)/(im.naturalHeight*h)))};
 im.addEventListener('load',ratio,{once:true});ratio();windowEl.append(im);host.append(windowEl);return host
}
function setFrame(n){
 if(!frameList.length)return;
 shot=(n+frameList.length)%frameList.length;zoomed=false;
 const stage=$('stage'),f=frameList[shot];
 stage.querySelector('.stage-media').replaceChildren(frameElement(selected,f,'stage'));
 stage.classList.remove('zoomed');
 stage.querySelector('.zoom-control').textContent='⤢';stage.querySelector('.zoom-control').setAttribute('aria-label','Увеличить фотографию');
 updateZoomControl();stage.querySelector('.stage-media img')?.addEventListener('load',updateZoomControl,{once:true});requestAnimationFrame(updateZoomControl);
 stage.querySelectorAll('.dot').forEach((el,i)=>el.setAttribute('aria-current',i===shot?'true':'false'));
 document.querySelectorAll('#thumbs .thumb').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.frame)===shot)));
 $('figure-count').textContent=pad(shot+1)+' / '+pad(frameList.length)
}
function allowableZoom(){
 const f=frameList[shot],stage=$('stage'),crop=stage?.querySelector('.stage-media .crop-window');
 const minDensity=(devicePixelRatio||1)>1.5?1.25:1;
 if(f?.pixels&&crop){
  // Size zoom to the true source crop, including dense iPhone/Android displays.
  return Math.max(1,Math.min(2.35,f.pixels[0]/Math.max(1,crop.offsetWidth)/minDensity,f.pixels[1]/Math.max(1,crop.offsetHeight)/minDensity))
 }
 const im=stage?.querySelector('.stage-media img');
 if(!im?.naturalWidth||!im?.naturalHeight)return 1;
 const fit=Math.min(im.clientWidth/im.naturalWidth,im.clientHeight/im.naturalHeight);
 return Math.max(1,Math.min(2.35,1/Math.max(.0001,fit)/minDensity))
}
function updateZoomControl(){
 const stage=$('stage'),button=stage?.querySelector('.zoom-control');if(!button||zoomed)return;
 const scale=allowableZoom();stage.style.setProperty('--zoom-scale',String(scale));button.disabled=scale<1.10;
 button.title=button.disabled?'Максимальный размер исходного кадра':'Увеличить фотографию';
 button.setAttribute('aria-label',button.title)
}
window.addEventListener('resize',()=>{if(detail.open&&!zoomed)updateZoomControl()});
function toggleZoom(){
 const stage=$('stage'),media=stage.querySelector('.stage-media'),button=stage.querySelector('.zoom-control');
 if(!zoomed){const scale=allowableZoom();if(scale<1.10){updateZoomControl();return}stage.style.setProperty('--zoom-scale',String(scale))}
 zoomed=!zoomed;media.style.transformOrigin='center';
 stage.classList.toggle('zoomed',zoomed);button.textContent=zoomed?'−':'⤢';button.setAttribute('aria-label',zoomed?'Уменьшить фотографию':'Увеличить фотографию');if(!zoomed)updateZoomControl()
}
function createGallery(x){
 frameList=galleryFrames(x);
 const viewer=document.createElement('section');viewer.className='viewer redesign-viewer';viewer.setAttribute('aria-label','Галерея фотографий');
 viewer.innerHTML='<div class="thumbs" id="thumbs"></div><div class="stage redesign-stage" id="stage"><div class="stage-media"></div>'+
 (isSold(x)?soldBadge():'')+
 '<button class="gallery-arrow prev" aria-label="Предыдущая фотография">‹</button><button class="gallery-arrow next" aria-label="Следующая фотография">›</button>'+
 '<div class="gallery-dots" aria-label="Кадры галереи"></div><span class="figure-count" id="figure-count" aria-live="polite"></span><button class="zoom-control" aria-label="Увеличить фотографию">⤢</button></div>';
 const thumbs=viewer.querySelector('#thumbs'),dots=viewer.querySelector('.gallery-dots');
 frameList.forEach((f,i)=>{
  const b=document.createElement('button');b.type='button';b.className='thumb'+(i===0?' whole-thumb':'');b.dataset.frame=i;b.setAttribute('aria-label',f.label);b.append(frameElement(x,f));b.onclick=()=>setFrame(i);thumbs.append(b);
  const d=document.createElement('button');d.className='dot';d.setAttribute('aria-label',f.label);d.onclick=()=>setFrame(i);dots.append(d)
 });
 const stage=viewer.querySelector('#stage'),media=viewer.querySelector('.stage-media');
 stage.querySelector('.prev').onclick=()=>setFrame(shot-1);stage.querySelector('.next').onclick=()=>setFrame(shot+1);
 stage.querySelector('.zoom-control').onclick=()=>toggleZoom();
 // Handle actual touch gestures in Safari, including vertical page scrolling.
 // A tap on the photograph does not zoom; the dedicated zoom button does.
 let touchStart=null,mouseStart=null;
 const finish=(start,end)=>{if(!start||!end)return;const dx=end.clientX-start[0],dy=end.clientY-start[1];if(Math.abs(dx)>=35&&Math.abs(dx)>Math.abs(dy)*1.25)setFrame(shot+(dx<0?1:-1))};
 media.addEventListener('touchstart',e=>{touchStart=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
 media.addEventListener('touchmove',e=>{if(e.touches.length!==1){touchStart=null;return}if(!touchStart)return;const t=e.touches[0],dx=t.clientX-touchStart[0],dy=t.clientY-touchStart[1];
  if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)*1.25){touchStart=null;return}
  if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.25&&e.cancelable)e.preventDefault()
 },{passive:false});
 media.addEventListener('touchend',e=>{const start=touchStart;touchStart=null;if(e.changedTouches.length===1)finish(start,e.changedTouches[0])},{passive:true});
 media.addEventListener('touchcancel',()=>touchStart=null,{passive:true});
 media.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0)return;mouseStart=[e.clientX,e.clientY];media.setPointerCapture?.(e.pointerId)});
 media.addEventListener('pointercancel',()=>mouseStart=null);
 media.addEventListener('pointerup',e=>{if(e.pointerType==='touch')return;const start=mouseStart;mouseStart=null;finish(start,e)});
 return viewer
}
function sectionTitle(label){const h=document.createElement('h3');h.className='panel-kicker';h.textContent=label;return h}
function fallbackNote(txt){const p=document.createElement('p');p.className='missing-note';p.textContent=txt;return p}
// Original photograph coordinates, normalized against its full 1122 × 1402 canvas.
const spineAnatomy=[
 [.46435,.07989,'01 / КОНГО','Основа серьги.'],
 [.55437,.17832,'02 / СОЕДИНИТЕЛЬНОЕ КОЛЬЦО','Крепление подвески.'],
 [.51515,.40656,'03 / ПЛЕТЕНИЕ','Переплетение цепей разного калибра.'],
 [.56417,.67618,'04 / ПИРСИНГ','Металлические сферы и миниатюрные шипы.'],
 [.50089,.87161,'05 / ШИП','Удлинённый подвижный элемент.']
];
function spineAnatomyPanel(x,box){
 box.classList.add('spine-map');
 const photo=document.createElement('div');photo.className='spine-photo-area';photo.append(imgFor(x,frontPhoto(x),'spine-map-photo'));box.append(photo);
 const pins=document.createElement('div');pins.className='spine-pins';box.append(pins);
 const note=document.createElement('div');note.className='spine-caption';note.setAttribute('aria-live','polite');note.textContent=spineAnatomy[0][3];
 spineAnatomy.forEach(([px,py,title,copy],i)=>{
  const b=document.createElement('button');b.type='button';b.className='spine-pin';
  // The mapped image has a height of 82cqh and preserves its full original canvas.
  b.style.setProperty('--pin-x','calc(24.5cqw + '+((px-.5)*82*1122/1402)+'cqh)');
  b.style.setProperty('--pin-y',(py*100)+'%');
  b.innerHTML='<span class="spine-pin-line" aria-hidden="true"></span><span class="spine-pin-label">'+safe(title)+'</span>';
  b.setAttribute('aria-pressed',String(i===0));b.onclick=()=>{pins.querySelectorAll('.spine-pin').forEach(p=>p.setAttribute('aria-pressed',String(p===b)));note.textContent=copy};pins.append(b);
 });
 box.append(note);return box
}
function anatomyPanel(x){
 const box=document.createElement('div');box.className='diagram-box anatomy-box';
 if(spineSource(x))return spineAnatomyPanel(x,box);
 if(long(x)){drawDimensions(box,imgFor(x,x.img),x,'anatomy');return box}
 if(parts(x).length){
  // Keep the approved MACE DROP labels and explanatory copy, in the original order.
  box.classList.add('mace-map');
  const im=imgFor(x,frontPhoto(x));im.className='map-photo';box.append(im);
  const note=document.createElement('div');note.className='map-caption';note.textContent=parts(x)[0][2];
  parts(x).forEach(([y,title,copy],i)=>{
   const b=document.createElement('button');b.className='map-pin';b.style.top=y+'%';b.textContent=title;b.setAttribute('aria-pressed',String(i===0));
   b.onclick=()=>{box.querySelectorAll('.map-pin').forEach(p=>p.setAttribute('aria-pressed',String(p===b)));note.textContent=copy};box.append(b)
  });box.append(note);return box
 }
 box.classList.add('unmapped');
 box.append(imgFor(x,frontPhoto(x),'diagram-photo'));
 const info=document.createElement('div');info.className='unmapped-copy';
 const mat=labelMat(x);
 info.innerHTML='<strong>МАТЕРИАЛЫ</strong><p>'+safe(mat)+'</p>';
 info.append(fallbackNote('Точное расположение материалов на схеме уточняется.'));box.append(info);
 return box
}
function dimensionsPanel(x){
 const box=document.createElement('div');box.className='diagram-box dimensions-box';
 if(long(x)){drawDimensions(box,imgFor(x,x.img),x,'dimensions');return box}
 // Confirmed measurements: OBJECT.001 from the author's published product sheet (9 × 2 cm); OBJECT.003 from the original catalog discussion.
 const length=x.length||x.mat.match(/Длина\s*:?\s*([\d.,]+\s*(?:см|мм))/i)?.[1]||({'OBJECT.001':'90 мм','OBJECT.003':'110 мм'}[x.id]||'');
 const width=x.width||(['OBJECT.001','OBJECT.003'].includes(x.id)?'20 мм':'');
 if(length||width){
  box.classList.add('generic-dimensions');
  const wrap=document.createElement('div');wrap.className='measure-figure';wrap.append(imgFor(x,frontPhoto(x),'diagram-photo'));
  if(length){const line=document.createElement('div');line.className='vertical-dimension';line.innerHTML='<span>'+safe(length)+'</span>';wrap.append(line)}
  if(width){const h=document.createElement('div');h.className='horizontal-dimension';h.innerHTML='<span>'+safe(width)+'</span>';wrap.append(h)}
  box.append(wrap);if(!length)box.append(fallbackNote('Длина уточняется.'));if(!width)box.append(fallbackNote('Ширина уточняется.'));return box
 }
 box.classList.add('unmapped');
 box.append(imgFor(x,frontPhoto(x),'diagram-photo'));box.append(fallbackNote('Фактические размеры уточняются.'));return box
}
function detailsPanel(x){
 const box=document.createElement('div');box.className='macro-grid';
 const frames=macroFrames(x);
 frames.forEach((f,i)=>{const b=document.createElement('button');b.className='macro-tile';b.setAttribute('aria-label',f.label+' — открыть фото');b.append(frameElement(x,f,'tile'));b.onclick=()=>{setFrame(i+1);$('stage').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};box.append(b)});
 if(!frames.length)box.append(fallbackNote('Макрофотографии уточняются.'));
 else if(frames.length<4)box.append(fallbackNote('Дополнительные ракурсы уточняются.'));
 return box
}
function frontPanel(x){const box=document.createElement('div');box.className='front-panel';box.append(imgFor(x,frontPhoto(x),'diagram-photo'));return box}
function panelContent(x,key){
 if(key==='anatomy')return anatomyPanel(x);
 if(key==='dimensions')return dimensionsPanel(x);
 if(key==='details')return detailsPanel(x);
 return frontPanel(x)
}
function objectOverview(x){
 const wrap=document.createElement('div');wrap.className='object-overview';
 for(const key of ['anatomy','dimensions','details']){
  const panel=document.createElement('section');panel.className='overview-panel';
  panel.append(sectionTitle(tabs.find(v=>v[0]===key)[1]),panelContent(x,key));wrap.append(panel)
 }
 return wrap
}
function renderSection(){
 const area=$('desktop-panel');if(!area)return;
 area.replaceChildren(activeSection==='object'?objectOverview(selected):panelContent(selected,activeSection));
 document.querySelectorAll('.section-tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.section===activeSection)));
 area.setAttribute('aria-labelledby','tab-'+activeSection)
}
function buildSections(x){
 const shell=document.createElement('section');shell.className='product-sections';
 shell.innerHTML='<div class="desktop-sections"><div class="section-tabs" role="tablist" aria-label="Информация об изделии"></div><div id="desktop-panel" class="section-panel" role="tabpanel"></div></div><div class="mobile-sections"></div>';
 const tablist=shell.querySelector('.section-tabs'),mob=shell.querySelector('.mobile-sections');
 for(const [key,label] of tabs){
  const b=document.createElement('button');b.id='tab-'+key;b.dataset.section=key;b.setAttribute('role','tab');b.setAttribute('aria-controls','desktop-panel');b.textContent=label;b.onclick=()=>{activeSection=key;if(key==='object')setFrame(0);renderSection()};tablist.append(b);
  const item=document.createElement('section');item.className='accordion-item';
  const header=document.createElement('button');header.className='accordion-trigger';header.setAttribute('aria-controls','accordion-'+key);header.innerHTML='<span>'+label+'</span><span class="accordion-sign" aria-hidden="true">+</span>';
  const content=document.createElement('div');content.className='accordion-panel';content.id='accordion-'+key;
  const toggle=open=>{header.setAttribute('aria-expanded',String(open));header.querySelector('.accordion-sign').textContent=open?'−':'+';content.hidden=!open;if(open){accordionOpen.add(key);if(!content.firstChild)content.append(panelContent(x,key))}else accordionOpen.delete(key)};
  header.onclick=()=>toggle(header.getAttribute('aria-expanded')!=='true');item.append(header,content);mob.append(item);toggle(accordionOpen.has(key))
 }
 const mobileMeta=document.createElement('div');mobileMeta.className='mobile-meta';
 const facts=document.createElement('dl');facts.className='mobile-facts';
 for(const [a,b] of [['Материалы',labelMat(x)],['Коллекция',category(x)],['Артикул',x.id],['Наличие',available(x)]]){const row=document.createElement('div');row.className='spec';row.innerHTML='<dt>'+safe(a)+'</dt><dd'+(a==='Артикул'?' class="sku-label"':'')+'>'+safe(b)+'</dd>';facts.append(row)}
 const share=document.createElement('button');share.className='mobile-share';share.textContent='SHARE / ПОДЕЛИТЬСЯ ↗';share.onclick=()=>shareCatalog(selected);
 mobileMeta.append(facts,share);mob.append(mobileMeta);
 return shell
}
function infoPanel(x){
 const vs=similar(x),multi=vs.length>1,mat=labelMat(x),sold=isSold(x);
 const action=x.status==='В наличии'?'Заказать':x.status==='Под заказ'?'Обсудить заказ':'Уточнить наличие';
 const text='Здравствуйте! Интересует '+x.id+' '+x.name+'.';
 const info=document.createElement('section');info.className='info redesign-info';info.style.setProperty('--sku-width-em',String(skuWidth(x.id)));
 const title=long(x)?'MACE DROP LONG':x.name;
 info.innerHTML='<div class="product-category">'+safe(category(x))+stars+'</div><h1 id="item-name" tabindex="-1">'+safe(x.id)+'</h1><h2 class="model-name">'+safe(title)+'</h2>'+
 '<div class="purchase-price"><span class="amount">'+money(x.price)+'</span> <small>/ '+(pair(x)?'пара':'1 серьга')+'</small></div>'+
 '<div class="product-description">'+safe(x.description||mat)+'</div>'+
 (multi?'<div class="color-block"><div class="color-title">ЦВЕТ / CRYSTAL</div><div class="colors">'+vs.map(v=>'<button class="color" aria-pressed="'+(x.id===v.id)+'" aria-label="'+safe(tone(v)[0])+'">'+gem(v)+'<span>'+safe(tone(v)[0])+'</span></button>').join('')+'</div></div>':'')+
 '<div class="purchase-action">'+(sold?'<span class="sold-action">SOLD / ПРОДАНО</span>':'<a class="order" href="https://t.me/kk_visage?text='+encodeURIComponent(text)+'" target="_blank" rel="noopener">'+action+' <span class="telegram-label">в Telegram →</span></a>')+'</div>'+
 '<dl class="spec-table"><div class="spec"><dt>Материалы</dt><dd>'+safe(mat)+'</dd></div><div class="spec"><dt>Коллекция</dt><dd>'+safe(category(x))+'</dd></div><div class="spec"><dt>Артикул</dt><dd class="sku-label">'+safe(x.id)+'</dd></div><div class="spec"><dt>Наличие</dt><dd>'+safe(available(x))+'</dd></div></dl>'+
 '<button class="shareitem">SHARE / ПОДЕЛИТЬСЯ ↗</button>';
 info.querySelectorAll('.color').forEach((b,i)=>b.onclick=()=>{if(vs[i].id===x.id)return;openItem(vs[i],0,true);history.replaceState(null,'','#item='+encodeURIComponent(vs[i].id));detail.querySelectorAll('.color')[i]?.focus({preventScroll:true})});
 info.querySelector('.shareitem').onclick=()=>shareCatalog(selected);
 return info
}
function updateProductPagination(p,x){
 let list=catalogCards(),i=list.findIndex(v=>cardKey(v)===cardKey(x));
 if(i<0){list=catalogCards('ALL');i=list.findIndex(v=>cardKey(v)===cardKey(x))}
 const jump=(target)=>{
  if(!target)return;
  history.replaceState(null,'','#item='+encodeURIComponent(target.id));openItem(target);
  const card=[...grid.querySelectorAll('.card')].find(el=>el.dataset.item===target.id);if(card)lastCard=card;
  $('item-name').focus({preventScroll:true});
 };
 const prev=p.querySelector('.item-prev'),next=p.querySelector('.item-next');
 for(const [b,target] of [[prev,list[i-1]],[next,list[i+1]]]){
  b.disabled=!target;b.onclick=()=>jump(target);b.title=target?target.name:'';
 }
 p.querySelector('.item-position').textContent=i>=0?pad(i+1)+' / '+pad(list.length):'';
}
function productPagination(x){
 const p=document.createElement('nav');p.className='item-pagination';p.id='item-pagination';p.setAttribute('aria-label','Переключение изделий');
 p.innerHTML='<button class="item-prev" aria-label="Предыдущее изделие"><span aria-hidden="true">←</span> ПРЕДЫДУЩЕЕ</button><span class="item-position" aria-live="polite"></span><button class="item-next" aria-label="Следующее изделие">СЛЕДУЮЩЕЕ <span aria-hidden="true">→</span></button>';
 updateProductPagination(p,x);return p
}
function openItem(x,view=0,refresh=false){
 const newItem=!detail.open||(!refresh&&selected?.id!==x.id);
 if(newItem){activeSection='object';accordionOpen=new Set();if(!lastCard)returnHash=routeHash(currentGroup)}
 const scroll=detail.scrollTop;
 selected=x;detail.dataset.item=x.id;
 renderNav();toggleMenu(detail.querySelector('.product-header'),false);
 const content=$('content');content.replaceChildren();
 const top=document.createElement('div');top.className='product-top';
 top.append(createGallery(x),infoPanel(x));content.append(productPagination(x),top,buildSections(x));
 if(!detail.open){detail.showModal();$('item-name').focus({preventScroll:true})}
 setFrame(typeof view==='number'?view:0);renderSection();
 detail.scrollTop=newItem?0:scroll;
}
function closeForNavigation(){if(detail.open){closingByRoute=true;detail.close()}}
$('close').onclick=()=>detail.close();
detail.onclose=()=>{
 if(detail.open)return;
 $('content').replaceChildren();selected=null;
 if(!closingByRoute&&location.hash.startsWith('#item=')){history.replaceState(null,'',returnHash);route()}
 closingByRoute=false;
 if(lastCard?.isConnected)lastCard.focus({preventScroll:true});lastCard=null
};
detail.onkeydown=e=>{
 if(e.target.closest('.section-tabs,.accordion-trigger,.colors,.item-pagination'))return;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();setFrame(shot+(e.key==='ArrowLeft'?-1:1))}
};
