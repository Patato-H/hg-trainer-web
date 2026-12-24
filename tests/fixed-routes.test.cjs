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
    el.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));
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
