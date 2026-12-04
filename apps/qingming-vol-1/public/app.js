import { createScrollView } from '../engine/scroll-view.js';
import { createProgressStore } from '../engine/progress.js';
import { ARTWORK, chapters, objects } from './content.js';

const $ = (id) => document.getElementById(id);
const svg = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const progress = createProgressStore('qingming-vol-1', { legacyKey: 'ruhua-v1' });
const state = { chapter: 0, found: {}, selected: null, listOpen: true, hint: null };
const saved = progress.read();
if (saved && typeof saved === 'object') {
  const validKeys = new Set(chapters.flatMap((chapter, index) => chapter.items.map(item => `${index}:${item.id}`)));
  // 只恢复本卷已知点位，保持新版与原来三景的存档格式兼容。
  if (saved.found && Object.getPrototypeOf(saved.found) === Object.prototype) {
    state.found = Object.fromEntries(Object.entries(saved.found).filter(([key, value]) => validKeys.has(key) && value === true));
  }
  if (Number.isInteger(saved.chapter) && saved.chapter >= 0 && saved.chapter < chapters.length) {
    state.chapter = saved.chapter;
  }
}

const scene = $('scene');
const zoomLabel = $('zoomLabel');
const gameAudio = window.ruhuaAudio;
const activeChapter = () => chapters[state.chapter];
const isFound = (id, chapter = state.chapter) => Boolean(state.found[`${chapter}:${id}`]);
const save = () => progress.write({ found: state.found, chapter: state.chapter });
let toastTimer, hintTimer, discoveryTimer, completePending = false;
let projection, displayedZoom;

const view = createScrollView({
  artwork: ARTWORK,
  surface: scene,
  world: $('paintingWorld'),
  initialCenterX: activeChapter().center,
  minimap: { viewport: $('minimap'), track: $('minimapTrack'), marker: $('minimapWindow') },
  ignoreDragFrom: target => Boolean(target.closest('.quest-sheet,.view-tools,.scene-bottom,.loading-note')),
  ignoreZoomFrom: target => Boolean(target.closest('.quest-sheet,.loading-note')),
  onInspect: inspectPoint,
  onChange(nextProjection) {
    projection = nextProjection;
    const zoomPercent = Math.round(projection.zoom * 100);
    if (displayedZoom !== zoomPercent) {
      zoomLabel.firstChild.nodeValue = String(zoomPercent);
      displayedZoom = zoomPercent;
    }
    updateHint();
  }
});
void gameAudio.setChapter(state.chapter);

function renderQuest(){
  const chapter=activeChapter();
  const grid=$('itemGrid'),scrollTop=grid.scrollTop;
  const focusedItem=grid.contains(document.activeElement)?document.activeElement.dataset.item:null;
  $('sceneTitle').textContent=chapter.name;$('sceneSubtitle').textContent=chapter.subtitle;
  document.querySelector('.chapter-number').textContent=chapter.numeral;
  $('chapterOrdinal').textContent=chapter.ordinal;$('chapterName').textContent=chapter.name;
  $('totalCount').textContent=chapter.items.length;
  const count=chapter.items.filter(item=>isFound(item.id)).length;
  $('foundCount').textContent=count;
  document.querySelector('.quest-instruction').textContent=`${['〇','一','二','三','四','五','六'][chapter.items.length]}件小物，藏在这一段画卷里。`;
  grid.innerHTML=chapter.items.map(({id})=>{const item=objects[id],found=isFound(id);return `<button class="quest-item ${state.selected===id?'selected':''} ${found?'found':''}" data-item="${id}" aria-label="${item.name}，${found?'已发现，查看百科':'待寻找'}" aria-pressed="${state.selected===id}">${svg(item.icon)}<span>${item.name}</span>${found?'<b class="found-stamp">已<br>寻得</b>':''}</button>`;}).join('');
  grid.scrollTop=scrollTop;
  if(focusedItem)grid.querySelector(`[data-item="${focusedItem}"]`)?.focus({preventScroll:true});
  grid.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
    const id=button.dataset.item;
    if(isFound(id)){openDetail(id);return;}
    state.selected=id;state.hint=null;updateHint();renderQuest();
    void gameAudio.playEffect('select');
    $('questStatus').textContent=objects[id].scene;
  }));
  $('questStatus').innerHTML=count===chapter.items.length?'此景小物，皆已寻得':'<i></i>静心观画，慢慢寻找';
  $('hintBtn').innerHTML=svg('search')+(count===chapter.items.length?'此景已收齐':'借一缕灵光');
  $('hintBtn').disabled=count===chapter.items.length;
  $('allProgress').textContent=Object.values(state.found).filter(Boolean).length||'〇';
  renderHotspots();
}
function renderHotspots(){
  $('hotspots').innerHTML=activeChapter().items.map(item=>{
    const radius=Math.max(item.r,44),found=isFound(item.id);
    return `<button class="hotspot ${found?'discovered':''}" data-hotspot="${item.id}" aria-label="画中${objects[item.id].name}${found?'，已发现':''}" style="left:${item.x-radius}px;top:${item.y-radius}px;width:${radius*2}px;height:${radius*2}px"></button>`;
  }).join('');
  $('hotspots').querySelectorAll('button').forEach(button=>{
    button.addEventListener('click',event=>{if(event.detail===0)discover(button.dataset.hotspot);});
    button.addEventListener('focus',()=>{
      if(!button.matches(':focus-visible'))return;
      const item=activeChapter().items.find(item=>item.id===button.dataset.hotspot);
      view.panTo(item.x/ARTWORK.width,item.y/ARTWORK.height,projection.zoom,state.listOpen?Math.min(120,scene.clientWidth*.2):0);
    });
  });
}
function updateHint() {
  const ring = $('hintRing');
  ring.classList.toggle('show', Boolean(state.hint));
  if (!state.hint) return;
  const { left, top, scale } = projection;
  ring.style.left = `${state.hint.x * scale + left}px`;
  ring.style.top = `${state.hint.y * scale + top}px`;
  const size = Math.max(90, Math.min(180, state.hint.r * scale * 3));
  ring.style.width = ring.style.height = `${size}px`;
}
function showToast(text){clearTimeout(toastTimer);$('sceneToast').textContent=text;$('sceneToast').classList.add('show');toastTimer=setTimeout(()=>$('sceneToast').classList.remove('show'),3000);}
function hint(){
  let item=activeChapter().items.find(item=>item.id===state.selected&&!isFound(item.id));
  item ||= activeChapter().items.find(item=>!isFound(item.id));
  if(!item)return;
  void gameAudio.playEffect('hint');
  state.selected=item.id;state.hint=item;renderQuest();updateHint();
  const offset=state.listOpen?Math.min(120,scene.clientWidth*.2):0;
  view.panTo(item.x/ARTWORK.width,item.y/ARTWORK.height,Math.max(1.25,projection.zoom),offset);
  $('questStatus').textContent=objects[item.id].scene;
  showToast(`留意微光处 · ${objects[item.id].name}`);
  clearTimeout(hintTimer);hintTimer=setTimeout(()=>{state.hint=null;updateHint();},16000);
}
function discover(id){
  if(isFound(id)){openDetail(id);return;}
  state.found[`${state.chapter}:${id}`]=true;state.hint=null;clearTimeout(hintTimer);save();renderQuest();updateHint();
  void gameAudio.playEffect('found');showToast(`寻得 · ${objects[id].name}`);
  completePending=activeChapter().items.every(item=>isFound(item.id));
  const discoveredChapter=state.chapter;
  clearTimeout(discoveryTimer);
  discoveryTimer=setTimeout(()=>{if(state.chapter===discoveredChapter)openDetail(id,true);},350);
}
function inspectPoint({x,y,imageX:artX,imageY:artY,scale}){
  let closest=null,score=Infinity;
  for(const item of activeChapter().items){const distance=Math.hypot(artX-item.x,artY-item.y),radius=Math.max(item.r,32/scale);if(distance<radius&&distance/radius<score){score=distance/radius;closest=item;}}
  if(closest){discover(closest.id);return;}
  const flash=document.createElement('span');flash.className='flash-dot';flash.style.left=`${x}px`;flash.style.top=`${y}px`;scene.append(flash);setTimeout(()=>flash.remove(),750);
}
scene.addEventListener('keydown',event=>{
  if(event.target!==scene)return;
  if(event.key==='+'||event.key==='='){event.preventDefault();view.zoomBy(.25);}
  if(event.key==='-'){event.preventDefault();view.zoomBy(-.25);}
  if(event.key==='0')view.panTo(activeChapter().center,.5,1);
});
$('zoomIn').onclick=()=>view.zoomBy(.25);$('zoomOut').onclick=()=>view.zoomBy(-.25);
$('nativeView').onclick=()=>view.showNativePixels();
$('resetView').onclick=()=>{state.hint=null;view.panTo(activeChapter().center,.5,1);};
$('hintBtn').onclick=hint;
$('collapseBtn').onclick=()=>{state.listOpen=!state.listOpen;scene.classList.toggle('list-hidden',!state.listOpen);$('collapseBtn').textContent=state.listOpen?'收起寻物笺':'展开寻物笺';$('collapseBtn').setAttribute('aria-expanded',state.listOpen);};
$('fullscreenBtn').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('gameFrame').requestFullscreen();}catch{showToast('当前窗口暂不支持全屏');}};
document.addEventListener('fullscreenchange',()=>{$('fullscreenBtn').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏观画');view.resize();});
function switchChapter(index){
  clearTimeout(discoveryTimer);clearTimeout(hintTimer);
  const previousChapter = state.chapter;
  state.chapter=(index+chapters.length)%chapters.length;
  state.selected=activeChapter().items.find(item=>!isFound(item.id))?.id||activeChapter().items[0].id;
  state.hint=null;completePending=false;save();
  $('itemGrid').scrollTop=0;renderQuest();view.panTo(activeChapter().center,.5,1);
  if (state.chapter !== previousChapter) {
    void gameAudio.playEffect('chapter');
    void gameAudio.setChapter(state.chapter);
  }
}
$('prevChapter').onclick=()=>switchChapter(state.chapter-1);$('nextChapter').onclick=()=>switchChapter(state.chapter+1);
function showDialog(dialog,{silent=false}={}){
  if(dialog.open)return;
  view.stopKeyboardPan();
  dialog.showModal();
  if(!silent)void gameAudio.playEffect('page-open');
}
function closeDialog(dialog){
  dialog.close();void gameAudio.playEffect('page-close');
  if(dialog.id==='detailDialog'&&completePending){completePending=false;showComplete();}
}
document.querySelectorAll('dialog').forEach(dialog=>{
  dialog.addEventListener('click',event=>{if(event.target.closest('[data-close]'))closeDialog(dialog);else if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeDialog(dialog);}});
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeDialog(dialog);});
});
function openDetail(id,fresh=false){
  const item=objects[id];const found=Object.keys(state.found).some(key=>key.endsWith(`:${id}`)&&state.found[key]);
  const artwork=id==='bowl'
    ? '<img class="museum-image" src="assets/celadon.jpg" alt="南宋龙泉窑青瓷莲瓣纹碗，器物参照"><span class="image-credit">龍泉窯 青瓷蓮瓣紋碗<br>國立故宮博物院，臺北 · CC BY <span class="number">4.0</span></span>'
    : `${svg(item.icon,'object-art')}<span class="object-caption">器 物 意 象</span>`;
  $('detailContent').innerHTML=`<div class="detail-layout"><div class="detail-art"><span class="detail-category">${id==='bowl'?'南宋藏品 · 延伸鉴赏':`宋人百物 · ${item.category}`}</span>${artwork}</div><div class="detail-copy"><span class="found-label">${found?'已收录':'宋人百物'}</span><h2>${item.name==='瓷碗'?'宋代瓷器':item.name}</h2><div class="detail-subtitle">${item.subtitle}</div><section class="detail-section"><h3>日常之间</h3><p>${item.use}</p></section><section class="detail-section"><h3>${id==='bowl'?'延伸鉴赏':'笔墨之外'}</h3><p>${item.craft}</p></section><a class="detail-source" href="${item.source}" target="_blank" rel="noopener noreferrer">${item.sourceName} ↗</a><button class="primary-btn" id="backToScroll">${fresh?'收好这一遇':'回到画中'}<span>→</span></button></div></div>`;
  $('backToScroll').onclick=()=>closeDialog($('detailDialog'));showDialog($('detailDialog'),{silent:fresh});
}
let category='全部',onlyFound=false;
function openCollection(foundOnly=false){onlyFound=foundOnly;category='全部';renderCollection();showDialog($('collectionDialog'));}
function renderCollection(){
  const categories=['全部','服饰','饮食','交通','建筑','商业','器具','风物'];
  $('categoryTabs').innerHTML=categories.map(name=>`<button class="${category===name?'active':''}" data-category="${name}">${name}</button>`).join('')+`<button class="${onlyFound?'active':''}" id="foundFilter">已收录</button>`;
  $('categoryTabs').querySelectorAll('[data-category]').forEach(button=>button.onclick=()=>{category=button.dataset.category;renderCollection();});
  $('foundFilter').onclick=()=>{onlyFound=!onlyFound;renderCollection();};
  const entries=Object.entries(objects).filter(([id,item])=>(category==='全部'||item.category===category)&&(!onlyFound||Object.keys(state.found).some(key=>key.endsWith(`:${id}`)&&state.found[key])));
  $('collectionGrid').innerHTML=entries.length?entries.map(([id,item])=>{const found=Object.keys(state.found).some(key=>key.endsWith(`:${id}`)&&state.found[key]);return `<button class="collection-object" data-object="${id}">${svg(item.icon)}<h3>${item.name}</h3><span>${item.category} · ${item.subtitle.split('，')[0]}</span>${found?'<b class="collection-found">已收录</b>':''}</button>`;}).join(''):'<p class="empty-collection">画里相逢，便会在这里留下足迹。</p>';
  $('collectionGrid').querySelectorAll('button').forEach(button=>button.onclick=()=>openDetail(button.dataset.object));
}
function openOverview(){
  $('overviewChapters').innerHTML=chapters.map((chapter,i)=>`<button data-chapter="${i}"><span class="numeral">${chapter.numeral}</span><div><strong>${chapter.name}</strong><small>${chapter.subtitle}</small></div></button>`).join('');
  $('overviewChapters').querySelectorAll('button').forEach(button=>button.onclick=()=>{$('overviewDialog').close();switchChapter(Number(button.dataset.chapter));});showDialog($('overviewDialog'));
}
$('fullScroll').querySelector('img').onclick=event=>{
  const rect=event.currentTarget.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width;
  $('overviewDialog').close();view.panTo(x,.5,1);
};
$('collectionNav').onclick=()=>openCollection();$('progressBtn').onclick=()=>openCollection(true);
$('mobileCollectionBtn').onclick=()=>openCollection();
const originalLink=document.createElement('a');
originalLink.href=ARTWORK.original.src;
originalLink.download='清明上河图-原图.jpg';
originalLink.textContent='原图下载 ↗';
document.querySelector('.artwork-credit').append(originalLink);
$('overviewNav').onclick=openOverview;$('mapExpand').onclick=openOverview;$('helpBtn').onclick=()=>showDialog($('helpDialog'));
$('journeyNav').onclick=()=>{$('gameFrame').scrollIntoView({behavior:'smooth',block:'center'});scene.focus({preventScroll:true});};
document.querySelector('.brand').onclick = event => {
  event.preventDefault();
  switchChapter(0);
};
function showComplete(){
  void gameAudio.playEffect('complete');
  $('completeObjects').innerHTML=activeChapter().items.map(({id})=>svg(objects[id].icon)).join('');
  $('completeDialog').querySelector('p').textContent=`${['〇','一','二','三','四','五','六'][activeChapter().items.length]}次相逢，记住一日汴京。`;
  const allDone=chapters.every((chapter,i)=>chapter.items.every(item=>isFound(item.id,i)));
  $('continueBtn').innerHTML=allDone?'重游此景 <span>→</span>':'再入下一景 <span>→</span>';
  $('continueBtn').onclick=()=>{$('completeDialog').close();if(allDone)view.panTo(activeChapter().center,.5,1);else{let next=(state.chapter+1)%chapters.length;for(let i=0;i<chapters.length;i++){if(chapters[next].items.some(item=>!isFound(item.id,next)))break;next=(next+1)%chapters.length;}switchChapter(next);}};
  showDialog($('completeDialog'),{silent:true});
}
$('reviewBtn').onclick=()=>{$('completeDialog').close();openCollection(true);};
const painting = $('painting');
function showPaintingError() {
  $('loadingNote').classList.remove('loaded');
  $('loadingNote').innerHTML = '<span>画卷未能完整展开</span><button id="retryPainting">重新展卷</button>';
  $('retryPainting').onclick = () => {
    $('loadingNote').innerHTML = '<span>展卷中</span><i></i>';
    painting.src = ARTWORK.original.src;
  };
}
function finishPaintingLoad() {
  // 检查浏览器实际解码尺寸，避免将不完整或被缩小的资源当作原图。
  if (painting.naturalWidth !== ARTWORK.width || painting.naturalHeight !== ARTWORK.height) {
    showPaintingError();
    return;
  }
  $('loadingNote').classList.add('loaded');
}
painting.addEventListener('load', finishPaintingLoad);
painting.addEventListener('error', showPaintingError);
if (painting.complete) {
  if (painting.naturalWidth) finishPaintingLoad();
  else showPaintingError();
}
state.selected=activeChapter().items.find(item=>!isFound(item.id))?.id||activeChapter().items[0].id;
renderQuest();
