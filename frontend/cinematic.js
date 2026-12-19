/* 第一关视角与美术预览。仅改绘制、镜头与按压反馈，不改处置节点和配分。 */
const Cinema={camera:'wide',scene:'door_open',moving:false};
const cEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function cDoorView({closed=false,confirmable=false,motion=false}={}){
 const leaf=(x,left)=>`<g class="c-door-leaf ${left?'c-leaf-left':'c-leaf-right'} ${motion?'c-shutting':''}" style="--open-x:${left?-41:41}px;transform:translateX(${closed?0:left?-41:41}px)"><rect x="${x}" y="140" width="105" height="274" rx="3" fill="url(#cGlass)" stroke="#d0dddd" stroke-width="3"/><path d="M${x+13} 151 h27 l-30 175 h-6z" fill="#effcfd" opacity=".16"/><path d="M${x+71} 151 h15 l-37 235 h-12z" fill="#f1fdff" opacity=".07"/><path d="M${x+3} 344 h99" stroke="#d5e3e5" stroke-width="2" opacity=".3"/><rect x="${left?x+88:x+12}" y="259" width="6" height="43" rx="3" fill="#203944"/><path d="M${left?x+89:x+13} 264 v31" stroke="#d0e3e7" stroke-width="2"/><rect x="${x+5}" y="363" width="95" height="23" rx="2" fill="#9c9259" opacity=".85"/><text x="${x+52}" y="379" text-anchor="middle" fill="#172b2c" font-size="10">请勿倚靠 / 当心夹手</text></g>`;
 return `<svg viewBox="0 0 960 540" class="scene-svg c-door-view" role="img" aria-label="4号滑动门近景，${closed?'门体已合拢':'门体未关闭'}"><defs>
 <linearGradient id="cWall" x2="0" y2="1"><stop stop-color="#263e47"/><stop offset="1" stop-color="#122933"/></linearGradient><linearGradient id="cMetal"><stop stop-color="#536d78"/><stop offset=".13" stop-color="#b8ced0"/><stop offset=".3" stop-color="#e1e8e4"/><stop offset=".52" stop-color="#7d989e"/><stop offset=".78" stop-color="#c4d4d3"/><stop offset="1" stop-color="#526e78"/></linearGradient><linearGradient id="cGlass" x2="1" y2="1"><stop stop-color="#92b5bc" stop-opacity=".63"/><stop offset=".55" stop-color="#365962" stop-opacity=".8"/><stop offset="1" stop-color="#638994" stop-opacity=".66"/></linearGradient><linearGradient id="cFloor" x2="0" y2="1"><stop stop-color="#8b9897"/><stop offset="1" stop-color="#405b64"/></linearGradient><radialGradient id="cLight"><stop stop-color="#f4e8b5" stop-opacity=".2"/><stop offset="1" stop-color="#f4e8b5" stop-opacity="0"/></radialGradient><clipPath id="cDoorClip"><rect x="373" y="139" width="214" height="278"/></clipPath><pattern id="cBrushed" width="3" height="5" patternUnits="userSpaceOnUse"><path d="M0 .5h3" stroke="#e9f3ed" stroke-opacity=".09"/></pattern></defs>
 <rect width="960" height="540" fill="url(#cWall)"/><path d="M0 0h960v63H0z" fill="#73868a"/><path d="M0 47h960" stroke="#ccd8ce" stroke-width="6"/><path d="M104 25h253m246 0h253" stroke="#f5f0d7" stroke-width="7" stroke-linecap="round"/><ellipse cx="480" cy="145" rx="430" ry="220" fill="url(#cLight)"/>
 <g opacity=".68"><rect x="77" y="114" width="245" height="310" fill="url(#cMetal)"/><rect x="87" y="139" width="224" height="274" fill="url(#cGlass)"/><path d="M199 139v273" stroke="#bcd0d4" stroke-width="5"/><rect x="638" y="114" width="245" height="310" fill="url(#cMetal)"/><rect x="649" y="139" width="224" height="274" fill="url(#cGlass)"/><path d="M761 139v273" stroke="#bcd0d4" stroke-width="5"/><text x="199" y="130" text-anchor="middle" fill="#edf1e8" font-size="14">3A</text><text x="761" y="130" text-anchor="middle" fill="#edf1e8" font-size="14">5A</text></g>
 <rect x="340" y="110" width="280" height="319" rx="4" fill="#0e242e"/><rect x="373" y="140" width="214" height="274" fill="#102b37"/>
 <g clip-path="url(#cDoorClip)"><rect x="362" y="141" width="240" height="276" fill="#bdcacc"/><rect x="392" y="166" width="176" height="118" rx="7" fill="#263f4d"/><path d="M390 294h180" stroke="#c5a15b" stroke-width="17"/><path d="M415 316h127v51H415z" fill="#435e65"/>${leaf(373,true)}${leaf(480,false)}</g>
 <path d="M351 119v306h22V119zM587 119v306h22V119z" fill="url(#cMetal)"/><rect x="343" y="105" width="274" height="34" rx="4" fill="url(#cMetal)"/><rect x="343" y="105" width="274" height="34" rx="4" fill="url(#cBrushed)"/><rect x="355" y="111" width="250" height="21" rx="2" fill="#314e56"/><text x="480" y="127" text-anchor="middle" fill="#e6eddf" font-size="15" letter-spacing="2">4A 滑动门</text>
 <rect x="454" y="93" width="52" height="10" rx="3" fill="#d3ad4a"/><path d="M462 96h35" stroke="#ffe69a" stroke-width="2"/><ellipse cx="480" cy="97" rx="44" ry="17" fill="#f0ce69" opacity=".1"/>
 <g pointer-events="none"><rect x="629" y="185" width="43" height="111" rx="4" fill="url(#cMetal)" stroke="#c4d5d5"/><rect x="637" y="193" width="27" height="16" fill="#29444e"/><text x="650" y="205" text-anchor="middle" fill="#cfdfdf" font-size="8">LCB</text><circle cx="650" cy="249" r="10" fill="#19323c" stroke="#536f7c" stroke-width="3"/><path d="M650 243v12" stroke="#bbcdcc" stroke-width="2"/><text x="650" y="280" text-anchor="middle" fill="#203d48" font-size="7">就地控制</text></g>
 <path d="M0 426h960v114H0z" fill="url(#cFloor)"/><path d="M0 447h960M0 504h960" stroke="#c8d0c9" opacity=".22"/><path d="M148 426l-66 114M355 426l-25 114M604 426l25 114M814 426l66 114" stroke="#ccd4cb" opacity=".2"/><path d="M0 462h960" stroke="#e5c56b" stroke-width="7"/><path d="M0 484h960" stroke="#bfad70" stroke-width="13" stroke-dasharray="3 5"/>
 <path d="M349 420h263" stroke="#203a43" stroke-width="13"/><path d="M352 418h257" stroke="#cfddda" stroke-width="4"/><rect x="398" y="393" width="164" height="16" fill="#18333b" opacity=".6"/><path d="M405 401h148" stroke="#b9c8c3" stroke-width="1"/>
 <g pointer-events="none"><rect x="33" y="31" width="143" height="31" rx="4" fill="#132e39"/><text x="47" y="51" fill="#d4e0da" font-size="13">明珠广场 · 站台</text><text x="928" y="514" text-anchor="end" fill="#c8d6d3" font-size="11">设备与空间为训练示意</text></g>
 ${confirmable?'<g data-action="confirm_open" class="clickable"><rect x="343" y="93" width="274" height="336" fill="transparent" pointer-events="all"/></g>':''}</svg>`;
}
function cWideView(opts={}){
 let svg=visualStation(opts);
 svg=svg.replace('<defs>','<defs><linearGradient id="cWideShade" x2="0" y2="1"><stop stop-color="#10242c" stop-opacity="0"/><stop offset="1" stop-color="#07171c" stop-opacity=".32"/></linearGradient><pattern id="cTile" width="84" height="25" patternUnits="userSpaceOnUse"><path d="M0 24.5h84M83.5 0v25" stroke="#c5d4ce" stroke-opacity=".08"/></pattern>');
 svg=svg.replace('fill="#536b79"','fill="#798b8c"').replace('stop-color="#344f63"','stop-color="#49656a"').replace('stop-color="#647983"','stop-color="#8b9a96"').replace('stop-color="#263e50"','stop-color="#405d65"');
 svg=svg.replace('</svg>','<g pointer-events="none"><rect y="362" width="960" height="178" fill="url(#cTile)"/><rect width="960" height="540" fill="url(#cWideShade)"/><path d="M52 118v258M917 118v258" stroke="#bdd0cd" stroke-width="5" opacity=".35"/></g></svg>');return svg;
}
function cPanelView(svg,name){
 const defs='<defs><linearGradient id="cPanelMetal"><stop stop-color="#526a71"/><stop offset=".25" stop-color="#96aaa9"/><stop offset=".5" stop-color="#657c83"/><stop offset="1" stop-color="#344f5a"/></linearGradient><linearGradient id="cPanelWall" x2="0" y2="1"><stop stop-color="#314b55"/><stop offset="1" stop-color="#0e2734"/></linearGradient><pattern id="cPanelGrain" width="8" height="3" patternUnits="userSpaceOnUse"><path d="M0 1h8" stroke="#e4eddf" stroke-opacity=".065"/></pattern></defs>';
 return svg.replace('class="scene-svg"','class="scene-svg c-panel-view"').replace(/(<svg[^>]*>)/,'$1'+defs).replaceAll('fill="#0a1120"','fill="url(#cPanelWall)"').replaceAll('fill="#2d4656"','fill="url(#cPanelMetal)"').replaceAll('fill="#22304d"','fill="url(#cPanelMetal)"').replaceAll('stroke="#3a4d70"','stroke="#94aeb0"').replace('</svg>','<g pointer-events="none"><path d="M34 0v380M506 0v380" stroke="#0a202d" stroke-width="2"/><rect x="102" y="43" width="336" height="293" rx="15" fill="url(#cPanelGrain)" opacity=".8"/></g></svg>');
}
const cinemaSceneBase=sceneFor;
sceneFor=function(name,node){
 if(LEVEL.id!=='L1')return cinemaSceneBase(name,node);
 Cinema.scene=name;
 if(['door_open','door_confirm','door_closed'].includes(name)){
  const closed=name==='door_closed'||sceneFacts().doors[4]?.body==='关闭';
  const close= Cinema.camera==='close';
  return close?cDoorView({closed,confirmable:name==='door_confirm',motion:name==='door_closed'}):cWideView({closed,confirmable:name==='door_confirm'});
 }
 const svg=cinemaSceneBase(name,node);
 if(/key|select/.test(name)||['psl','ibp','locklight','interlock_panel','train'].includes(name))return cPanelView(svg,name);
 return name==='guide'?cWideView({closed:true,protectedArea:sceneFacts().fence,guiding:state.completed.includes('gesture')}).replace('</svg>',svg.match(/<g class="clickable" data-action="gesture">[\s\S]*?(?=<\/svg>)/)?.[0]+'</svg>'):svg;
};
const cameraToggle=$('cameraToggle');
const cameraLocation=$('cameraLocation');

function playerSceneLocation(scene){
  if(/ibp|locklight/.test(scene)) return '车控室 · IBP 盘';
  if(scene==='psl') return '站台端 · 信号系统';
  if(/^(psl_|interlock)|^train$/.test(scene)) return '站台 · PSL 盘';
  if(/^radar_/.test(scene)) return doorLabel(4)+' 门 · 滑动门左侧上方';
  if(scene==='gap'||scene==='l5_alarm') return '站台 · 间隙探测器盘';
  if(/lcb|bypass/.test(scene)) return '故障门现场 · 就地控制';
  return '站台门现场';
}

const doorAlarmScene=$('scene');
let doorAlarmFrame=0,doorAlarmStarted=0,doorAlarmSound=null,doorAlarmLit;

function stopDoorAlarm(){
  cancelAnimationFrame(doorAlarmFrame);
  doorAlarmFrame=0;
  doorAlarmSound?.stop();
  doorAlarmSound=null;
  doorAlarmLit=undefined;
  delete doorAlarmScene.dataset.doorAlarmDim;
}

function doorAlarmActive(){
  return state.started&&!state.finished&&!document.hidden&&!$('trainingMain').hidden&&
    doorAlarmScene.querySelector('.rf-door-lamp-flash, .lamp-fault');
}

function updateDoorAlarm(now){
  if(!doorAlarmActive()){
    stopDoorAlarm();
    return;
  }
  // Both outputs use the same phase, including when a camera change replaces the SVG.
  const lit=(now-doorAlarmStarted)%1400<700;
  if(lit!==doorAlarmLit){
    doorAlarmLit=lit;
    doorAlarmScene.toggleAttribute('data-door-alarm-dim',!lit);
    doorAlarmSound?.setLit(lit);
  }
  if(!doorAlarmSound){
    doorAlarmSound=AudioFX.doorAlarm();
    doorAlarmSound?.setLit(lit);
  }
  doorAlarmFrame=requestAnimationFrame(updateDoorAlarm);
}

function syncDoorAlarm(){
  if(!doorAlarmActive()){
    stopDoorAlarm();
  }else if(!doorAlarmFrame){
    doorAlarmStarted=performance.now();
    updateDoorAlarm(doorAlarmStarted);
  }
}
document.addEventListener('visibilitychange',syncDoorAlarm);
window.addEventListener('pagehide',stopDoorAlarm);
window.addEventListener('pageshow',syncDoorAlarm);

function cUpdateCamera(){
  const station=$('scene').querySelector('.rf-station');
  const wholeSide=station?.querySelector('#rfDoorWorld');
  const canZoom=station&&!wholeSide&&!['guide','train_depart'].includes(Cinema.scene);
  const near=canZoom&&Cinema.camera==='close';
  const second=wholeSide&&Cinema.pan===SECOND_CAR_OFFSET;
  const carRange=start=>doorLabel(start)+'–'+doorLabel(start+3);
  const car=wholeSide?1+((activeDoors?.first??1)-1)/4+(second?1:0):0;
  const framing=wholeSide?'第 '+car+' 节 · '+carRange(second?5:1):
    near?'门体近景':station?'站台全景':Cinema.scene==='protect'?'防护现场':'操作特写';
  const text=playerSceneLocation(Cinema.scene)+' · '+framing;
  if(cameraLocation.textContent!==text) cameraLocation.textContent=text;
  cameraToggle.hidden=!(canZoom||wholeSide);
  cameraToggle.querySelector('span').textContent=wholeSide?
    '查看 '+carRange(second?1:5):(near?'切到全景':'切到近景');
  cTransition(wholeSide?'站台门现场 · 整侧':text,near?'near':station?'wide':'control');
  syncDoorAlarm();
}
function cTransition(shot,kind){
 
 const host=$('scene'),wrap=$('sceneWrap'),svg=host.querySelector('svg');if(!svg)return;
 if(Cinema.shot!==shot){
  wrap.querySelectorAll('.c-shot-previous').forEach(el=>el.remove());
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(Cinema.previousMarkup&&!reduce){
   const overlay=document.createElement('div');overlay.className='c-shot-previous';overlay.setAttribute('aria-hidden','true');
   let previous=Cinema.previousMarkup;
   previous=previous.replace(/\bid="([^"]+)"/g,'id="previous-$1"').replace(/url\(#([^)]+)\)/g,'url(#previous-$1)').replace(/\sdata-(action|door|drag)="[^"]*"/g,'');
   overlay.innerHTML=previous;wrap.append(overlay);setTimeout(()=>overlay.remove(),480);
  }
  host.classList.remove('c-shot-arrive');host.dataset.cameraShot=kind;
  if(!reduce){void host.offsetWidth;host.classList.add('c-shot-arrive');}
  Cinema.shot=shot;
 }
 Cinema.previousMarkup=svg.outerHTML;
}
cameraToggle.onclick=()=>{
 if(cameraToggle.hidden) return;
 if($('scene').querySelector('#rfDoorWorld')){
  rfPanTo(Cinema.pan===SECOND_CAR_OFFSET?0:SECOND_CAR_OFFSET,!!NODES[state.current]?.pickDoor);
  return;
 }
 Cinema.camera= Cinema.camera==='close'?'wide':'close';
 const node=NODES[state.current];
 $('scene').innerHTML=sceneFor(Cinema.scene,node);
 bindSceneClicks(node);
};
const cinemaBind=bindSceneClicks;bindSceneClicks=function(node){cinemaBind(node);cUpdateCamera();};
const cinemaRender=render;render=function(){if(Cinema.step!==state.current){Cinema.step=state.current;Cinema.camera='wide';}cinemaRender();document.body.classList.add('cinema-playing');cUpdateCamera();};
// 使用现有命中区域，仅增加按压反馈；不触发额外动作。
document.addEventListener('pointerdown',e=>{const el=e.target.closest('#scene [data-action]');if(!el)return;el.classList.add('c-pressed');setTimeout(()=>el.classList.remove('c-pressed'),220);});
document.querySelector('.start-ver').textContent='1.19.1-preview · 游戏内自动视角';
