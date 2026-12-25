// 固定门号版本。第五关的场景选择与第八关的灯态互相独立。
const fifthPreference='hg_player_fifth_case';
function savedFifth(){
  try{
    const value=Number(localStorage.getItem(fifthPreference));
    if(Number.isInteger(value)&&value>=0&&value<4)return value;
  }catch{}
  return 0;
}
let practiceFifth=savedFifth();
function fifthIndex(){return branchSettings.fifth??0;}
function hasObstacle(){return fifthIndex()<2;}
function lockLit(){
  if(LEVEL.id==='L5')return fifthIndex()%2===0;
  if(LEVEL.id==='L8')return branchSettings.lamp==='lit';
  return state.current==='3.11b'||!['L1','L2','L3','L4'].includes(LEVEL.id);
}
function fifthName(i=fifthIndex()){
  return '场景'+'一二三四'[i]+' · '+(i<2?'夹人夹物':'间隙探测报警')+' · 锁紧灯'+(i%2?'不亮':'亮');
}
function trainingKey(level){
  if(level.id!=='L5')return level.progKey;
  return level.progKey+'_routes_'+(state.mode==='exam'?'exam':practiceFifth);
}
function mountFifthMenu(){
  const box=document.createElement('fieldset');
  box.id='fifthCases';
  box.hidden=true;
  box.innerHTML='<legend>选择处置场景</legend>'+[0,1,2,3].map(i=>{
    const [num,type,lamp]=fifthName(i).split(' · ');
    return '<label><input type="radio" name="fifth" value="'+i+'"><span>'+num+' · '+type+
      '<small>'+(i>1?'无夹人夹物 · ':'')+lamp+' · '+(i%2?16:14)+' 分</small></span></label>';
  }).join('');
  $('modeGroup').after(box);
  box.addEventListener('change',e=>{
    practiceFifth=Number(e.target.value);
    try{localStorage.setItem(fifthPreference,String(practiceFifth));}catch{}
    branchSettings.fifth=practiceFifth;
    configureCase();refreshResume();refreshPracticeHistory();
  });
}
function syncFifthMenu(){
  const box=$('fifthCases');
  if(!box)return;
  box.hidden=LEVEL.id!=='L5'||state.mode==='exam';
  if(LEVEL.id!=='L5')return;
  for(const input of box.querySelectorAll('input'))input.checked=Number(input.value)===practiceFifth;
  $('chipTotal').textContent=state.mode==='exam'?'随机场景':'满分 '+TOTAL_SCORE;
}
function configureFifth(){
  const lit=lockLit(),pinch=hasObstacle();
  const route=['5.1','5.2','5.3','5.4',pinch?'5.5a':'5.6a',pinch?'5.5b':'5.6b',
    '5.7',lit?'5.8':'5.9','5.10'];
  if(!lit)route.push('5.11');
  const source={...NODES};
  for(const key of Object.keys(NODES))delete NODES[key];
  route.forEach((key,i)=>{
    const node=source[key];
    node.rubric=key.replace(/[ab]$/,'');
    node.next=i+1===route.length?'END':'5.'+(i+2);
    for(const a of node.actions||[])if(a.correct)a.next=node.next;
    NODES['5.'+(i+1)]=node;
  });
  const first=NODES['5.1'];
  first.desc='观察 4A 门及探测报警，判断现场情况并立即赶往现场。';
  first.brief='列车已停站，请观察 4A 门。';
  first.actions[0].label='立即赶往现场';
  const type=pinch?'夹人夹物':'间隙探测报警';
  const other=pinch?'间隙探测报警':'夹人夹物';
  const items=NODES['5.2'].items;
  Object.assign(items[2],{label:'报警类型：'+type,category:'alarm'});
  Object.assign(items[3],{label:pinch?'门体半开、门缝夹物':'门体关闭、现场无夹人夹物',category:'body'});
  Object.assign(items[5],{label:'报警类型：'+other,category:'alarm'});
  Object.assign(items[6],{label:pinch?'门体已关闭、无夹人夹物':'门体半开、门缝夹物',category:'body'});
  if(!pinch)items.splice(2,0,items.splice(5,1)[0]);
  NODES['5.3'].brief='列车停在站台，需立即处置。';
  NODES['5.4'].desc='依次按压一次联动开门和联动关门，观察是否有效。';
  NODES['5.4'].correctActions[1].feedback=pinch?'联动无效，异物仍在门缝中':'联动无效，探测器仍在报警';
  const close=NODES['5.6'];
  close.fatal=true;
  if(pinch){
  }
  const fieldAction=NODES['5.5'].correctActions.find(a=>a.id===(pinch?'lcb_manual_open':'detector_bypass'));
  fieldAction.nextScene=pinch?'l5_stuck':'l5_bypass';
  NODES['5.7'].actions[0].feedback='ASD/EED 关闭且锁紧灯'+(lit?'已亮':'未亮');
  const send=NODES['5.8'];
  if(lit){
    send.dispatchCycle=true;
    send.desc='报行调取消紧停。后续列车乘降完毕、车门及站台门关闭后，确认站台安全，报行调操作发车按钮或由行调远程发车。';
    send.correctActions.splice(1,0,action('confirm','确认站台安全','cancel_stop'));
    send.correctActions[2].after='confirm';
    send.correctActions[2].label='报行调操作发车按钮或由行调远程发车';
    send.correctGroups=send.correctActions.map(a=>[a.id]);
  }else{
    send.desc='确认站台安全，报行调取消紧停，再报行调操作互锁解除配合列车出站。';
    send.brief='列车停在站台，请根据指示灯状态处置。';
    send.correctActions[2].label='报行调操作互锁解除至允许位';
    NODES['5.10'].brief='等待后续列车进站停稳。';
  }
  LEVEL.steps=route.length;
}

// 自动镜头只展示现场。只有真实的人工动作才写入 completed 或得分。
function resumeExchange(node){
  if(!state.started||state.finished||state.locked||!node)return;
  const f=sceneFacts();
  if(node.scene==='train'){
    if(!f.arrived){
      f.interlock='允许';
      stationSequence(node,true,false);
    }else if(state.completed.includes('reset_auto')&&!f.cycleClosed)startExchange(node);
  }else if(node.dispatchCycle&&state.completed.includes('cancel_stop')&&!f.cycleClosed)startExchange(node);
}
function startExchange(node){
  if(state.cycleBusy||sceneFacts().cycleClosed)return;
  stationSequence(node,!!node.dispatchCycle,true);
}
function stationSequence(node,arrival,exchange){
  const owner=state,step=state.current,scene=$('scene'),f=sceneFacts();
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const normal=LEVEL.id==='L6'?[1,2]:[3];
  const panel=label=>{
    $('stepDesc').textContent=label;
    $('actions').textContent=label;
  };
  const later=(ms,fn)=>scheduleStep(()=>{
    if(state===owner&&state.current===step&&state.cycleBusy)fn();
  },ms);
  function finishSequence(){
    if(exchange)f.cycleClosed=true;
    f.arrived=true;
    state.locked=false;
    state.cycleBusy=false;
    saveProgress();
    render();
  }
  function move(open){
    AudioFX.door();
    for(const n of normal){
      const door=scene.querySelector('[data-door="'+(n-1)+'"]');
      if(!door)continue;
      showMovingLamp(door,700);
      for(const leaf of door.querySelectorAll('.rf-leaf')){
        const from=leaf.style.transform;
        leaf.style.transform=open?leaf.dataset.openTransform:'translateX(0px)';
        if(!reduced)leaf.animate?.([{transform:from},{transform:leaf.style.transform}],{duration:680,easing:'ease-in-out'});
      }
    }
    for(const leaf of scene.querySelectorAll('.car-leaf')){
      const from=leaf.style.transform||'translateX(0px)';
      leaf.style.transform='translateX('+(open?leaf.dataset.move:0)+'px)';
      if(!reduced)leaf.animate?.([{transform:from},{transform:leaf.style.transform}],{duration:680,easing:'ease-in-out'});
    }
  }
  function show(open,note){
    panel(note);
    scene.innerHTML=rfStation({cycle:true,near:false,trainPresent:true,boarding:open,
      openDoors:open?normal:[],protectedArea:f.fence,faultSticker:f.faultSticker,note});
  }
  function boarding(){
    show(true,'车门与站台门联动开启，乘客乘降');
    for(const leaf of scene.querySelectorAll('.rf-leaf'))leaf.style.transform='translateX(0px)';
    for(const flow of scene.querySelectorAll('.rf-flow'))flow.style.animationDelay=flow.classList.contains('rf-enter')?'2.95s':'.75s';
    move(true);
    later(5080,()=>{
      panel('乘降完毕，车门与站台门联动关闭');
      scene.querySelectorAll('[data-passage]').forEach(el=>el.remove());
      move(false);
      later(700,()=>{
        show(false,'车门与站台门已关闭');
        later(420,finishSequence);
      });
    });
  }
  state.cycleBusy=true;
  cameraToggle.hidden=true;
  state.locked=true;
  saveProgress();
  if(arrival){
    show(false,'后续列车进站');
    if(!reduced)scene.querySelector('.rf-cabins')?.animate?.([{transform:'translateX(-960px)'},{transform:'translateX(0px)'}],{duration:1450,easing:'ease-out'});
    later(1480,()=>{
      show(false,'后续列车已停稳');
      later(380,exchange?boarding:finishSequence);
    });
  }else boarding();
}

// #6 的第四关曾允许同车厢任选门。旧存档只回退无法按新顺序继续的门组。
function alignSavedStep(p){
  const f=p.sceneFacts;
  if(!f)return;
  if(f.interlock==='自动')f.interlock='禁止';
  if(NODES[p.current]?.scene==='train' && p.completed?.includes('reset_auto')){
    f.arrived=true;
    f.interlock=p.completed.includes('set_permit')?'允许':'禁止';
  }
  if(LEVEL.id!=='L4'||p.fixedDoors)return;
  if(p.current==='4.11'){
    f.fence=false;
    f.picked=[];
    for(const door of Object.values(f.doors))door.protected=false;
  }
  if(!p.current.startsWith('4.12'))return;
  f.fence=true;
  for(const n of REMAINING)f.doors[n]={body:'关闭',protected:true};
  const opened=p.current==='4.12c'?f.nextTrain:f.picked;
  if(!opened?.some((n,i)=>n!==ALTERNATE[i]))return;
  p.current=f.currentStep='4.12b';
  p.completed=[];
  p.transitionPending=false;
  f.picked=[];
  delete f.nextTrain;
  for(const n of ALTERNATE)f.doors[n]={body:'关闭'};
}
