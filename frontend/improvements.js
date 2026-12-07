/* 评估表 1.0 对齐；第一关 17 分为作者设定，保留。 */
const RULESET_VERSION='1.12.0-review';
const baseCases={L5:JSON.stringify(NODES_L5),L6:JSON.stringify(NODES_L6),L8:JSON.stringify(NODES_L8)};
const rubricTotals={L1:17,L2:17,L3:25,L4:25,L5:21,L6:14,L7:17,L8:19};
const action=(id,label,after)=>({id,label,feedback:label+'，已确认',...(after?{after}:{})});
const addMulti=(node,acts)=>{node.correctActions=acts; delete node.actions; node.correctGroups=acts.map(a=>[a.id]);};
const branchSettings={lamp:'dark',train:'absent'};
let excludedSteps=[];
function configureCase(){
  const lv=LEVEL.id;
  if(baseCases[lv]){
    const restored=JSON.parse(baseCases[lv]);
    Object.keys(NODES).forEach(k=>delete NODES[k]); Object.assign(NODES,restored);
  }
  excludedSteps=[];
  if(lv==='L5'){
    const lit=branchSettings.lamp==='lit';
    NODES['5.7'].actions[0].next=lit?'5.8':'5.9';
    NODES['5.7'].actions[0].feedback=lit?'关闭且锁紧灯已亮，按亮灯分支处置':'关闭且锁紧灯仍不亮，按不亮灯分支处置';
    NODES['5.8'].next='5.10';
    NODES['5.9'].desc='关闭且锁紧灯仍不亮：确认站台安全，报行调取消紧停，再操作互锁解除配合列车出站。';
    NODES['5.10'].next=lit?'END':'5.11';
    excludedSteps=lit?['5.9','5.11']:['5.8'];
    NODES['5.2'].items.find(i=>i.id==='pinch').label='门体半开、门缝夹物';
    ['5.5b','5.6b'].forEach(id=>NODES[id].fatal=true);
  }
  if(lv==='L6'){
    const has=branchSettings.train==='present';
    const n=NODES['6.3']; n.desc='根据画面判断站台有无列车，选择对应处置。';
    n.actions.forEach(a=>{a.correct=has?a.id==='has_train':a.id==='no_train';});
    const a=n.actions.find(a=>a.id==='has_train'); a.next='6.5a'; a.label='判断站台有列车，按有车流程处置'; a.feedback='站台有车，转相邻滑动门旁路';
    if(has) excludedSteps=['6.4'];
    NODES['6.8'].desc+='围蔽后必须确认专人引导到位。';
    NODES['6.8'].requiresMonitor=true;
    NODES['6.2'].items.filter(i=>['safe','support'].includes(i.id)).forEach(i=>i.optional=true);
  }
  if(lv==='L8'){
    const lit=branchSettings.lamp==='lit';
    NODES['8.9'].actions[0].feedback=lit?'关闭且锁紧灯已亮，无需执行不亮灯条件下的站台门旁路':'关闭且锁紧灯仍不亮，需报行调授权并操作站台门旁路';
    NODES['8.9'].actions[0].next=lit?'8.11':'8.10';
    if(lit) excludedSteps=['8.10'];
    NODES['8.4'].correctActions[1].label='确认门体未脱出、无人夹伤，核实异物是否影响行车及人身安全';
    NODES['8.4'].correctActions[1].feedback='无人夹伤、门体未脱出；门缝异物已定位，尚未移除，后续继续处置';
    NODES['8.4'].desc='按门头灯定位现场，核实门体、伤情及异物影响。发现影响安全的情况必须继续处置，不能确认成“无人无物”。';
    const n=NODES['8.10']; n.title='站台门旁路';n.scene='bypass_key';n.sceneOnly=true;
    n.desc='锁紧灯仍不亮，先报行调取得授权，再将 4A 站台门打至旁路位。间隙旁路与站台门旁路是不同操作。';
    n.keyFlow={requires:'report_dispatch',afterInsertScene:'bypass_select',options:[{id:'bypass_on',label:'旁路',correct:true,after:'report_dispatch',feedback:'4A 站台门已旁路'},{id:'bypass_auto',label:'自动',correct:false}]};
    addMulti(n,[{id:'report_dispatch',label:'报行调取得站台门旁路授权',feedback:'行调已授权，可以操作4A站台门旁路'},action('bypass_on','将4A站台门打至旁路','report_dispatch')]);
    NODES['8.11'].correctActions[0].label='与值班站长确认现场安全';
    NODES['8.11'].desc='与值班站长确认现场安全，操作互锁解除；列车出清后汇报行调。';
    NODES['8.11'].next='8.11b';
    NODES['8.11b']={type:'scene',title:'列车出清与汇报',scene:'train_depart',score:0,fatal:true,limit:40,desc:'确认列车已经出清站台，再向行调汇报。',brief:'列车正在出站。',correctActions:[action('depart_clear','确认列车已出清'),action('report_dispatch','向行调汇报列车已出清','depart_clear')],next:'8.12'};
    // 保留原项2分，在完整完成出清汇报后给分。
    NODES['8.11'].score=0; NODES['8.11b'].score=2;
  }
  if(LEVEL.id!=='L1') LEVEL.manual=Object.entries(NODES).filter(([id])=>!excludedSteps.includes(id)).map(([id,n])=>id+' '+(n.desc||n.title));
  for(const id of ['3.9b','3.9c','4.7b','4.7c','4.9b','4.9c','7.8b']){
    const n=NODES[id];if(n)n.fatal=true;
  }
  const excluded=excludedSteps.reduce((s,id)=>s+(NODES[id]?.score||0),0);
  LEVEL.total=rubricTotals[lv]-excluded; TOTAL_SCORE=LEVEL.total;
  const total=$('totalVal');if(total)total.textContent=fmt(TOTAL_SCORE);
  if($('chipTotal'))$('chipTotal').textContent='满分 '+fmt(TOTAL_SCORE)+(excluded?' · 条件分支':'');
  const hasCase=['L5','L6','L8'].includes(lv);
  if($('caseOptionsButton')){$('caseOptionsButton').hidden=!hasCase;if(!hasCase){const panel=$('caseOptions');if(panel)panel.hidden=true;$('caseOptionsButton').setAttribute('aria-expanded','false');}}
  if($('lampCase'))$('lampCase').hidden=!['L5','L8'].includes(lv);
  if($('trainCase'))$('trainCase').hidden=lv!=='L6';
  if($('caseNote'))$('caseNote').textContent=excluded?'原表总配分 '+rubricTotals[lv]+'；本场景不适用 '+excluded+' 分，按适用项计分，不自动赠分。':'按本场景实际发生的条件处置。';
}

// 单门旁路保留“可先操作后汇报”，仍须完成汇报才能离开本步；第一关总分不变。
for(const node of [NODES_L1['1.6'],NODES_L2['2.7']]){
  delete node.keyFlow.requires;
  node.keyFlow.options.forEach(o=>delete o.after);
  node.desc='锁紧灯不亮，报行调并将4A站台门旁路；按评估表允许先操作后汇报，本步两项都要完成。';
}
NODES_L2['2.7'].desc='锁紧灯不亮，报行调并将4A站台门旁路；按评估表允许先操作后汇报，本步两项都要完成。';

// 第三关末步恢复为手动拉合与观察锁紧灯。
Object.assign(NODES_L3['3.11'],{scene:'l3_pick_all_close',score:2,pickDoor:{need:12,doneMsg:'打开的站台门已逐扇手动拉合'},next:'3.11b'});
delete NODES_L3['3.11'].correctActions;delete NODES_L3['3.11'].correctGroups;
NODES_L3['3.11b']={type:'scene',title:'后续列车锁紧确认',scene:'locklight',score:1,limit:25,desc:'逐扇拉合后，观察并确认ASD/EED关闭且锁紧灯亮。',brief:'站台门已手动拉合，需观察指示灯。',actions:[{id:'observe_lock',label:'确认关闭且锁紧灯亮',correct:true,next:'END',feedback:'已确认关闭且锁紧灯亮'}]};
SVG.l3_pick_all_close=failCloseScene({pick:true});
SVG.l4_one_open=failOpen12Scene({openIdx:[1],note:'2A 门已通过LCB手动打开'});
NODES_L3['3.7'].actions[0].feedback='已确认间隙探测报警。第5关可练习完整处置。';
NODES_L3['3.7'].desc+='本关将关联报警处置作摘要演示；完整操作可在第5关练习。';

// 第四关初次LCB操作用于2A，后续六扇门与关门集合一致。
NODES_L4['4.7a'].desc='在2A门处使用LCB钥匙打至手动开；随后逐节车辆确认至少有一道门可乘降。';
NODES_L4['4.7b'].desc='确认每节车辆至少一道门：依次确认2A、4A、6A、8A、10A、12A；2A已执行LCB，4A如仍无效，下一步用T型钥匙处理。';
NODES_L4['4.7c'].desc='4A门经LCB操作仍未打开，使用T型钥匙手动拉开，完成本节车辆乘降通道。';

// 第七关从门框起粘，不再把门框作为最后才做的工序。
const tape=NODES_L7['7.7'];
addMulti(tape,[action('tape_frame','从金属门框处起粘'),action('tape_h','先横向粘满整扇门','tape_frame'),action('tape_v','再竖向粘满并压紧','tape_h')]);
NODES_L7['7.2'].items.find(i=>i.id==='support').optional=true;
NODES_L7['7.2'].items.find(i=>i.id==='traffic').label='碎片落在轨面，需停车并申请清理后确认行车安全';
NODES_L7['7.8'].score=0;NODES_L7['7.8b'].score=1;
NODES_L4['4.2'].items.find(i=>i.id==='pinch').optional=true;

const originalSetLevel=setLevel;
setLevel=function(id){originalSetLevel(id);configureCase();refreshResume();};
const originalStart=startGame;
startGame=async function(btn){configureCase();return originalStart(btn);};

function scenarioSummary(){
  const excluded=excludedSteps.length?' · 不适用：'+excludedSteps.join('、'):'';
  return '评估表总配分 '+rubricTotals[LEVEL.id]+' · 本场景满分 '+TOTAL_SCORE+excluded;
}
function sceneFor(name,node=NODES[state.current]){
  let svg=SVG[name]||'';
  const id=state.current;
  if(name==='locklight'){
    const lit=(LEVEL.id==='L5'||LEVEL.id==='L8')?branchSettings.lamp==='lit':id==='3.11b'||!['L1','L2','L3'].includes(LEVEL.id);
    svg=svg.replace('cx="206" cy="200" r="18" fill="#3b4459"',`cx="206" cy="200" r="18" fill="${lit?'#34d399':'#3b4459'}"`);
  }
  if(['lcb_key','lcb_select'].includes(name)){
    const door=id==='4.7a'?'2A门':id==='7.4a'?'3A、5A门（逐门模拟）':'4A门';
    svg=svg.replaceAll('4A门',door);
  }
  if(['br_bypass_key','br_bypass_select'].includes(name)){
    const label=id==='8.8'?'间隙探测旁路 · 4A门':id==='7.8b'?'站台门旁路开关 · 4A门':'站台门旁路开关 · 3A、5A滑动门（逐门模拟）';
    svg=svg.replace(/站台门旁路开关 · [^<]+/,label);
  }
  if(LEVEL.id==='L6'&&['ed_open','ed_open2','ed_train'].includes(name)){
    svg=emergencyDoorScene({train:name==='ed_train'||branchSettings.train==='present',note:name==='ed_train'?'列车已停稳 · 应急门仍敞开':'应急门敞开，无法关闭'});
  }
  if(id==='8.11'&&name==='interlock_panel')svg=svg.replaceAll('与车控室确认现场安全','与值班站长确认现场安全');
  return svg;
}

function addLearningStatus(){
  let box=$('learningStatus');
  if(!box){box=document.createElement('div');box.id='learningStatus';$('stepDesc').after(box);}
  const n=NODES[state.current];
  const location=playerSceneLocation(n.scene);
  box.textContent=location+' · '+scenarioSummary()+(state.token==='local'?' · 本地演练，成绩不上传':'');
}

// 汇报每项0.5分、配分封顶；可选扩展内容不作为漏报扣分项。
renderReport=function(node,wrap){
  const grid=document.createElement('div');grid.className='report-grid';
  node.items.forEach(item=>{const label=document.createElement('label');label.className='report-item';
    const input=document.createElement('input');input.type='checkbox';input.value=item.id;
    label.append(input,document.createTextNode(' '+item.label+(item.optional?'（拓展）':'')));grid.append(label);});
  wrap.append(grid);const submit=document.createElement('button');submit.className='action-btn';submit.textContent='提交汇报';
  submit.onclick=()=>{
    if(state.locked)return;
    const selected=[...wrap.querySelectorAll('input:checked')].map(e=>e.value);
    const required=node.items.filter(i=>i.ok&&!i.optional);
    const missed=required.filter(i=>!selected.includes(i.id));
    const wrong=node.items.filter(i=>!i.ok&&selected.includes(i.id));
    const points=Math.min(node.score,(required.length-missed.length)*0.5);
    if(state.mode==='practice'&&(missed.length||wrong.length)){
      state.errors++;$('errorVal').textContent=state.errors;
      const msg=[missed.length?'漏报：'+missed.map(i=>i.label).join('、'):'',wrong.length?'不符合现场：'+wrong.map(i=>i.label).join('、'):''].filter(Boolean).join('；');
      state.errorLog.push({step:state.current,msg});
      showModal('<div class="modal"><h2>核对现场后再汇报</h2><p>'+esc(msg)+'</p><p>练习可重试；考核按正确汇报项每项0.5分、最高本项配分计分。错误陈述另记失误。</p><button onclick="retryStep()">重做汇报</button></div>');return;
    }
    state.locked=true;submit.disabled=true;
    if(missed.length||wrong.length){state.errors++;$('errorVal').textContent=state.errors;state.errorLog.push({step:state.current,msg:'汇报缺漏：'+missed.map(i=>i.label).join('、')+'；不符合现场：'+wrong.map(i=>i.label).join('、')});}
    addScore(points);toast('汇报得分 '+fmt(points)+' / '+node.score,'ok');
    scheduleStep(()=>goTo(node.next),650);
  };wrap.append(submit);addHintButton(wrap,node);
};

// 所有延时动作绑定局次与步骤，重试、超时、重开后不会串到下一步。
let stepEpoch=0;
function scheduleStep(fn,ms){const epoch=stepEpoch;setTimeout(()=>{if(epoch===stepEpoch&&!state.finished)fn();},ms);}
const originalRender=render;
render=function(){stepEpoch++;originalRender();addLearningStatus();};
const originalHandleMulti=handleMulti;
handleMulti=function(act,el){
  if(state.failed||state.locked||state.finished)return;
  if(act.id==='t_remove'){
    $('scene').innerHTML=ingressScene({gap:false,note:'异物已移除，待手动拉合；探测报警仍需确认'});
    bindSceneClicks(NODES[state.current]);
  }
  originalHandleMulti(act,el);
  if(state.completed.includes(act.id)){
    const st=$('learningStatus');if(st)st.textContent=act.feedback+' · '+scenarioSummary();
  }
};

const originalRenderActions=renderActions;
renderActions=function(node){
  originalRenderActions(node);
  if(node.requiresMonitor){const b=document.createElement('button');b.className='action-btn';b.textContent=state.monitorDone?'专人引导已到位':'确认专人引导到位';b.disabled=!!state.monitorDone;b.onclick=()=>{state.monitorDone=true;checkProtect();renderActions(node);};$('actions').append(b);}
};

const originalReview=stepReview;
stepReview=function(){return originalReview().filter(r=>!excludedSteps.includes(r.id)).map(r=>{if(r.score===0&&r.e===0){r.txt='流程确认项';r.oneShot=true;}return r;});};

// 新版本进度与旧版隔离，避免旧节点与新流程混用。
Object.values(LEVELS).forEach(lv=>lv.progKey+='_aligned_v1');
const originalResume=resumeGame;
resumeGame=function(){let p;try{p=JSON.parse(localStorage.getItem(PROG_KEY)||'null');}catch(e){return;}if(!p||p.ruleset!==RULESET_VERSION)return;
  const typed=($('empInput').value||'').trim();if(typed&&typed!==p.empNo){$('loginTip').textContent='请使用存档工号 '+p.empNo+' 继续';return;}
  Object.assign(branchSettings,p.scenario);
  syncCaseChoices();
  configureCase();
  if(!NODES[p.current]){$('loginTip').textContent='无法定位存档步骤，请选择新一局。';return;}
  originalResume();
  state.levelLeft=p.levelLeft??LEVEL.timeLimit;state.stepDeadline=state.mode==='exam'?Date.now()+(p.stepLeft??25)*1000:0;
  // 当前步骤从该步起点恢复，计时不重置，得分由scoreLog防重。
  updateLeft();tickLevelDisplay();
};
function tickLevelDisplay(){if(state.mode==='exam')$('chipTime').textContent='剩余 '+mmss(state.levelLeft);}
tickLevelClock=function(){
  const now=Date.now(),last=state.clockLast||now;state.clockLast=now;
  if(!state.started||state.finished||state.paused||state.mode!=='exam')return;
  if(state.levelLeft==null)state.levelLeft=LEVEL.timeLimit||0;
  state.levelLeft=Math.max(0,state.levelLeft-Math.max(0,now-last)/1000);tickLevelDisplay();
  if(state.levelLeft<=0)finishFailed('本次训练限时已到；此限时为游戏设置');
};
const originalGoTo=goTo;
goTo=function(id){stepEpoch++;state.monitorDone=false;originalGoTo(id);if(state.started&&!state.finished)saveProgress();};
const originalRetryStep=retryStep;
retryStep=function(){state.monitorDone=false;originalRetryStep();};
const originalCloseManual=closeManual;
closeManual=function(){const paused=state.pausedAt?Date.now()-state.pausedAt:0;if(state.stepDeadline)state.stepDeadline+=paused;if(state.debrisDeadline)state.debrisDeadline+=paused;state.clockLast=Date.now();originalCloseManual();};

async function fetchTrainingJson(url,options={}){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),5000);
  try{
    const response=await fetch(url,{...options,signal:controller.signal});
    if(!(response.headers.get('content-type')||'').includes('application/json')){
      const error=new TypeError('成绩服务器返回异常，请重试');
      error.status=response.status;
      throw error;
    }
    return {response,data:await response.json()};
  }finally{clearTimeout(timer);}
}
const options=document.createElement('div');
options.id='caseOptions';
options.innerHTML='<label class="case-field" id="lampCase"><span>锁紧灯</span><select name="lamp" aria-label="锁紧灯"><option value="dark">仍不亮</option><option value="lit">已亮</option></select></label><label class="case-field" id="trainCase"><span>应急门初始现场</span><select name="train" aria-label="应急门初始现场"><option value="absent">站台无车</option><option value="present">站台有车</option></select></label><p id="caseNote"></p>';
options.hidden=true;
options.setAttribute('role','group');
options.setAttribute('aria-label','场景设置');
const caseButton=$('caseOptionsButton');
caseButton.setAttribute('aria-expanded','false');
caseButton.setAttribute('aria-controls','caseOptions');
caseButton.after(options);
caseButton.addEventListener('click',()=>{
  options.hidden=!options.hidden;
  caseButton.setAttribute('aria-expanded',String(!options.hidden));
  if(!options.hidden) syncCaseChoices();
});
function syncCaseChoices(){
  for(const select of options.querySelectorAll('select')) select.value=branchSettings[select.name];
}
syncCaseChoices();
options.addEventListener('change',event=>{
  const {name,value}=event.target;
  branchSettings[name]=value;
  configureCase();
});
document.querySelector('.start-ver').textContent=RULESET_VERSION;
window.addEventListener('pagehide',()=>{if(state.started&&!state.finished)saveProgress();});
setInterval(()=>{if(state.started&&!state.finished&&!state.paused)saveProgress();},1000);
setLevel('L1');
