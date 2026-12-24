/* 场景状态、逐门任务与操作反馈。 */
const SIMULATION_VERSION='1.15.0';
function sceneFacts(){
  if(!state.sceneFacts)state.sceneFacts={doors:{},obstacle:LEVEL.id==='L8'||(LEVEL.id==='L5'&&hasObstacle()),debris:LEVEL.id==='L7',tape:false,fence:false,gapBypass:false,interlock:'禁止',trainClear:false,last:''};
  return state.sceneFacts;
}
// 门组操作按步骤记录，切换车厢或恢复进度时不依赖 SVG 中的元素数量。
function platformOrder(task,f=sceneFacts()){
  if(state.current==='4.9b')return f.firstTrain || FIRST_TRAIN;
  if(state.current==='4.12c')return f.nextTrain || ALTERNATE;
  return task.order;
}
function preparePlatformStep(f,step){
  const task=NODES[step]?.pickDoor;
  f.picked=[];
  if(step==='3.11'){
    f.trainClear=true;
    for(const n of REMAINING) f.doors[n]={body:'开启'};
  }
  if(step==='4.7b'){
    // 1A 的 LCB 动作已在 4.7a 完成。
    f.doors[1]={mode:'手动开',body:'开启'};
    f.picked=[1];
  }
  if(step==='4.7c'){
    f.doors[1]??={mode:'手动开',body:'开启'};
    const second=(f.firstTrain || FIRST_TRAIN)[1];
    f.doors[second]={mode:'手动开',body:'卡住'};
  }
  if(step.startsWith('4.12')){
    f.fence=true;
    for(const n of REMAINING)f.doors[n]={body:'关闭',protected:true};
  }
  // 专项重练可直接从子步骤开始，补齐该步骤所需的已开门状态。
  if(remediation && step==='3.9b'){
    for(const n of ALTERNATE) f.doors[n]??={body:'关闭',mode:'手动关'};
  }
  if(remediation && (step==='4.8'||step==='4.9a')){
    for(const n of FIRST_TRAIN) f.doors[n]??={body:'开启',mode:'手动开'};
  }
  if(remediation && task && task.operation==='手动关' && LEVEL.id==='L4'){
    for(const n of platformOrder(task,f)) f.doors[n]??={body:'开启',mode:'手动开'};
  }
}
function doorProgress(node){
  return '已处理 '+sceneFacts().picked.length+' / '+node.pickDoor.need;
}
function handleDoorPick(node,el){
  const f=sceneFacts(),task=node.pickDoor,n=Number(el.dataset.door)+1;
  if(state.locked||f.picked.includes(n)) return;
  const order=platformOrder(task,f);
  const expected=order[f.picked.length];
  if(n!==expected){
    const msg=task.operation+'顺序错误，请核对门号';
    AudioFX.err();toast(msg,'err');
    state.errors++;$('errorVal').textContent=state.errors;
    state.errorLog.push({step:state.current,msg,action:n+'A 门'});
    // 选中同组但次序有误时允许纠正，沿用原有的错门否决范围。
    if(state.mode==='exam'&&node.fatal&&!order.includes(n))finishFailed(msg+'：'+node.title);
    else saveProgress();
    return;
  }
  const focused=el===document.activeElement;
  f.picked.push(n);
  recordSceneAction('pick_door',node,n-1);
  if(task.operation!=='设置防护')AudioFX.door();
  paintSceneFacts();
  const hint=$('pickHint');
  if(hint)hint.textContent=doorProgress(node);
  const done=f.picked.length===task.need;
  const scene=$('scene');
  scene.innerHTML=sceneFor(node.scene,node);
  bindSceneClicks(node);
  const door=scene.querySelector('[data-door="'+(n-1)+'"]');
  // 先播完当前门的动作再移到下一节，避免连点原位置时点到另一扇门。
  const count=f.picked.length;
  if(n<=4&&order[count]>4){
    rfPanTo(0,true);
    const duration=task.operation==='设置防护'?730:task.operation==='手动拉合'?460:380;
    scheduleStep(()=>{
      if(f===state.sceneFacts&&f.picked.length===count&&Cinema.pan===0)rfPanTo(SECOND_CAR_OFFSET);
    },duration);
  }
  if(task.operation==='设置防护'){
    scene.querySelector('[data-guard-fence="'+n+'"]')?.animate?.([{opacity:0,transform:'translateY(32px)'},{opacity:1,transform:'none'}],{duration:360});
    scene.querySelector('[data-guard-sticker="'+n+'"]')?.animate?.([{opacity:0},{opacity:1}],{duration:300,delay:280,fill:'both'});
  }else if(f.doors[n].body!=='卡住'){
    animateSlidingDoor(door,task.operation==='手动开',task.operation==='手动拉合'?440:320);
  }
  if(focused&&!done){
    const next=order[f.picked.length]-1;
    scene.querySelector('[data-door="'+next+'"]')?.focus({preventScroll:true});
  }
  if(done){
    if(state.current==='4.7b')f.firstTrain=[...f.picked];
    if(state.current==='4.12b')f.nextTrain=[...f.picked].sort((a,b)=>a-b);
    state.locked=true;
    addScore(node.score);AudioFX.ok();toast(task.doneMsg,'ok');
    flashScene('greencheck');
    if(state.current==='4.12b'||state.current==='4.11'){
      saveProgress();
      scheduleStep(()=>zoomAndNext(node.next),state.current==='4.12b'?4700:740);
    }else zoomAndNext(node.next);
  }else{
    saveProgress();
    toast(doorProgress(node),'ok');
  }
}
// 黄闪仅在门体运动期间覆盖静态灯态。切换场景后只清理原节点。
function showMovingLamp(door,duration){
  const lamp=door?.querySelector('[data-lamp]');
  if(!lamp)return;
  const label=lamp.getAttribute('aria-label');
  lamp.setAttribute('aria-label',(Number(door.dataset.door)+1)+'A 门头灯黄色闪烁');
  lamp.classList.add('rf-moving');
  setTimeout(()=>{
    lamp.classList.remove('rf-moving');
    lamp.setAttribute('aria-label',label);
  },duration);
}
function animateSlidingDoor(door,opening,duration){
  if(!door||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  showMovingLamp(door,duration);
  for(const leaf of door.querySelectorAll('.rf-leaf')){
    const from=opening?'translateX(0px)':leaf.dataset.openTransform;
    leaf.animate?.([{transform:from},{transform:leaf.style.transform}],{duration,easing:'ease-in-out'});
  }
}
function recordSceneAction(id,node,doorIndex){
  const f=sceneFacts(),step=state.current;
  let targets=[4];
  if(step==='4.7a')targets=[1];
  if(step==='4.7c')targets=[(f.firstTrain || FIRST_TRAIN)[1]];
  if(step==='7.4a'||step==='7.4b'||step==='7.9')targets=[3,5];if(step==='6.5b')targets=[1];
  if(doorIndex!=null)targets=[doorIndex+1];
  const setDoor=patch=>targets.forEach(d=>f.doors[d]={...(f.doors[d]||{}),...patch});
  if(id==='lcb_manual_open')setDoor({body:'开启',mode:'手动开'});
  if(id==='t_open')setDoor({body:'开启'});
  if(id==='lcb_manual_close')setDoor({body:'关闭',mode:'手动关'});
  if(id==='t_close')setDoor({body:'关闭'});
  if(id==='pick_door'){
    const op=node.pickDoor.operation;
    if(op==='设置防护'){f.fence=true;setDoor({body:'关闭',protected:true});}
    else if(op==='手动拉合')setDoor({body:'关闭',method:op});
    else if(op==='手动关')setDoor({body:'关闭',mode:op,method:null});
    else setDoor({body:step==='4.7b'?'卡住':'开启',mode:op,method:null});
  }
  if(step==='4.7c'&&id==='tkey')setDoor({body:'开启',method:'T型钥匙'});
  if(id==='take_out'||id==='t_remove')f.obstacle=false;
  if(id==='pick_debris')f.debris=false;
  if(id==='tape_v')f.tape=true;
  if(id==='bypass_on'){
    setDoor({bypass:true});
  }
  if(id==='detector_bypass')f.gapBypass=true;
  if(id==='restore_manual')setDoor({mode:'自动'});
  if(id==='restore_bypass')setDoor(step==='7.9'?{bypass:false,body:'关闭'}:{bypass:false});
  if(id==='interlock_permit'||id==='set_permit')f.interlock='允许';
  if(id==='reset_auto')f.interlock='禁止';
  if(id==='train_depart'||id==='depart_clear'||id==='report_clear')f.trainClear=true;
  if(id==='fence'||id==='arrange')f.fence=true;
  f.last=id;
}
const simulationFresh=freshState;
freshState=function(...args){const s=simulationFresh(...args);s.sceneFacts=null;return s;};
const simulationScene=sceneFor;
sceneFor=function(name,node){
  const f=sceneFacts();
  if(LEVEL.id==='L8'&&/^in_/.test(name)){
    const closed=f.doors[4]?.body==='关闭';
    const note=f.fence?'已设置防护':closed?'4A门已拉合，继续核对联锁条件':f.obstacle?'4A门半开，异物尚未移除':'异物已移除，门尚待拉合';
    let svg=ingressScene({closed,gap:f.obstacle,fenced:f.fence,note});
    // 异物移除不等于探测报警复位，分别显示已观测到的事实。
    svg=svg.replace(f.obstacle?'报警 · 门缝有异物':'正常',f.gapBypass?'旁路位':f.obstacle?'报警 · 门缝有异物':'异物已除 · 报警待核对');
    if(f.trainClear)svg=svg.replace('列车在站台中部紧急制动停车','列车已出清站台');
    return svg;
  }
  if(LEVEL.id==='L7'&&/^br_(broken|clean|taped|fenced)$/.test(name)){
    const kind=f.tape?'taped':f.debris?'broken':'clean';
    let svg=brokenScene({state:kind,note:f.debris?'轨面碎片尚未清理':f.tape?'轨面已清理，玻璃已加固':'轨面碎片已清理'});
    if(f.fence)svg=svg.replace('</svg>','<g aria-label="U形围蔽已到位"><path d="M130 270 L130 310 L215 310 L215 270" stroke="#fbbf24" stroke-width="6" fill="none"/><text x="270" y="330" text-anchor="middle" fill="#86efac" font-size="12">围蔽已设置，核对专人监护</text></g></svg>');
    return svg;
  }
  return simulationScene(name,node);
};
function paintSceneFacts(){
  const f=sceneFacts();let box=$('sceneFacts');
  if(state.current==='8.11b'&&state.completed.includes('depart_clear')){
    $('stepDesc').textContent=state.completed.includes('report_dispatch')?'列车已出清，已汇报行调。':'列车已出清，等待向行调汇报。';
  }
  if(!box){box=document.createElement('div');box.id='sceneFacts';box.setAttribute('aria-live','polite');$('stepDesc').after(box);}
  const doors=Object.entries(f.doors).map(([door,s])=>door+'A：'+[s.body,s.bypass?'站台门旁路':s.bypass===false?'旁路已恢复':'',s.mode,s.method,s.protected?'已防护':''].filter(Boolean).join(' / '));
  const facts=[...doors];
  if(LEVEL.id==='L5' && state.current!=='5.1' && state.current!=='5.2')facts.push(hasObstacle()?'异物：'+(f.obstacle?'尚未移除':'已移除'):'现场无夹人夹物');
  if(LEVEL.id==='L8'){
    if(!f.obstacle)facts.push('间隙异物已移除');
    else if(f.doors[4]?.body==='开启')facts.push('间隙有异物');
  }
  if(LEVEL.id==='L8'||(LEVEL.id==='L5'&&!hasObstacle()&&Number(state.current.slice(2))>2))facts.push('4A 门雷达：'+(f.gapBypass?'旁路位':LEVEL.id==='L8'?'报警中':'报警状态待核对'));
  if(LEVEL.id==='L7')facts.push('轨面碎片：'+(f.debris?'尚未清理':'已清理'),'玻璃加固：'+(f.tape?'已完成':'未完成'));
  if(f.fence)facts.push('防护：已设置');if(f.trainClear)facts.push('列车：已出清');
  if(f.interlock==='允许'||NODES[state.current]?.scene==='train')facts.push('互锁解除：'+f.interlock);
  box.hidden=facts.length===0;box.textContent='现场记录 · '+facts.join(' · ');
}
function refreshObservableScene(restoring=false){
  const node=NODES[state.current];if(!node)return;
  if((LEVEL.id==='L8'&&/^in_/.test(node.scene))||(LEVEL.id==='L7'&&/^br_(broken|clean|taped|fenced)$/.test(node.scene))||(restoring&&LEVEL.id==='L1'&&node.scene==='guide')){
    $('scene').innerHTML=sceneFor(node.scene,node);bindSceneClicks(node);bindKeyDrag(node);
  }
  paintSceneFacts();
}
const simulationHandle=handleMulti;
handleMulti=function(act,el){
  const step=state.current,node=NODES[step],before=state.completed.includes(act.id);
  const out=simulationHandle(act,el);
  if(state.current===step&&!before&&state.completed.includes(act.id)){
    recordSceneAction(act.id,node);
    // 钥匙档位只携带选项。先记录门体和雷达状态，再按步骤定义切回现场。
    if(step==='5.5'){
      const nextScene=node.correctActions.find(a=>a.id===act.id)?.nextScene;
      if(nextScene){
        state.keyInserted=false;
        $('scene').innerHTML=sceneFor(nextScene,node);
        bindSceneClicks(node);
        if(act.id==='lcb_manual_open'){
          AudioFX.door();
          animateSlidingDoor($('scene').querySelector('[data-door="3"]'),true,680);
        }
      }
    }
    refreshObservableScene();
    if(act.id==='reset_auto'||(node.dispatchCycle&&act.id==='cancel_stop'))startExchange(node);
    if(step==='7.9'&&act.id==='restore_bypass'){
      AudioFX.door();
      for(const n of [3,5])animateSlidingDoor($('scene').querySelector('[data-door="'+(n-1)+'"]'),false,680);
    }else if(step==='1.4'&&act.id==='lcb_manual_close'){
      animateSlidingDoor($('scene').querySelector('[data-door="3"]'),false,680);
    }
  }
  return out;
};
// 单动作与逐门场景仍走原处理器，仅在原处理器确认成功后更新可观察状态。
const simulationBind=bindSceneClicks;
bindSceneClicks=function(node){
  simulationBind(node);const scene=$('scene'),handler=scene.onclick;
  scene.onclick=e=>{
    const el=e.target.closest('[data-action]'),id=el?.dataset.action;
    const door=e.target.closest('[data-door]');
    const completed=[...state.completed],errors=state.errors;
    handler(e);
    if(state.errors===errors&&id&&id!=='pick_door'&&!node.correctActions&&!completed.includes(id)&&state.completed.includes(id)){
      recordSceneAction(id,node,door?Number(door.dataset.door):undefined);paintSceneFacts();
    }
  };
};
function simulationActionLabel(act, target){
  if(act.label)return act.label;
  const svg=target||$('scene').querySelector('[data-action="'+act.id+'"]');
  return svg?.getAttribute('aria-label')||svg?.textContent.trim()||({
    ibp_stop:'紧急停车',ibp_cancel:'取消紧停',cancel_stop:'取消紧停',interlock_key_entry:'互锁解除钥匙孔',
    psl_open:'联动开门',psl_close:'联动关门',psl_reset:'复位按钮',light_reset:'复位指示灯',
    reset_door:'复位站台门',hurry:'催促上车',ibp_light:'紧停指示灯',glass_push:'推碰破裂玻璃',
    observe_lock:'观察关闭且锁紧灯',check_gap:'查看间隙探测报警',ibp_side_open:'整侧开门',ibp_side_close:'整侧关门',
    detector_bypass:'操作探测器旁路',report:'向车控室汇报',report_dispatch:'向行调汇报',
    guide:'现场引导乘客',gesture:'做引导动作'
  }[act.id])||'';
}
// 小屏下使用与盘面相同的按钮和点击处理。独立练习和考核不单列正确答案。
function mirrorPanelActions(node,wrap){
  if(!node.sceneOnly||(!independentPractice()&&state.mode!=='exam'))return false;
  const ids={
    psl:['psl_open','psl_close'],ibp:['ibp_cancel','ibp_stop'],
    interlock_panel:['confirm','cancel_stop'],train:['reset_auto','set_permit']
  }[node.scene];
  if(!ids)return false;
  const controls=ids.map(id=>$('scene').querySelector('[data-action="'+id+'"]'));
  if(controls.some(el=>!el))return false;
  for(const b of wrap.querySelectorAll('[data-operation]')){
    if(ids.includes(b.dataset.operation))b.remove();
  }
  const anchor=wrap.querySelector('.multi-hint,.hint');
  for(const [i,el] of controls.entries()){
    const id=ids[i],button=document.createElement('button');
    button.className='action-btn';
    button.textContent=el.getAttribute('aria-label')||simulationActionLabel({id},el);
    button.disabled=state.completed.includes(id);
    button.onclick=()=>{
      if(state.locked||state.failed||state.finished)return;
      $('scene').querySelector('[data-action="'+id+'"]')?.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
    };
    wrap.insertBefore(button,anchor);
  }
  return true;
}
const simulationActions=renderActions;
renderActions=function(node){
  simulationActions(node);if(node.type==='report')return;
  const wrap=$('actions'),existing=new Set([...wrap.querySelectorAll('button')].map(b=>b.textContent.trim()));
  // 原有文字按钮与SVG操作共用同一份状态记录。
  if(node.actions)for(const b of wrap.querySelectorAll('button')){
    const act=node.actions.find(a=>a.label&&a.label===b.textContent.trim());if(!act?.correct)continue;
    const handler=b.onclick;b.onclick=()=>{const locked=state.locked;handler();if(!locked&&state.locked&&!state.failed){recordSceneAction(act.id,node);refreshObservableScene();}};
  }
  if(mirrorPanelActions(node,wrap)||!independentPractice())return;
  const candidates=[...(node.wrongActions||[]),...(node.actions||[]),...(node.correctActions||[])];
  const ids=new Set();
  for(const act of candidates){
    if(ids.has(act.id)||state.completed.includes(act.id))continue;ids.add(act.id);
    // 钥匙档位仍需先插入钥匙，避免新增按钮绕过物理交互或授权。
    if(node.keyFlow?.options.some(o=>o.id===act.id)||['report','report_dispatch'].includes(act.id))continue;
    const label=simulationActionLabel(act);if(!label||existing.has(label))continue;existing.add(label);
    const b=document.createElement('button');b.className='action-btn';b.textContent=label;
    b.onclick=()=>{
      if(state.locked||state.finished||state.failed)return;
      if(node.actions){const target=$('scene').querySelector('[data-action="'+act.id+'"]');if(target){target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}else if(act.correct){state.completed.push(act.id);state.locked=true;recordSceneAction(act.id,node);addScore(node.score);zoomAndNext(act.next);}else veto(act);}
      else if((node.wrongActions||[]).some(a=>a.id===act.id))veto(act);
      else handleMulti(act);
    };wrap.append(b);
  }
};
const simulationRender=render;
render=function(){
  const f=sceneFacts();
  if(f.currentStep!==state.current){
    f.currentStep=state.current;
    if(['L3','L4'].includes(LEVEL.id))preparePlatformStep(f,state.current);
    if(['1.9','1.10','2.10','4.12a','5.9','5.11','6.5a','6.9'].includes(state.current))f.trainClear=false;
  }
  simulationRender();paintSceneFacts();
  resumeExchange(NODES[state.current]);
};
const simulationProtect=checkProtect;
checkProtect=function(){
  const before=state.protectDone;
  simulationProtect();
  if(!before&&state.protectDone){
    const facts=sceneFacts();
    facts.fence=true;
    if(LEVEL.id==='L3'||LEVEL.id==='L4'){
      for(const n of CAR_DOORS.flat()){
        const door=facts.doors[n]??={body:LEVEL.id==='L4'?'关闭':'开启'};
        door.protected=LEVEL.id==='L4'||door.mode==='手动关'||door.body!=='关闭';
      }
    }
    if(LEVEL.id==='L1') facts.faultSticker=state.stickerDone;
    paintSceneFacts();
  }
};
const simulationResume=resumeGame;
resumeGame=function(){simulationResume();if(state.started)refreshObservableScene(true);};
document.querySelector('.start-ver').textContent=SIMULATION_VERSION+' · 学习与考核整合版';
