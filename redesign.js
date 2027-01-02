/* OBJECT.00X / archive interface. All inventory and photographs continue to come
   from the existing Sheet and immutable archive assets; no invented product facts. */
let currentGroup='ALL',selected=null,shot=0,frameList=[],lastCard=null,activeSection='object',returnHash='#catalog',closingByRoute=false;
const tabs=[['object','ОБЗОР'],['anatomy','АНАТОМИЯ'],['dimensions','РАЗМЕРЫ'],['details','ДЕТАЛИ']];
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
 const tail=x=>x.id==='OBJECT.016';
 return [...shown.filter(x=>x.newRelease&&!soldCard(x)&&!tail(x)),...shown.filter(x=>!x.newRelease&&!soldCard(x)&&!tail(x)),...shown.filter(x=>tail(x)&&!soldCard(x)),...shown.filter(soldCard)]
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
// First five approved product cards: exact full-frame PNGs received from the author.
const approvedFiveDetails={
 'OBJECT.001':['001',['Конго и крепление','Прозрачный кристалл','Плетение и шипы','Нижний шип']],
 'OBJECT.016':['002',['Конго и цепи','Переплетение цепей','Крепление кристалла','Огранка кристалла']],
 'OBJECT.003':['003',['Конго и кольца','Кольца и металлические сферы','Жемчуг в обрамлении','Нижний шип']],
 'OBJECT.010':['010-Cobalt',['Верхний кристалл COBALT','Плетение и жемчуг','Нижний кристалл COBALT','Удлинённый шип']],
 'OBJECT.013':['013',['Конго и крепление','Переплетение цепей и сферы','Миниатюрные шипы и пирсинг','Нижний удлинённый шип']]
};
function approvedFiveFrames(x){
 const entry=approvedFiveDetails[x.id];
 if(!entry)return null;
 // Only use the matching actual product image; never apply Cobalt frames to Ruby or Graphite.
 const known=x.id==='OBJECT.013'?spineSource(x):x.id==='OBJECT.010'?x.img==='https://object00x.github.io/MaceLongCobalt.png':originalItems.find(v=>v.id===x.id)?.img===x.img;
 if(!known)return null;
 const enhanced=['OBJECT.001','OBJECT.013'].includes(x.id);
 return entry[1].map((label,i)=>({src:enhanced?'details/hires/'+entry[0]+'-'+pad(i+1)+'.webp':'details/five/'+entry[0]+'-'+pad(i+1)+'.png',kind:'detail',label,pixels:enhanced?[1200,1200]:[600,600],displayMax:600,approvedFull:true}));
}
const rubyApprovedFrames=[
 {src:'details/hires/011-Ruby-01.webp',label:'Огранка рубинового кристалла',pixels:[1200,1200],displayMax:600},
 {src:'details/hires/011-Ruby-02.webp',label:'Жемчуг и плетение',pixels:[1200,1200],displayMax:600},
 {src:'details/hires/011-Ruby-03.webp',label:'Боковые шипы и нижний кристалл',pixels:[1200,1200],displayMax:600},
 {src:'details/hires/011-Ruby-04.webp',label:'Удлинённый стальной шип',pixels:[1200,1200],displayMax:600}
];
const graphiteApprovedFrames=[
 {src:'details/graphite/OBJECT.012-Graphite-01.webp',label:'Оба кристалла GRAPHITE'},
 {src:'details/graphite/OBJECT.012-Graphite-02.webp',label:'Верхний кристалл и соединительное кольцо'},
 {src:'details/graphite/OBJECT.012-Graphite-03.webp',label:'Жемчужина, плетение и шипы'},
 {src:'details/graphite/OBJECT.012-Graphite-04.webp',label:'Нижний кристалл и крепление подвески'}
];
const finalDetailArchives={
 'OBJECT.010':{source:'https://object00x.github.io/MaceLongCobalt.png',dir:'cobalt-1254',prefix:'OBJECT.010-Cobalt',labels:['Оба кристалла COBALT','Верхний кристалл и крепление','Жемчужина, плетение и шипы','Нижний кристалл и крепление подвески']},
 'OBJECT.013':{source:'https://object00x.github.io/SpineDrop.png',dir:'spine-1254',prefix:'OBJECT.013-Spine-Drop',labels:['Сферы и изгиб пирсинга','Изгиб пирсинга и плетение','Миниатюрные шипы и цепи','Удлинённый подвижный шип']}
};
const mercurySource=x=>x.id==='OBJECT.014'&&x.img==='https://object00x.github.io/details/mercury/00-Mercury.webp';
const mercuryLabels=['Конго и крепление','Гранёное стекло','Стальные бусины','Каскад цепей'];
const vesperSource=x=>x.id==='OBJECT.015'&&x.img==='https://object00x.github.io/details/vesper/00-Vesper.webp';
const vesperFrames=[['01-congo','Конго'],['02-star','Звезда с кристаллом'],['03-link','Крепление капли'],['04-drop','Огранка капли']];
const veilV2=x=>x.id==='OBJECT.002'&&x.img==='https://object00x.github.io/details/veil-v2/00-VEIL.webp';
const veilSource=x=>veilV2(x)||(x.id==='OBJECT.002'&&x.img==='https://object00x.github.io/details/veil/00-VEIL-real.webp');
const veilFrames=[['01','Огранка кристалла и цепи',360],['02','Крепление подвески',320],['03','Кристалл в каскаде цепей',340],['04','Фактура и концы цепей',348]];
function macroFrames(x){
 // Author explicitly approved these enhanced visualizations; retain original crops in the archive.
 if(x.id==='OBJECT.001'&&x.img===originalItems.find(v=>v.id===x.id)?.img)return [['01-crystal','Конго и прозрачный кристалл'],['02-weave','Центральная сфера и плетение'],['03-spikes','Боковые шипы и кольца'],['04-point','Удлинённый нижний шип']].map(([n,label])=>({src:'details/mace-1254/'+n+'.jpg',label,kind:'detail',pixels:[1254,1254],displayMax:627,approvedFull:true}));
 if(veilSource(x))return veilFrames.map(([n,label])=>({src:'details/veil-v2/VEIL-DROP-'+n+'.webp',label,kind:'detail',pixels:[1254,1254],displayMax:627,approvedFull:true}));
 // CRYSTAL CASCADE: author-provided replacement, scoped to this exact main image.
 if(x.id==='OBJECT.009'&&x.img==='https://object00x.github.io/details/crystal-cascade-v2/00-Crystal-Cascade.webp')return [['01-hoop','Конго и крепления'],['02-upper','Верхние кристаллы'],['03-center','Кристаллы и цепи'],['04-drops','Нижние гранёные капли']].map(([file,label])=>({src:'details/crystal-cascade-v2/'+file+'.webp',label,kind:'detail',pixels:[1254,1254],displayMax:627,approvedFull:true}));

 if(vesperSource(x))return vesperFrames.map(([file,label])=>({src:'details/vesper/'+file+'.webp',label,kind:'detail',pixels:[1254,1254],displayMax:627,approvedFull:true}));
 // ECLIPSE DROP: four author-supplied macro views, exact catalogue source only.
 if(x.id==='SE.005'&&x.img===originalItems.find(v=>v.id===x.id)?.img)return ['Конго и крепления','Гранёное стекло и жемчуг','Цепи и шипы','Нижние подвески'].map((label,i)=>({src:'details/eclipse-1254/SE.005-Eclipse-'+pad(i+1)+'.webp',label,kind:'detail',pixels:[1254,1254],displayMax:627,approvedFull:true}));

 // VIOLET DROP: the author's four full-resolution views of this exact listing.
 if(x.id==='SE.002'&&x.img===originalItems.find(v=>v.id===x.id)?.img)return ['Конго и крепления','Барочный жемчуг и плетение','Стекло и шипы','Каскад цепей'].map((label,i)=>({src:'details/violet-1254/Details-'+pad(i+1)+'.webp',label,kind:'detail',pixels:[1254,1254],displayMax:627,approvedFull:true}));

 if(mercurySource(x))return mercuryLabels.map((label,i)=>({src:'details/mercury/'+pad(i+1)+'-Mercury.webp',label,kind:'detail',pixels:[1254,1254],displayMax:627,approvedFull:true}));

 // User-supplied full-resolution macro references, scoped to their exact catalogue source.
 const archive=finalDetailArchives[x.id];
 if(archive&&x.img===archive.source)return archive.labels.map((label,i)=>({src:'details/'+archive.dir+'/'+archive.prefix+'-'+pad(i+1)+'.webp',label,kind:'detail',pixels:[1254,1254],displayMax:627,approvedFull:true}));

 // Author-supplied GRAPHITE detail archive, losslessly encoded at full original resolution.
 if(x.id==='OBJECT.012'&&x.img==='https://object00x.github.io/MaceLongGraphite.png')return graphiteApprovedFrames.map(f=>({...f,kind:'detail',pixels:[1254,1254],displayMax:627,approvedFull:true}));
 // Native-resolution, rotated crops of this exact approved Ruby photograph.
 if(x.id==='OBJECT.011'&&x.img==='https://object00x.github.io/MaceLongRuby.png')return rubyApprovedFrames.map(f=>({...f,kind:'detail',approvedFull:true}));
 const supplied=approvedFiveFrames(x);if(supplied)return supplied;
 if(spineSource(x))return spineDetailFrames.map(f=>({...f,rect:[0,0,1,1],stageRect:[0,0,1,1],kind:'detail'}));
 const auditedExtra={'OMI.015':'Omi015.PNG','OMI.016':'Omi016.PNG','OMI.017':'Omi017.PNG','OMI.018':'Omi018.PNG'};
 const known=originalItems.find(v=>v.id===x.id)?.img===x.img||(auditedExtra[x.id]&&x.img==='https://object00x.github.io/'+auditedExtra[x.id]);
 const approved=known?realDetails[x.id]:null,entries=known&&typeof macroCropData!=='undefined'?macroCropData[x.id]||[]:[];
 const quality=known&&typeof macroQualityData!=='undefined'?macroQualityData[x.id]||[]:[];
 if(quality.length)return quality.filter(e=>e.source!=='detail'||approved).map((e,i)=>({src:e.source==='detail'?e.path:frontPhoto(x),rect:e.rect,stageRect:e.stageRect,pixels:e.pixels,label:'Деталь '+pad(i+1),kind:e.source}));
 if(entries.length)return entries.filter(e=>e.source!=='detail'||approved).map((e,i)=>({src:e.source==='detail'?approved:frontPhoto(x),rect:e.rect,label:'Деталь '+pad(i+1),kind:e.source}));
 return approved?[{src:approved,rect:[0,0,1,1],kind:'detail',label:'Деталь 01'}]:[]
}
function detailFrames(x){
 const result=macroFrames(x);
 // Preserve any additional genuine photographs supplied through the Sheet.
 for(const [key,label] of [['side','Сбоку'],['back','Сзади'],['macro','Макро']])if(x[key]&&!result.some(f=>f.src===x[key]))result.push({src:x[key],label,kind:'extra'});
 return result
}
function overviewFrame(x){return {src:frontPhoto(x),label:'Обзор',kind:'front'}}
function frameElement(x,f,mode='thumb'){
 const rect=mode==='thumb'?f.rect:f.stageRect||f.rect;
 const host=document.createElement('div');host.className='media-frame '+(rect?'is-crop':'whole-frame');
 const im=imgFor(x,f.src,f.kind==='detail'||f.kind==='extra'?'no-mask':'');
 im.alt=x.name+' / '+f.label;im.draggable=false;
 if(!rect){
  if(f.approvedFull){host.classList.add('approved-macro');im.style.padding='0';im.style.maxWidth=(f.displayMax||f.pixels[0])+'px';im.style.maxHeight=(f.displayMax||f.pixels[1])+'px';im.style.margin='auto'}
  host.append(im);return host
 }
 const [cx,cy,w,h]=rect;
 const windowEl=document.createElement('div');windowEl.className='crop-window';
 if(f.pixels&&mode!=='thumb'){const density=Math.min(1.65,Math.max(1.25,devicePixelRatio||1));windowEl.style.setProperty('--native-width',Math.floor(f.pixels[0]/density)+'px')}
 im.style.width=100/w+'%';im.style.height=100/h+'%';im.style.left=-100*cx/w+'%';im.style.top=-100*cy/h+'%';
 const ratio=()=>{if(im.naturalHeight)windowEl.style.setProperty('--ratio',String((im.naturalWidth*w)/(im.naturalHeight*h)))};
 im.addEventListener('load',ratio,{once:true});ratio();windowEl.append(im);host.append(windowEl);return host
}
// A separate full-screen viewer, never an enlarged low-resolution carousel crop.
function hidePhotoZoom(){const z=$('photo-zoom');if(z){if(z.open)z.close();z.remove()}}
function showPhotoZoom(x,f,trigger){
 hidePhotoZoom();
 const z=document.createElement('dialog');z.id='photo-zoom';z.dataset.item=x.id;z.setAttribute('aria-label',x.name+' — фотография');
 const body=document.createElement('div');body.className='photo-zoom-body';
 const frame=frameElement(x,f,'stage');body.append(frame);
 const close=document.createElement('button');close.type='button';close.className='photo-zoom-close';close.textContent='×';close.setAttribute('aria-label','Закрыть фотографию');
 close.onclick=()=>z.close();body.onclick=()=>z.close();
 z.addEventListener('close',()=>{z.remove();if(trigger?.isConnected)trigger.focus({preventScroll:true})},{once:true});
 z.append(body,close);detail.append(z);z.showModal();close.focus({preventScroll:true});
 // Whole photographs may expand to their true available resolution, but not beyond it.
 if(!f.rect){const im=frame.querySelector('img');const limit=()=>{if(im.naturalWidth&&im.naturalHeight){
  const density=(devicePixelRatio||1)>1.5?1.25:1;
  im.style.maxWidth=Math.floor(im.naturalWidth/density)+'px';im.style.maxHeight=Math.floor(im.naturalHeight/density)+'px'
 }};im.addEventListener('load',limit,{once:true});limit()}
}
function setFrame(n,animate=true){
 if(!frameList.length||activeSection!=='details')return;
 const media=$('stage')?.querySelector('.details-media');if(!media)return;
 const next=(n+frameList.length)%frameList.length;
 if(next===shot&&media.firstElementChild&&animate)return;
 shot=next;
 const f=frameList[shot],incoming=frameElement(selected,f,'stage'),previous=media.firstElementChild;
 media.replaceChildren(incoming);
 if(animate&&previous&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  // FOCUS: outgoing image gently defocuses; the new frame resolves in 400ms.
  // Never apply blur to the stable final frame or the original image itself.
  previous.getAnimations().forEach(a=>a.cancel());
  previous.style.position='absolute';previous.style.inset='0';media.append(previous);
  const out=previous.animate([{filter:'blur(0px)',opacity:1},{filter:'blur(3px)',opacity:0}],{duration:180,easing:'ease-in',fill:'forwards'});
  incoming.animate([{filter:'blur(3px)',opacity:0},{filter:'blur(3px)',opacity:.15,offset:.32},{filter:'blur(0px)',opacity:1}],{duration:400,easing:'ease-out'});
  out.finished.then(()=>previous.remove()).catch(()=>previous.remove());
 }
 media.setAttribute('aria-label',f.label+' — открыть фотографию');
 const count=$('detail-frame-label');if(count)count.textContent=f.label+' · '+pad(shot+1)+' / '+pad(frameList.length)
}
function attachDetailSwipe(media){
 let start=null,mouse=null,suppressUntil=0;
 const finish=(p,end)=>{if(!p||!end)return;const dx=end.clientX-p[0],dy=end.clientY-p[1];
  if(Math.abs(dx)>=35&&Math.abs(dx)>Math.abs(dy)*1.25){suppressUntil=Date.now()+450;setFrame(shot+(dx<0?1:-1))}
 };
 media.addEventListener('touchstart',e=>{start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
 media.addEventListener('touchmove',e=>{if(e.touches.length!==1){start=null;return}if(!start)return;const t=e.touches[0],dx=t.clientX-start[0],dy=t.clientY-start[1];
  if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)*1.25){start=null;return}
  if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.25&&e.cancelable)e.preventDefault()
 },{passive:false});
 media.addEventListener('touchend',e=>{const p=start;start=null;if(e.changedTouches.length===1)finish(p,e.changedTouches[0])},{passive:true});
 media.addEventListener('touchcancel',()=>start=null,{passive:true});
 media.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0)return;mouse=[e.clientX,e.clientY]});
 media.addEventListener('pointercancel',()=>mouse=null);
 media.addEventListener('pointerup',e=>{if(e.pointerType==='touch')return;const p=mouse;mouse=null;finish(p,e)});
 media.onclick=()=>{if(Date.now()>=suppressUntil&&frameList[shot])showPhotoZoom(selected,frameList[shot],media)};
}
function createGallery(x){
 frameList=detailFrames(x);
 shot=Math.min(shot,Math.max(0,frameList.length-1));
 const viewer=document.createElement('section');viewer.className='viewer redesign-viewer tab-viewer';viewer.setAttribute('aria-label','Информация об изделии');
 viewer.innerHTML='<div class="stage redesign-stage tab-stage" id="stage"><div class="stage-media tab-panel" id="image-panel" role="tabpanel"></div>'+
 (isSold(x)?soldBadge():'')+'</div><div class="section-tabs image-tabs" role="tablist" aria-label="Информация об изделии"></div>';
 const tablist=viewer.querySelector('.image-tabs');
 for(const [key,label] of tabs){
  const b=document.createElement('button');b.type='button';b.id='tab-'+key;b.dataset.section=key;b.setAttribute('role','tab');b.setAttribute('aria-controls','image-panel');b.textContent=label;
  b.onclick=()=>{if(activeSection!==key){activeSection=key;renderSection()}};
  b.onkeydown=e=>{
   let i=tabs.findIndex(v=>v[0]===key);
   if(e.key==='ArrowRight')i=(i+1)%tabs.length;else if(e.key==='ArrowLeft')i=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')i=0;else if(e.key==='End')i=tabs.length-1;else return;
   e.preventDefault();e.stopPropagation();activeSection=tabs[i][0];renderSection();$('tab-'+activeSection).focus({preventScroll:true})
  };
  tablist.append(b)
 }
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
// MERCURY: the exact normalized anchor coordinates from the supplied image.
const mercuryAnatomy=[
 [58,14,12,'01 / КОНГО','Кольцо из нержавеющей стали'],
 [50,25,26,'02 / КРЕПЛЕНИЕ','Соединительные кольца'],
 [48.3,34.3,42,'03 / СТЕКЛО','Гранёные бусины графитового оттенка'],
 [56.5,35.5,56,'04 / СТАЛЬ','Гладкие бусины из нержавеющей стали'],
 [47,57,72,'05 / ПЛЕТЕНИЕ','Тонкие цепочки разной длины']
];
function mercurySvg(){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');return svg}
function mercuryAnatomyPanel(x,box){
 box.classList.add('mercury-map');
 const field=document.createElement('div');field.className='plate mercury-plate';box.append(field);
 field.append(imgFor(x,frontPhoto(x),'mercury-map-img'));
 const svg=mercurySvg();svg.classList.add('mercury-lines');field.append(svg);
 const note=document.createElement('div');note.className='mercury-caption';note.setAttribute('aria-live','polite');note.textContent=mercuryAnatomy[0][4];field.append(note);
 mercuryAnatomy.forEach(([px,py,ly,title,copy],i)=>{
  const ax=27.5+(px-50)*.8,ay=3+py*.8;
  const g=document.createElementNS(svg.namespaceURI,'g');
  const line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d','M'+ax+' '+ay+' H48 L54 '+ly+' H57');g.append(line);
  const dot=document.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('cx',ax);dot.setAttribute('cy',ay);dot.setAttribute('r','.55');g.append(dot);svg.append(g);
  const b=document.createElement('button');b.type='button';b.className='mercury-pin';b.style.top=ly+'%';b.textContent=title;b.setAttribute('aria-pressed',String(i===0));
  g.classList.toggle('active',i===0);b.onclick=()=>{field.querySelectorAll('.mercury-pin').forEach(p=>p.setAttribute('aria-pressed',String(p===b)));svg.querySelectorAll('g').forEach(p=>p.classList.toggle('active',p===g));note.textContent=copy};field.append(b)
 });return box
}
function vesperAnatomyPanel(x,box){
 box.classList.add('mercury-map','vesper-map');
 const field=document.createElement('div');field.className='plate mercury-plate';box.append(field);
 field.append(imgFor(x,frontPhoto(x),'mercury-map-img'));
 const svg=mercurySvg();svg.classList.add('mercury-lines');field.append(svg);
 const points=[[49.6,16,16,'01 / КОНГО','Застёжка конго'],[55,27.2,32,'02 / КРЕПЛЕНИЕ','Соединительное кольцо'],[50,46,49,'03 / ЗВЕЗДА','Четырёхлучевая звезда с прозрачным кристаллом'],[50,75,72,'04 / КАПЛЯ','Подвижная гранёная капля сливового оттенка']];
 const note=document.createElement('div');note.className='mercury-caption';note.setAttribute('aria-live','polite');note.textContent=points[0][4];field.append(note);
 points.forEach(([px,py,ly,title,copy],i)=>{
  const ax=27.5+(px-50)*.8*1122/1402,ay=3+py*.8;
  const g=document.createElementNS(svg.namespaceURI,'g'),line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d','M'+ax+' '+ay+' H48 L54 '+ly+' H57');g.append(line);
  const dot=document.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('cx',ax);dot.setAttribute('cy',ay);dot.setAttribute('r','.55');g.append(dot);svg.append(g);
  const b=document.createElement('button');b.type='button';b.className='mercury-pin';b.style.top=ly+'%';b.textContent=title;b.setAttribute('aria-pressed',String(i===0));
  g.classList.toggle('active',i===0);b.onclick=()=>{field.querySelectorAll('.mercury-pin').forEach(p=>p.setAttribute('aria-pressed',String(p===b)));svg.querySelectorAll('g').forEach(p=>p.classList.toggle('active',p===g));note.textContent=copy};field.append(b)
 });return box
}
function vesperDimensionsPanel(x,box){
 box.classList.add('dimensions','mercury-dimensions');
 const field=document.createElement('div');field.className='plate mercury-plate';field.append(imgFor(x,frontPhoto(x),'mercury-dim-img'));box.append(field);
 const svg=mercurySvg();svg.classList.add('mercury-lines');
 const px=u=>50+(u-561)*86/1402,py=v=>4+v*86/1402;
 const left=px(433),right=px(689),top=py(109),bottom=py(1209),mid=92;
 svg.innerHTML='<path class="faint" d="M20 '+top+'H'+px(553)+' M20 '+bottom+'H'+px(560)+' M'+left+' '+py(644)+'V'+mid+' M'+right+' '+py(644)+'V'+mid+'"/><path d="M20 '+top+'V'+bottom+' M18.5 '+top+'h3 M18.5 '+bottom+'h3 M'+left+' '+mid+'H'+right+' M'+left+' '+(mid-1.5)+'v3 M'+right+' '+(mid-1.5)+'v3"/>';field.append(svg);
 const label=(cl,u,v,value,aria)=>{const d=document.createElement('span');d.className='mercury-dim '+cl;d.style.left=u+'%';d.style.top=v+'%';d.textContent=value;d.setAttribute('aria-label',aria+' '+value);field.append(d)};
 label('length',20,48,x.length||'60 мм','Длина');label('width',50,92,x.width||'20 мм','Ширина');return box
}
function veilAnatomyPanel(x,box){
 box.classList.add('mercury-map','veil-map');
 const field=document.createElement('div');field.className='plate mercury-plate';box.append(field);
 field.append(imgFor(x,frontPhoto(x),'mercury-map-img'));
 const svg=mercurySvg();svg.classList.add('mercury-lines');field.append(svg);
 const points=veilV2(x)?[[50.2,15.2,16,'01 / КРЕПЛЕНИЕ','Соединительное крепление подвески'],[50.1,34,40,'02 / КРИСТАЛЛ','Удлинённый гранёный кристалл'],[45.3,60,64,'03 / ЦЕПИ','Подвижные цепи разной длины']]:[[50,13,15,'01 / КРЕПЛЕНИЕ','Соединительное крепление подвески'],[49,31,37,'02 / КРИСТАЛЛ','Удлинённый гранёный кристалл'],[28,56,62,'03 / ЦЕПИ','Подвижные цепи разной длины']];
 const note=document.createElement('div');note.className='mercury-caption';note.setAttribute('aria-live','polite');note.textContent=points[0][4];field.append(note);
 points.forEach(([px,py,ly,title,copy],i)=>{
  const ax=27.5+(px-50)*.8*(veilV2(x)?1122/1402:380/1370),ay=3+py*.8;
  const g=document.createElementNS(svg.namespaceURI,'g'),line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d','M'+ax+' '+ay+' H48 L54 '+ly+' H57');g.append(line);
  const dot=document.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('cx',ax);dot.setAttribute('cy',ay);dot.setAttribute('r','.55');g.append(dot);svg.append(g);
  const b=document.createElement('button');b.type='button';b.className='mercury-pin';b.style.top=ly+'%';b.textContent=title;b.setAttribute('aria-pressed',String(i===0));
  g.classList.toggle('active',i===0);b.onclick=()=>{field.querySelectorAll('.mercury-pin').forEach(p=>p.setAttribute('aria-pressed',String(p===b)));svg.querySelectorAll('g').forEach(p=>p.classList.toggle('active',p===g));note.textContent=copy};field.append(b)
 });return box
}
function anatomyPanel(x){
 const box=document.createElement('div');box.className='diagram-box anatomy-box';
 if(veilSource(x))return veilAnatomyPanel(x,box);
 if(vesperSource(x))return vesperAnatomyPanel(x,box);
 if(mercurySource(x))return mercuryAnatomyPanel(x,box);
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
// SPINE DROP: actual full-photo bounds measured against the original alpha mask.
function spineDimensionsPanel(x,box){
 box.classList.add('dimensions');
 const field=document.createElement('div');field.className='plate';field.append(imgFor(x,frontPhoto(x)));box.append(field);
 const px=u=>50+(u-561)/1402*100,py=v=>v/1402*100;
 const left=px(469),right=px(657),top=py(27),bottom=py(1371),mid=64;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');
 svg.innerHTML='<path class="faint" d="M13 '+top+'H'+px(521)+' M13 '+bottom+'H'+px(562)+' M'+left+' '+py(605)+'V'+mid+' M'+right+' '+py(434)+'V'+mid+'"/>'+
 '<path d="M13 '+top+'V'+bottom+' M11.5 '+top+'h3 M11.5 '+bottom+'h3 M'+left+' '+mid+'H'+right+' M'+left+' '+(mid-1.6)+'v3.2 M'+right+' '+(mid-1.6)+'v3.2"/>';
 field.append(svg);
 const label=(cl,u,v,value,aria)=>{const d=document.createElement('span');d.className='dim '+cl;d.style.left=u+'%';d.style.top=v+'%';d.textContent=value;d.setAttribute('aria-label',aria+' '+value);field.append(d)};
 label('length',13,52,x.length||'90 мм','Длина');label('width',right+4,mid,x.width||'20 мм','Ширина');
 const heading=document.createElement('div');heading.className='tag length-caption';heading.style.left='13%';heading.style.top='45%';heading.innerHTML='<small>Длина</small>';field.append(heading);return box
}
function mercuryDimensionsPanel(x,box){
 box.classList.add('dimensions','mercury-dimensions');
 const field=document.createElement('div');field.className='plate mercury-plate';field.append(imgFor(x,frontPhoto(x),'mercury-dim-img'));box.append(field);
 const svg=mercurySvg();svg.classList.add('mercury-lines');
 // The source is not stretched; marks bound the visible suspended silhouette.
 svg.innerHTML='<path class="faint" d="M20 6.1H47 M20 87.6H53 M39.5 31V92 M60.5 35V92"/><path d="M20 6.1V87.6 M18.5 6.1h3 M18.5 87.6h3 M39.5 92H60.5 M39.5 90.5v3 M60.5 90.5v3"/>';field.append(svg);
 const label=(cl,u,v,value,aria)=>{const d=document.createElement('span');d.className='mercury-dim '+cl;d.style.left=u+'%';d.style.top=v+'%';d.textContent=value;d.setAttribute('aria-label',aria+' '+value);field.append(d)};
 label('length',20,48,x.length||'80 мм','Длина');label('width',50,92,x.width||'40 мм','Ширина');return box
}
function dimensionsPanel(x){
 const box=document.createElement('div');box.className='diagram-box dimensions-box';
 if(vesperSource(x))return vesperDimensionsPanel(x,box);
 if(mercurySource(x))return mercuryDimensionsPanel(x,box);
 if(spineSource(x))return spineDimensionsPanel(x,box);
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
 const box=document.createElement('div');box.className='detail-carousel';
 if(!frameList.length){box.append(fallbackNote('Макрофотографии уточняются.'));return box}
 const media=document.createElement('button');media.type='button';media.className='details-media';box.append(media);
 attachDetailSwipe(media);
 const controls=document.createElement('div');controls.className='detail-controls';
 const prev=document.createElement('button'),next=document.createElement('button'),label=document.createElement('span');
 prev.type=next.type='button';prev.textContent='НАЗАД';next.textContent='ВПЕРЁД';
 prev.setAttribute('aria-label','Предыдущая деталь');next.setAttribute('aria-label','Следующая деталь');
 prev.onclick=()=>setFrame(shot-1);next.onclick=()=>setFrame(shot+1);
 prev.disabled=next.disabled=frameList.length<2;label.id='detail-frame-label';label.setAttribute('aria-live','polite');
 controls.append(prev,label,next);box.append(controls);return box
}
function frontPanel(x){
 const button=document.createElement('button');button.type='button';button.className='overview-photo';button.setAttribute('aria-label','Открыть фотографию на весь экран');
 const f=overviewFrame(x);button.append(frameElement(x,f,'stage'));button.onclick=()=>showPhotoZoom(x,f,button);return button
}
function panelContent(x,key){
 if(key==='anatomy')return anatomyPanel(x);
 if(key==='dimensions')return dimensionsPanel(x);
 if(key==='details')return detailsPanel(x);
 return frontPanel(x)
}
function renderSection(){
 const area=$('image-panel');if(!area)return;
 area.replaceChildren(panelContent(selected,activeSection));
 area.dataset.section=activeSection;
 area.setAttribute('aria-labelledby','tab-'+activeSection);
 document.querySelectorAll('.image-tabs button').forEach(b=>{const active=b.dataset.section===activeSection;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1});
 if(activeSection==='details')setFrame(shot,false)
}
function buildSections(x){
 // Existing mobile product facts and share control stay after the purchase information.
 const shell=document.createElement('section');shell.className='product-sections';
 shell.innerHTML='<div class="mobile-sections"></div>';
 const mob=shell.querySelector('.mobile-sections');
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
 info.querySelectorAll('.color').forEach((b,i)=>b.onclick=()=>{if(vs[i].id===x.id)return;openItem(vs[i],shot,true);history.replaceState(null,'','#item='+encodeURIComponent(vs[i].id));detail.querySelectorAll('.color')[i]?.focus({preventScroll:true})});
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
 if(newItem){activeSection='object';shot=0;if(!lastCard)returnHash=routeHash(currentGroup)}
 else if(typeof view==='number')shot=view;
 hidePhotoZoom();
 const scroll=detail.scrollTop;
 selected=x;detail.dataset.item=x.id;
 renderNav();toggleMenu(detail.querySelector('.product-header'),false);
 const content=$('content');content.replaceChildren();
 const top=document.createElement('div');top.className='product-top';
 top.append(createGallery(x),infoPanel(x));content.append(productPagination(x),top,buildSections(x));
 if(!detail.open){detail.showModal();$('item-name').focus({preventScroll:true})}
 renderSection();
 detail.scrollTop=newItem?0:scroll;
}
function closeForNavigation(){hidePhotoZoom();if(detail.open){closingByRoute=true;detail.close()}}
$('close').onclick=()=>detail.close();
detail.onclose=()=>{
 if(detail.open)return;
 hidePhotoZoom();
 $('content').replaceChildren();selected=null;
 if(!closingByRoute&&location.hash.startsWith('#item=')){history.replaceState(null,'',returnHash);route()}
 closingByRoute=false;
 if(lastCard?.isConnected)lastCard.focus({preventScroll:true});lastCard=null
};
detail.onkeydown=e=>{
 if(activeSection!=='details'||$('photo-zoom')?.open||e.target.closest('.section-tabs,.colors,.item-pagination'))return;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();setFrame(shot+(e.key==='ArrowLeft'?-1:1))}
};
