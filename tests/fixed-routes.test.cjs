// Set HG_REPEAT_TAPS=1 to repeat control clicks up to six times.
// node --test tests/fixed-routes.test.cjs   (requires jsdom 26)
const {test, after}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {JSDOM}=require('jsdom');

const read=file=>readFileSync(path.join(__dirname,'../frontend',file),'utf8');
const dom=new JSDOM(read('index.html'),{
  url:'http://localhost/',runScripts:'outside-only',pretendToBeVisual:true
});
const w=dom.window, doc=w.document;
const run=code=>vm.runInContext(code,dom.getInternalVMContext());
const q=selector=>doc.querySelector(selector);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const faults=[];
w.addEventListener('error',event=>faults.push(event.message));
Object.assign(w,{
  matchMedia:()=>({matches:true,addEventListener(){}}),
  ResizeObserver:class{observe(){}},scrollTo(){},confirm:()=>true,
  fetch:async()=>({ok:true,status:200,headers:{get:()=>'application/json'},json:async()=>({ok:true})})
});
Object.assign(w.Element.prototype,{scrollTo(){},scrollIntoView(){}});
Object.assign(w.SVGElement.prototype,{
  createSVGPoint(){return {matrixTransform(){return this}}},
  getScreenCTM(){return {inverse(){return this}}},
  getBBox(){return {x:0,y:0,width:20,height:20}}
});
// Shorten scene transitions, not the push-to-talk hold or network timeout.
const later=w.setTimeout.bind(w);
w.setTimeout=(fn,ms,...args)=>later(fn,ms===5000?ms:Math.min(12,ms),...args);
for(const script of doc.scripts){
  if(!script.type||script.type==='text/javascript'){
    run(script.src?read(new URL(script.src).pathname.slice(1)):script.textContent);
  }
}
after(()=>w.close());

function choose(node, state, next){
  const buttons=[...doc.querySelectorAll('#actions button:enabled')]
    .filter(el=>!el.textContent.includes('鎻愮ず'));
  const control=id=>q('#scene [data-action="'+id+'"]');
  if(node.type==='report'){
    for(const item of node.items.filter(x=>x.ok)){
      const input=q('#actions input[value="'+item.id+'"]');
      if(!input.checked)input.click();
    }
    return buttons[0];
  }
  if(node.pickDoor){
    const order=run('platformOrder(NODES[state.current].pickDoor)');
    const slot=order[state.sceneFacts.picked.length];
    return q('#scene [data-door="'+(slot-1)+'"][data-action]');
  }
  if(node.scene==='protect')return buttons[0];
  return buttons.find(b=>b.textContent.trim()===next?.label)||control(next?.id)||
    q('#keyExperience:not([hidden]) #insertKeyButton:enabled:not([hidden])')||
    control('interlock_key_entry')||control('insert_key')||
    buttons.find(b=>b.textContent==='鎻掑叆閽ュ寵');
}

async function complete(level,style,branch,total){
  w.Math.random=()=> (branch+0.5)/4;
  const mode=style==='exam'?'exam':'practice';
  run(`practiceFifth=branchSettings.fifth=${branch};branchSettings.lamp='${branch?'lit':'dark'}';
    branchSettings.train='${branch?'present':'absent'}';
    setLevel('L${level}');configureCase();setPracticeStyle('${style}');
    activateTraining('${mode}','100001','娴嬭瘯','local',null,'${style}')`);
  const state=run('state');
  assert.equal(run('TOTAL_SCORE'),total);
  assert.equal(state.mode,mode);
  const visited=new Set();
  for(let i=0;i<180&&!state.finished;i++){
    await delay(85);
    assert.deepEqual(faults,[]);
    assert.equal(state.errors,0,state.current);
    if(state.finished||state.locked||state.protectDone)continue;
    visited.add(state.current);
    const node=run('NODES[state.current]');
    if(state.current==='4.12b'||state.current==='4.12c'){
      for(const kind of ['sticker','fence']){
        assert.deepEqual([...doc.querySelectorAll('#scene [data-guard-'+kind+']')].map(el=>el.getAttribute('data-guard-'+kind)),['2','4','6','8']);
      }
      assert.deepEqual(Array.from(run('platformOrder(NODES[state.current].pickDoor)')),[1,3,5,7]);
    }
    if(level===5){
      assert.equal(run('fifthIndex()'),branch);
      assert.equal(run('lockLit()'),branch%2===0);
      if(state.current==='5.5')assert.equal(node.scene,branch<2?'lcb_key':'radar_key');
      if(state.current==='5.7'){
        assert.equal(state.sceneFacts.obstacle,false);
        assert.equal(state.sceneFacts.gapBypass,branch>=2);
      }
    }
    if(node.scene==='train'){
      assert.equal(state.sceneFacts.arrived,true);
      if(state.completed.includes('reset_auto')){
        assert.equal(state.sceneFacts.cycleClosed,true);
        assert.equal(state.sceneFacts.interlock,'禁止');
      }
    }
    const candidates=node.correctActions||node.actions?.filter(x=>x.correct)||[];
    const action=candidates.find(a=>!state.completed.includes(a.id)&&
      (!a.after||state.completed.includes(a.after)));
    const ptt=q('.ptt');
    if(ptt&&['report','report_dispatch'].includes(action?.id)){
      ptt.dispatchEvent(new w.KeyboardEvent('keydown',{key:' '}));
      await delay(390);
      ptt.dispatchEvent(new w.KeyboardEvent('keyup',{key:' '}));
      continue;
    }
    const el=choose(node,state,action);
    if(!el&&state.keyInserted)continue;
    assert.ok(el,'Missing control '+state.current+' '+action?.id);
    const id=el.dataset.action, door=el.dataset.door;
    const oldStep=state.current, oldText=el.textContent.trim();
    const same=()=>el.isConnected?el:id?q('#scene [data-action="'+id+'"]'+(door==null?'':'[data-door="'+door+'"]')):[...doc.querySelectorAll('#actions button:enabled')].find(b=>b.textContent.trim()===oldText);
    for(let tap=0;tap<(process.env.HG_REPEAT_TAPS==='1'?6:1);tap++){
      const control=same();
      if(!control||control.disabled||state.current!==oldStep)break;
      control.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,detail:tap+1}));
      assert.equal(state.errors,0,oldStep+' tap '+tap+' '+(id||oldText));
      assert.equal(new Set(state.completed).size,state.completed.length);
    }
    if(action?.id==='reset_auto'&&state.completed.includes('reset_auto')){
      assert.ok(state.locked&&state.cycleBusy);
      assert.equal(q('#scene [data-action="set_permit"]'),null);
    }
  }
  assert.equal(state.finished,true,'Stopped at '+state.current);
  assert.equal(state.result.score,total);
  assert.equal(state.result.errors,0);
  assert.equal(new Set(state.scoreLog.map(s=>s.step)).size,state.scoreLog.length);
  if(level===5)assert.deepEqual([...visited],Array.from({length:9+branch%2},(_,i)=>'5.'+(i+1)));
  assert.ok(visited.size>=8);
}

const totals=[[17],[17],[25],[25],[14,16,14,16],[14,12],[17],[19,18]];
for(const style of ['guided','independent','exam']){
  for(const [i,branches] of totals.entries()){
    for(const [branch,total] of branches.entries()){
      test('L'+(i+1)+' '+style+' branch '+branch,async()=>{
        try{await complete(i+1,style,branch,total);}
        finally{run('backHome()');await delay(20);}
      });
    }
  }
}

// Simulate pagehide and a new session while the automatic sequence owns the scene.
async function waitUntil(predicate){
  for(let i=0;i<160;i++){
    if(predicate())return;
    await delay(4);
  }
  assert.fail('Timed out at '+run('state.current')+' '+q('#stepDesc').textContent);
}
function restoreStep(){
  const before=run('JSON.stringify([state.current,state.score,state.completed,state.mode,state.practiceStyle,fifthIndex()])');
  run('saveProgress();backHome();resumeSavedProgress()');
  assert.ok(run('state.started'));
  assert.equal(run('JSON.stringify([state.current,state.score,state.completed,state.mode,state.practiceStyle,fifthIndex()])'),before);
}
function beginAt(level,step,mode,branch=0){
  w.localStorage.clear();
  w.Math.random=()=>(branch+0.5)/4;
  run(`practiceFifth=branchSettings.fifth=${branch};setLevel('L${level}');setMode('${mode}');
    configureCase();activateTraining('${mode}','100001','测试','local',null,'independent');goTo('${step}')`);
}
for(const mode of ['practice','exam']){
  for(const [level,step,branch] of [[1,'1.10',0],[2,'2.10',0],[5,'5.10',3],[6,'6.9',0],[5,'5.8',2]]){
    test('Resume '+mode+' '+step+' during arrival, boarding and closing',async()=>{
      try{
        beginAt(level,step,mode,branch);
        const dispatch=step==='5.8';
        if(dispatch)run("handleMulti(NODES[state.current].correctActions.find(a=>a.id==='cancel_stop'))");
        assert.ok(run('state.cycleBusy'));
        restoreStep();
        if(!dispatch){
          await waitUntil(()=>!run('state.locked'));
          q('#scene [data-action="reset_auto"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
        }
        await waitUntil(()=>q('#scene [data-passage]'));
        assert.ok(run('cameraToggle.hidden'));
        run('cameraToggle.click()');
        assert.ok(q('#scene [data-passage]'));
        restoreStep();
        assert.ok(run('state.cycleBusy && state.locked'));
        await waitUntil(()=>q('#stepDesc').textContent.startsWith('乘降完毕，'));
        restoreStep();
        await waitUntil(()=>!run('state.locked'));
        assert.ok(run('sceneFacts().cycleClosed'));
        assert.equal(run('state.errors'),0);
        assert.ok(dispatch?q('#actions').textContent.includes('确认站台安全'):q('#scene [data-action="set_permit"]'));
        restoreStep();
        assert.ok(!run('state.cycleBusy'));
        assert.deepEqual(faults,[]);
      }finally{run('backHome()');}
    });
  }
}
test('Practice scene survives reload and exam draw',()=>{
  w.localStorage.clear();
  run("setMode('practice');setLevel('L5')");
  q('#fifthCases input[value="3"]').click();
  assert.equal(run('savedFifth()'),3);
  run("setMode('exam');branchSettings.fifth=1;configureCase();setMode('practice')");
  assert.equal(run('fifthIndex()'),3);
  assert.equal(run('savedFifth()'),3);
});

const clickControl=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
for(const branch of [0,2]){
  test('5.5 field view after turning key and resuming, branch '+branch,async()=>{
    try{
      beginAt(5,'5.5','practice',branch);
      const action=branch?'detector_bypass':'lcb_manual_open';
      clickControl(q('#keyExperience:not([hidden]) #insertKeyButton:enabled:not([hidden])')||q('#scene [data-action="insert_key"]'));
      const option='#scene [data-action="'+action+'"]';
      await waitUntil(()=>q(option)&&!run('KeyUX.busy'));
      clickControl(q(option));
      await waitUntil(()=>run('state.completed.length===1'));
      for(const resume of [false,true]){
        if(resume)restoreStep();
        assert.ok(q('#scene .rf-station'));
        assert.match(q('#scene').textContent,branch?/4A 门雷达已旁路/:/异物尚未取出/);
        assert.equal(run('state.keyInserted'),false);
      }
      if(branch){
        const ptt=q('.ptt');
        ptt.dispatchEvent(new w.KeyboardEvent('keydown',{key:' '}));
        await delay(390);
        ptt.dispatchEvent(new w.KeyboardEvent('keyup',{key:' '}));
      }else clickControl([...doc.querySelectorAll('#actions button')].find(b=>b.textContent.includes('取出')));
      await waitUntil(()=>run("state.current==='5.6'"));
      assert.equal(run('state.score'),2);
      assert.equal(run('state.errors'),0);
    }finally{run('backHome()');}
  });
}
test('4.11 restores only guarded doors, then continues in order',async()=>{
  try{
    beginAt(4,'4.11','practice');
    const pick=n=>clickControl(q('#scene [data-action][data-door="'+(n-1)+'"]'));
    pick(2);pick(4);restoreStep();
    assert.deepEqual(Array.from(run('sceneFacts().picked')),[2,4]);
    for(const kind of ['fence','sticker']){
      assert.deepEqual([...doc.querySelectorAll('#scene [data-guard-'+kind+']')].map(el=>el.getAttribute('data-guard-'+kind)),['2','4']);
    }
    pick(6);pick(8);
    await waitUntil(()=>run("state.current==='4.12a'"));
    assert.equal(run('state.score'),1);
    assert.equal(run('state.errors'),0);
  }finally{run('backHome()');}
});

function finger(el,type,id,primary=true,button=0){
  const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,button,clientX:20,clientY:20});
  Object.defineProperties(e,{pointerId:{value:id},isPrimary:{value:primary}});
  el.dispatchEvent(e);
}
for(const interrupt of ['pointercancel','lostpointercapture']){
  test('Key ignores secondary input and recovers after '+interrupt,async()=>{
    try{
      beginAt(5,'5.5','practice');
      const key=q('#scene [data-drag="key"]');
      finger(key,'pointerdown',5,true,2);finger(key,'pointerup',5,true,2);
      assert.ok(!run('KeyUX.busy'));
      finger(key,'pointerdown',1);
      finger(key,'pointerdown',2,false);finger(key,'pointerup',2,false);
      assert.ok(key.classList.contains('kp-dragging'));
      assert.ok(!run('KeyUX.busy'));
      finger(key,interrupt,1);finger(key,'pointerup',1);
      assert.ok(!key.classList.contains('kp-dragging'));
      assert.ok(!run('KeyUX.busy || state.keyInserted'));
      finger(key,'pointerdown',3);finger(key,'pointerup',3);
      await waitUntil(()=>q('#scene [data-action="lcb_manual_open"]')&&!run('KeyUX.busy'));
      clickControl(q('#scene [data-action="lcb_manual_open"]'));
      clickControl(q('#scene [data-action="lcb_manual_close"]'));
      await waitUntil(()=>run("state.completed.includes('lcb_manual_open')"));
      assert.equal(run('state.errors'),0);
      assert.deepEqual(faults,[]);
    }finally{run('backHome()');}
  });
}
test('PTT short tap, interruption, retry and duplicate release',async()=>{
  try{
    beginAt(5,'5.5','exam',3);
    const btn=q('.ptt');
    finger(btn,'pointerdown',1);finger(btn,'pointerup',1);
    finger(btn,'pointerdown',2);finger(btn,'pointercancel',2);
    finger(btn,'pointerdown',3);finger(btn,'lostpointercapture',3);
    assert.equal(run('state.completed.length'),0);
    finger(btn,'pointerdown',4);await delay(380);
    finger(btn,'pointerup',4);finger(btn,'pointerup',4);
    await waitUntil(()=>run('state.completed.length>0'));
    assert.deepEqual(Array.from(run('state.completed')),['report_dispatch']);
    assert.equal(run('state.errors'),0);
  }finally{run('backHome()');}
});
for(const step of ['3.9a','3.9b','3.11','4.9b','4.11','4.12b','4.12c']){
  test('Repeat tap at carriage boundary '+step,async()=>{
    try{
      beginAt(+step[0],step,'exam');
      const order=Array.from(run('platformOrder(NODES[state.current].pickDoor)'));
      const first=order.filter(n=>n<=4);
      const pick=n=>clickControl(q('#scene [data-action][data-door="'+(n-1)+'"]'));
      first.forEach(pick);
      assert.equal(run('Cinema.pan'),0);
      pick(first.at(-1));
      assert.deepEqual(Array.from(run('sceneFacts().picked')),first);
      await waitUntil(()=>run('Cinema.pan===SECOND_CAR_OFFSET'));
      pick(order[first.length]);
      assert.equal(run('state.errors'),0);
      assert.equal(run('sceneFacts().picked.length'),first.length+1);
    }finally{run('backHome()');}
  });
}
test('Practice retry after wrong interlock sequence',async()=>{
  try{
    beginAt(4,'4.10','practice');
    const tap=id=>clickControl(q('#scene [data-action="'+id+'"]'));
    tap('cancel_stop');tap('cancel_stop');
    assert.equal(run('state.errors'),1);
    assert.ok(run('state.failed'));
    run('retryStep()');
    tap('confirm');tap('confirm');tap('cancel_stop');tap('cancel_stop');
    assert.deepEqual(Array.from(run('state.completed')),['confirm','cancel_stop']);
    assert.equal(run('state.errors'),1);
    assert.deepEqual(faults,[]);
  }finally{run('backHome()');}
});

// Negative paths, displays and recovery. All network responses below are local doubles.
const control=id=>q('#scene [data-action="'+id+'"]');
for(const mode of ['practice','exam']){
  test(mode+' rejects skipping a door and using a protected door',()=>{
    try{
      beginAt(4,'4.12b',mode);
      const pick=n=>clickControl(q('#scene [data-action][data-door="'+(n-1)+'"]'));
      pick(3);pick(2);
      assert.equal(run('state.errors'),2);
      assert.equal(run('sceneFacts().picked.length'),0);
      assert.ok(run('sceneFacts().doors[2].protected'));
      pick(1);
      assert.deepEqual(Array.from(run('sceneFacts().picked')),[1]);
      assert.equal(run('state.score'),0);
    }finally{run('backHome()');}
  });
  test(mode+' saves and exits during boarding, then restarts without stale transitions',async()=>{
    try{
      beginAt(1,'1.10',mode);
      await waitUntil(()=>!run('state.locked'));
      clickControl(control('reset_auto'));
      run('requestTrainingExit()');
      assert.ok(q('#exitHeading'));
      run('exitTraining(true);resumeSavedProgress()');
      assert.ok(run('state.cycleBusy'));
      assert.equal(control('set_permit'),null);
      await run('restart()');
      await delay(135);
      assert.equal(run('state.current'),'1.1');
      assert.ok(!run('state.cycleBusy || state.locked'));
      assert.equal(run('state.score'),0);
    }finally{run('backHome()');}
  });
}
test('Wrong LCB position vetoes the exam without closing the door',async()=>{
  try{
    beginAt(5,'5.6','exam',0);
    clickControl(q('#insertKeyButton'));
    await waitUntil(()=>control('lcb_manual_open')&&!run('KeyUX.busy'));
    clickControl(control('lcb_manual_open'));
    await waitUntil(()=>run('state.finished'));
    assert.ok(run('state.failedHard'));
    assert.equal(run('state.result.score'),0);
    assert.equal(run('state.errors'),1);
    assert.ok(!run('sceneFacts().doors[4]?.body'));
  }finally{run('backHome()');}
});
test('Four fifth-level saves and histories stay separate across repeated switches',()=>{
  w.localStorage.clear();
  run("setMode('practice');setLevel('L5')");
  const chooseCase=i=>q('#fifthCases input[value="'+i+'"]').click();
  for(const i of [0,1,2,3]){
    chooseCase(i);
    run("activateTraining('practice','100001','测试','local',null,'guided');goTo('5.5');saveProgress();backHome()");
    run("localStorage.setItem(practiceResultKey('L5','100001'),JSON.stringify({level:'L5',empNo:'100001',rows:[],scenario:fifthName()}))");
  }
  for(const i of [1,3,0,2,3,1,2,0]){
    chooseCase(i);
    assert.equal(run('readTrainingProgress(LEVEL).scenario.fifth'),i);
    assert.ok(run("readPracticeHistory('L5','100001').scenario===fifthName()"));
    run('resumeSavedProgress()');
    assert.equal(run('state.current'),'5.5');
    assert.equal(run('NODES[state.current].scene'),i<2?'lcb_key':'radar_key');
    assert.equal(run('TOTAL_SCORE'),i%2?16:14);
    run('backHome()');
  }
});
test('Lamp states match emergency, failure, alarm and locked scenes',()=>{
  for(const [level,step,i,lamps] of [[1,'1.1',0,['off','fault']],[2,'2.1',0,['open','fault']],
    [6,'6.1',0,['open','open']],[5,'5.1',0,['off','fault']],[5,'5.1',3,['off','off']]]){
    beginAt(level,step,'practice',i);
    assert.deepEqual([...doc.querySelectorAll('#scene [data-lamp]')].map(el=>el.dataset.lamp),lamps);
    run('backHome()');
    assert.ok(!run('doorAlarmFrame || doorAlarmSound || cancelActivePTT'));
  }
  for(const [level,step,i,lit] of [[4,'4.9c',0,false],[5,'5.7',0,true],[5,'5.7',1,false],[5,'5.7',2,true],[5,'5.7',3,false]]){
    beginAt(level,step,'practice',i);
    assert.equal(!!control('observe_lock').querySelector('[fill="url(#rfGreen)"]'),lit);
    run('backHome()');
  }
});
test('Mounted key points at the selected LCB or radar label',async()=>{
  for(const [step,i,id] of [['5.5',0,'lcb_manual_open'],['5.6',1,'lcb_manual_close'],['5.5',2,'detector_bypass']]){
    try{
      beginAt(5,step,'practice',i);
      clickControl(q('#insertKeyButton'));
      await waitUntil(()=>control(id)&&!run('KeyUX.busy'));
      const anchor=q('#scene .rf-key-anchor'),label=control(id).querySelector('text');
      clickControl(control(id));
      const deg=parseFloat(q('#scene .kp-seated-key').style.transform.slice(7));
      const target=Math.atan2(+label.getAttribute('x')-anchor.dataset.x,anchor.dataset.y-label.getAttribute('y'))*180/Math.PI;
      assert.ok(Math.abs(deg-target)<10,id+' '+deg+' vs '+target);
    }finally{run('backHome()');}
  }
});
const fakeResponse=(status=200,data={})=>({status,ok:status===200,headers:{get:()=>'application/json'},json:async()=>({ok:status===200,...data})});
function queueResult(){
  w.localStorage.clear();
  run("branchSettings.fifth=0");
  const result={level:'L5',score:14,total:14,lastStep:'5.9',archived:true,upload:{state:'pending'},
    payload:{emp_no:'100001',token:'demo',attempt_id:1,total:14,score:14,submission_id:'test-id'}};
  assert.ok(w.keepPending(result));
  return result;
}
test('Delayed receipt after scene switch clears only the original pending record',async()=>{
  const fetch=w.fetch,r=queueResult();
  let release,finishes=0;
  w.fetch=async url=>{
    if(url.endsWith('/finish')){finishes++;await new Promise(resolve=>release=resolve);}
    return fakeResponse();
  };
  try{
    const task=w.uploadTrainingResult(r);
    await waitUntil(()=>!!release);
    const archived=w.pendingResults('L5','100001')[0];
    assert.ok(!archived.payload.token);
    const retry=w.uploadTrainingResult(archived);
    run('branchSettings.fifth=3');
    release();await Promise.all([task,retry]);
    assert.equal(finishes,1);
    assert.equal(archived.upload.state,'synced');
    run('branchSettings.fifth=0');
    assert.equal(w.pendingResults('L5','100001').length,0);
  }finally{w.fetch=fetch;}
});
for(const status of [0,408,429,503]){
  test('Network failure '+status+' keeps pending score; retry refreshes expired session',async()=>{
    const fetch=w.fetch,r=queueResult();
    try{
      w.fetch=async()=>{if(!status)throw new TypeError('offline');return fakeResponse(status);};
      await w.uploadTrainingResult(r);
      assert.equal(r.upload.state,'retry');
      assert.equal(w.pendingResults('L5','100001').length,1);
      let attempts=0,logins=0;
      w.fetch=async url=>{
        if(url.endsWith('/enter')){logins++;return fakeResponse(200,{token:'renewed'});}
        if(url.endsWith('/finish')&&++attempts===1)return fakeResponse(401);
        return fakeResponse();
      };
      await w.uploadTrainingResult(r);
      assert.equal(logins,1);
      assert.equal(r.upload.state,'synced');
      assert.equal(w.pendingResults('L5','100001').length,0);
    }finally{w.fetch=fetch;}
  });
}

test('Background cancels active talk and alarm; foreground resumes the same step',async()=>{
  try{
    beginAt(5,'5.1','practice');
    const hide=value=>{
      Object.defineProperty(doc,'hidden',{configurable:true,value});
      doc.dispatchEvent(new w.Event('visibilitychange'));
    };
    hide(true);
    assert.ok(!run('doorAlarmFrame || doorAlarmSound'));
    hide(false);
    assert.equal(run('state.current'),'5.1');
    run("backHome()");
    beginAt(5,'5.5','practice',2);
    const talk=q('.ptt');
    finger(talk,'pointerdown',1);
    assert.ok(talk.classList.contains('talking'));
    hide(true);finger(talk,'pointerup',1);hide(false);
    assert.ok(!talk.classList.contains('talking'));
    assert.equal(run('state.completed.length'),0);
    finger(talk,'pointerdown',2);await delay(390);finger(talk,'pointerup',2);
    await waitUntil(()=>run("state.completed.includes('report_dispatch')"));
    assert.equal(run('state.errors'),0);
    assert.deepEqual(faults,[]);
  }finally{delete doc.hidden;run('backHome()');}
});

test('Refresh immediately after wrong exam key choice cannot undo veto',async()=>{
  try{
    beginAt(5,'5.6','exam',1);
    clickControl(q('#insertKeyButton'));
    await waitUntil(()=>control('lcb_manual_open')&&!run('KeyUX.busy'));
    clickControl(control('lcb_manual_open'));
    w.dispatchEvent(new w.Event('pagehide'));
    assert.ok(run('state.finished && state.failedHard'));
    assert.equal(run('readTrainingProgress(LEVEL)'),null);
    assert.equal(JSON.parse(w.localStorage.getItem('hg_assessment_result_L5')).veto,true);
  }finally{run('backHome()');}
});
test('Legacy fourth-level nonstandard door order cannot block the new sequence',async()=>{
  try{
    beginAt(4,'4.12b','practice');
    run(`saveProgress();backHome();
      {const p=JSON.parse(localStorage.getItem(PROG_KEY));
       delete p.fixedDoors;p.score=12;p.sceneFacts.picked=[3];p.sceneFacts.fence=false;
       p.sceneFacts.doors={3:{body:'开启'}};localStorage.setItem(PROG_KEY,JSON.stringify(p));}
      resumeSavedProgress()`);
    assert.equal(run('state.score'),12);
    assert.equal(q('#scene').querySelectorAll('[data-guard-sticker]').length,4);
    for(const n of [1,3,5,7])clickControl(q('#scene [data-action][data-door="'+(n-1)+'"]'));
    await waitUntil(()=>run("state.current==='4.12c'"));
    assert.equal(run('state.errors'),0);
    assert.equal(run('state.score'),13);
  }finally{run('backHome()');}
});
test('Legacy interlock reset resumes in prohibited position; first-level rubric keeps original numbers',async()=>{
  try{
    beginAt(1,'1.10','practice');
    assert.equal(run("kptOf('1.10')"),'1.11');
    assert.equal(run('TOTAL_SCORE'),17);
    run(`backHome();
      {const p=JSON.parse(localStorage.getItem(PROG_KEY));
       delete p.fixedDoors;p.completed=['reset_auto'];p.sceneFacts.interlock='自动';
       localStorage.setItem(PROG_KEY,JSON.stringify(p));}
      resumeSavedProgress()`);
    await waitUntil(()=>!run('state.locked'));
    assert.equal(run('sceneFacts().interlock'),'禁止');
    assert.ok(run('sceneFacts().cycleClosed'));
  }finally{run('backHome()');}
});
test('Legacy combined fifth-level history and pending score remain separate from new routes',()=>{
  w.localStorage.clear();
  run("setMode('practice');setLevel('L5');$('empInput').value='100001'");
  const key='hg_player_practice_result_L5_100001';
  w.localStorage.setItem(key,JSON.stringify({level:'L5',empNo:'100001',rows:[],score:15,total:19}));
  w.localStorage.setItem(key+'_pending_old',JSON.stringify({lastStep:'5.11',payload:{emp_no:'100001',submission_id:'old'}}));
  w.localStorage.setItem(run('LEVEL.progKey'),JSON.stringify({empNo:'100001',current:'5.6a'}));
  run('refreshPracticeHistory()');
  assert.ok(!q('#legacyFifthBtn').hidden&&!q('#legacyFifthNote').hidden);
  assert.match(q('#legacyFifthBtn').textContent,/1 局待同步/);
  assert.equal(w.pendingResults('L5','100001').length,0);
  assert.equal(w.readPracticeHistory('L5','100001'),null);
  assert.equal(run('readTrainingProgress(LEVEL)'),null);
  assert.deepEqual(faults,[]);
});

for(const mode of ['practice','exam']){
  test('Panel shortcuts mirror choices without blank or duplicate answers in '+mode,async()=>{
    try{
      const buttons=()=>[...doc.querySelectorAll('#actions button:not(.hint)')];
      beginAt(2,'2.3',mode);
      assert.deepEqual(buttons().map(b=>b.textContent),['取消紧停','紧急停车']);
      buttons()[1].click();
      assert.ok(q('.ptt'));
      assert.deepEqual(Array.from(run('state.completed')),['ibp_stop']);
      run('backHome()');
      beginAt(5,'5.4',mode);
      assert.deepEqual(buttons().map(b=>b.textContent),['开门联动','关门联动']);
      buttons()[0].click();
      assert.ok(buttons()[0].disabled);
      buttons()[1].click();
      await waitUntil(()=>run("state.current==='5.5'"));
      assert.equal(run('state.errors'),0);
      assert.deepEqual(faults,[]);
    }finally{run('backHome()');}
  });
}
test('Guided 2.3 text button has a visible label and opens the radio',()=>{
  try{
    beginAt(2,'2.3','practice');
    run("state.practiceStyle='guided';render()");
    const b=q('#actions button');
    assert.match(b.textContent,/紧急停车/);
    b.click();
    assert.ok(q('.ptt'));
  }finally{run('backHome()');}
});
