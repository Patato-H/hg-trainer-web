/* 钥匙体验层：复用原判分和步骤处理器，不对拖动精度或转动角度计分。 */
const KeyUX={owner:null,step:null,busy:false,phase:'idle',choice:null,generation:0};
function keyUXReset(force=false){
 if(force||KeyUX.owner!==state||KeyUX.step!==state.current){KeyUX.owner=state;KeyUX.step=state.current;KeyUX.busy=false;KeyUX.phase='idle';KeyUX.choice=null;KeyUX.generation++;$('scene').classList.remove('kp-turning');}
}
function keyUXAllowed(node){
 if(!node?.keyFlow||state.failed||state.locked||state.finished)return false;
 if(node.keyFlow.requires&&!state.completed.includes(node.keyFlow.requires))return false;
 if(node.scene==='interlock_panel'&&!state.completed.includes('cancel_stop'))return false;
 return true;
}
function keyUXAngle(id){return ({lcb_auto:0,lcb_manual_open:90,lcb_manual_close:180,lcb_isolate:-90,bypass_auto:0,bypass_on:180,interlock_auto:0,interlock_permit:180,psl_side_close:90,psl_side_open:-90})[id]??0;}
function keyUXGeometry(svg,node){
 const circle=svg.querySelector('.lock-hole circle');
 return {x:circle?+circle.getAttribute('cx'):270,y:circle?+circle.getAttribute('cy'):(node.scene==='psl_key'?280:/lcb/.test(node.scene)?200:210)};
}
const keyUXBox=document.createElement('div');keyUXBox.id='keyExperience';keyUXBox.hidden=true;keyUXBox.innerHTML='<div class="kp-status"><span class="kp-state-icon" aria-hidden="true">◉</span><div><b id="keyStatus" role="status" aria-live="polite"></b><p id="keyHelp"></p></div></div><button type="button" id="insertKeyButton">插入钥匙</button>';$('actions').before(keyUXBox);
function keyUXSync(node=NODES[state.current]){
 keyUXReset();const svg=$('scene').querySelector('svg');
 const present=node?.keyFlow&&(svg?.querySelector('[data-drag="key"],.kp-seated-key')||state.keyInserted);
 const closureRecorded=state.current==='1.4'&&state.completed.includes('lcb_manual_close');
 keyUXBox.hidden=!present||closureRecorded;
 if(keyUXBox.hidden)return;
 const allowed=keyUXAllowed(node),button=$('insertKeyButton');
 let title='钥匙待插入',help='拖到锁孔附近松手，也可点击“插入钥匙”。';
 if(!allowed&&!state.keyInserted){title='钥匙暂不可用';help='先完成本步原有的前置条件。';}
 else if(KeyUX.phase==='inserting'){title='钥匙正在插入';help='吸附对准锁孔后，插入到位。';}
 else if(KeyUX.phase==='turning'){title='钥匙正在转档';help='选定档位：'+KeyUX.choice.label;}
 else if(KeyUX.choice){title='当前档位：'+KeyUX.choice.label;help=state.failed?'请按原流程复盘后重试。':'已保留本次选择，继续完成本步其他操作。';}
 else if(state.keyInserted){title='钥匙已插入到位';help='请选择盘面档位。';}
 $('keyStatus').textContent=title;$('keyHelp').textContent=help;
 button.hidden=!!state.keyInserted||KeyUX.phase==='inserting';button.disabled=!allowed||KeyUX.busy;
 keyUXBox.dataset.phase=KeyUX.phase;
}
$('insertKeyButton').onclick=()=>doKeyInsert(NODES[state.current]);
function keyUXPaint(node=NODES[state.current]){
 keyUXReset();if(!node?.keyFlow||!state.keyInserted)return;
 const svg=$('scene').querySelector('svg');if(!svg)return;
 const options=node.keyFlow.options||[];
 if(!options.some(o=>svg.querySelector('[data-action="'+o.id+'"]')))return;
 if(!svg.querySelector('#kpMetal'))svg.insertAdjacentHTML('afterbegin','<defs><linearGradient id="kpMetal"><stop stop-color="#ebe5c7"/><stop offset=".25" stop-color="#c9aa64"/><stop offset=".6" stop-color="#f2d994"/><stop offset="1" stop-color="#8b774a"/></linearGradient></defs>');
 let key=svg.querySelector('g[id$="Key"]');
 if(!key){key=document.createElementNS('http://www.w3.org/2000/svg','g');key.id='kpInsertedKey';svg.append(key);}
 const p=keyUXGeometry(svg,node);
 key.classList.add('kp-seated-key');key.style.transformOrigin=p.x+'px '+p.y+'px';key.style.transform='rotate('+keyUXAngle(KeyUX.choice?.id)+'deg)';key.setAttribute('pointer-events','none');
 key.innerHTML=`<ellipse cx="${p.x+2}" cy="${p.y+2}" rx="15" ry="12" fill="#06141e" opacity=".5"/><path d="M${p.x-4} ${p.y-25}v27h8v-27z" fill="url(#kpMetal)" stroke="#7a633b" stroke-width="1.3"/><rect x="${p.x-14}" y="${p.y-39}" width="28" height="24" rx="8" fill="url(#kpMetal)" stroke="#8d794e" stroke-width="1.7"/><rect x="${p.x-6}" y="${p.y-32}" width="12" height="9" rx="3" fill="#18333e"/><path d="M${p.x-5} ${p.y-45}l5-7 5 7z" fill="#f3d289"/><path d="M${p.x-10} ${p.y-36}h16" stroke="#fff4ce" stroke-width="1.4" opacity=".65"/>`;
 if(KeyUX.choice)for(const opt of options){const el=svg.querySelector('[data-action="'+opt.id+'"]');if(el)el.classList.toggle('kp-selected',opt.id===KeyUX.choice.id);}
 // 原示意盘的静态“当前：自动位”随真实选择同步，避免转档后仍显示自动。
 if(KeyUX.choice)for(const text of svg.querySelectorAll('text'))if(/^当前[：:]/.test(text.textContent))text.textContent='当前：'+KeyUX.choice.label+'位';
}
const keyUXOriginalInsert=doKeyInsert;
doKeyInsert=function(node){
 keyUXReset();if(KeyUX.busy||state.keyInserted)return;
 if(!keyUXAllowed(node)){toast('先完成本步要求的前置操作');keyUXSync(node);return;}
 const svg=$('scene').querySelector('svg'),key=svg?.querySelector('[data-drag="key"]');if(!svg||!key)return;
 const gen=KeyUX.generation,owner=state,step=state.current,p=keyUXGeometry(svg,node);
 KeyUX.busy=true;KeyUX.phase='inserting';keyUXSync(node);
 const ghost=document.createElementNS('http://www.w3.org/2000/svg','g');ghost.classList.add('kp-ghost');ghost.setAttribute('pointer-events','none');ghost.innerHTML=key.innerHTML;
 const point=svg.createSVGPoint();point.x=0;point.y=0;
 const start=point.matrixTransform(key.getScreenCTM()).matrixTransform(svg.getScreenCTM().inverse());
 ghost.style.transform=`translate(${start.x}px,${start.y}px)`;svg.append(ghost);key.style.opacity='0';
 const lock=svg.querySelector('.lock-hole');lock?.classList.add('kp-near');
 void ghost.getBoundingClientRect();ghost.style.transform=`translate(${p.x}px,${p.y-30}px)`;
 scheduleStep(()=>{
  lock?.classList.remove('kp-near');if(gen!==KeyUX.generation||owner!==state||step!==state.current){ghost.remove();return;}
  AudioFX.click();keyUXOriginalInsert(node);
 },280);
};
// Pointer Events覆盖鼠标与触屏。释放在锁孔附近自动吸附，未命中只回弹。
bindKeyDrag=function(node){
 keyUXReset();const svg=$('scene').querySelector('svg'),key=svg?.querySelector('[data-drag="key"]'),lock=svg?.querySelector('.lock-hole');
 if(!key||!lock){keyUXPaint(node);keyUXSync(node);return;}
 if(key.dataset.polished==='1'){keyUXSync(node);return;}key.dataset.polished='1';
 key.setAttribute('tabindex','0');key.setAttribute('role','button');key.setAttribute('aria-label','拖动或点击钥匙');key.style.touchAction='none';
 key.insertAdjacentHTML('afterbegin','<rect x="-23" y="-21" width="53" height="65" rx="9" fill="transparent" pointer-events="all"/>');
 const hint=svg.querySelector('.key-tray text');if(hint)hint.textContent=keyUXAllowed(node)?'点击或拖动':'暂不可用';
 svg.querySelector('.key-tray')?.classList.toggle('locked',!keyUXAllowed(node));
 const center=keyUXGeometry(svg,node),base=key.getAttribute('transform')||'',gen=KeyUX.generation;
 let drag=null;
 const local=(x,y,element)=>{const p=svg.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(element.getScreenCTM().inverse());};
 key.addEventListener('pointerdown',e=>{
  if(drag||e.button!==0||e.isPrimary===false)return;
  e.preventDefault();e.stopPropagation();if(!keyUXAllowed(node)||KeyUX.busy){if(!keyUXAllowed(node))toast('先完成本步要求的前置操作');return;}
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,at:local(e.clientX,e.clientY,key.parentElement),moved:false};key.classList.add('kp-dragging');key.style.transition='none';try{key.setPointerCapture(e.pointerId);}catch(err){}
 });
 key.addEventListener('pointermove',e=>{
  if(!drag||drag.pointer!==e.pointerId||gen!==KeyUX.generation)return;e.preventDefault();const p=local(e.clientX,e.clientY,key.parentElement),at=local(e.clientX,e.clientY,svg);
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;
  key.setAttribute('transform',base+` translate(${p.x-drag.at.x},${p.y-drag.at.y})`);lock.classList.toggle('kp-near',Math.hypot(at.x-center.x,at.y-center.y)<110);
 });
 const finish=(e,cancelled)=>{
  if(!drag||drag.pointer!==e.pointerId)return;e.preventDefault();e.stopPropagation();const moved=drag.moved;drag=null;key.classList.remove('kp-dragging');lock.classList.remove('kp-near');
  if(gen!==KeyUX.generation)return;const p=cancelled?null:local(e.clientX,e.clientY,svg);
  if(!cancelled&&(!moved||Math.hypot(p.x-center.x,p.y-center.y)<110))doKeyInsert(node);
  else{key.style.transition='transform .24s ease-out';key.setAttribute('transform',base);}
 };
 key.addEventListener('pointerup',e=>finish(e,false));key.addEventListener('pointercancel',e=>finish(e,true));
 key.addEventListener('lostpointercapture',e=>finish(e,true));
 key.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();doKeyInsert(node);}});
 key.addEventListener('contextmenu',e=>e.preventDefault());keyUXSync(node);
};
const keyUXOriginalOptions=renderKeyOptions;
renderKeyOptions=function(node){KeyUX.busy=false;KeyUX.phase=KeyUX.choice?'selected':'seated';keyUXOriginalOptions(node);keyUXPaint(node);keyUXSync(node);};
const keyUXOriginalActions=renderActions;
renderActions=function(node){keyUXOriginalActions(node);keyUXSync(node);};
const keyUXOriginalHandle=handleMulti;
handleMulti=function(act,el){
 keyUXReset();const node=NODES[state.current],opt=node?.keyFlow?.options.find(o=>o.id===act.id);
 if(!opt)return keyUXOriginalHandle(act,el);
 if(state.failed||state.finished||state.locked||KeyUX.busy||state.completed.includes(act.id))return;
 if(!state.keyInserted){toast('请先将钥匙插入锁孔');return;}
 const required=node.correctActions?.find(a=>a.id===act.id),after=act.after||required?.after;
 if((node.keyFlow.requires&&!state.completed.includes(node.keyFlow.requires))||(after&&!state.completed.includes(after)))return keyUXOriginalHandle({...act,after},el);
 if(node.keyFlow.requireCorrectPosition && !required){
  veto(opt);
  return;
 }
 KeyUX.busy=true;KeyUX.phase='turning';KeyUX.choice={id:act.id,label:opt.label||act.label||act.id};
 keyUXPaint(node);$('scene').classList.add('kp-turning');keyUXSync(node);
 const gen=KeyUX.generation,owner=state,step=state.current;
 const replaceScene=opt.nextScene||required?.nextScene;
 const withdraw=()=>{
  const key=$('scene').querySelector('.rf-key-mounted');
  if(!key||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  // 单独移动内层钥匙柄，外层仍指向选定档位。
  const handle=key.querySelector(':scope > g > g');
  if(!handle)return;
  handle.style.transformBox='fill-box';
  handle.style.transformOrigin='center';
  handle.animate?.([{translate:'0 0',scale:'1',opacity:1},
    {translate:'0 13px',scale:'1.15',opacity:0}],{duration:240,fill:'forwards'});
 };
 if(replaceScene&&required)scheduleStep(()=>{
  if(gen===KeyUX.generation&&owner===state&&step===state.current)withdraw();
 },380);
 scheduleStep(()=>{
  if(gen!==KeyUX.generation||owner!==state||step!==state.current)return;
  KeyUX.busy=false;KeyUX.phase='selected';$('scene').classList.remove('kp-turning');
  keyUXOriginalHandle({...act,after},el);keyUXPaint(node);keyUXSync(node);
  if(!replaceScene&&state.locked&&state.completed.includes(act.id))withdraw();
 },replaceScene?650:320);
};
const keyUXOriginalBind=bindSceneClicks;
bindSceneClicks=function(node){
 keyUXOriginalBind(node);const original=$('scene').onclick;
 $('scene').onclick=e=>{const target=e.target.closest('[data-action]'),opt=node.keyFlow?.options.find(o=>o.id===target?.dataset.action);
  if(opt){e.stopPropagation();handleMulti(opt,target);return;}return original(e);
 };keyUXPaint(node);keyUXSync(node);
};
const keyUXOriginalRender=render;
render=function(){keyUXReset(true);keyUXOriginalRender();keyUXPaint();keyUXSync();};
document.querySelector('.start-ver').textContent='1.19.2-preview · 游戏内钥匙操作体验';
