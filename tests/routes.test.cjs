// node --test tests/routes.test.cjs   (requires jsdom 26)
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
w.setTimeout=(fn,ms,...args)=>later(fn,ms>=4000?ms:Math.min(12,ms),...args);
for(const script of doc.scripts){
  if(!script.type||script.type==='text/javascript'){
    run(script.src?read(new URL(script.src).pathname.slice(1)):script.textContent);
  }
}
after(()=>w.close());

function choose(node, state, next){
  const buttons=[...doc.querySelectorAll('#actions button:enabled')]
    .filter(el=>!el.textContent.includes('提示'));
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
    buttons.find(b=>b.textContent==='插入钥匙');
}

async function complete(level,style,branch,total){
  const mode=style==='exam'?'exam':'practice';
  run(`branchSettings.lamp='${branch?'lit':'dark'}';
    branchSettings.train='${branch?'present':'absent'}';
    setLevel('L${level}');configureCase();setPracticeStyle('${style}');
    activateTraining('${mode}','100001','测试','local',null,'${style}')`);
  const state=run('state'),original=JSON.stringify(state.doorCase),location=run('activeDoors.location');
  assert.equal(run('TOTAL_SCORE'),total);
  assert.equal(state.mode,mode);
  const visited=new Set();
  for(let i=0;i<180&&!state.finished;i++){
    await delay(85);
    assert.deepEqual(faults,[]);
    assert.equal(state.errors,0,state.current);
    assert.equal(JSON.stringify(state.doorCase),original);
    assert.equal(run('activeDoors.location'),location);
    if(state.finished||state.locked||state.protectDone)continue;
    visited.add(state.current);
    const node=run('NODES[state.current]');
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
  }
  assert.equal(state.finished,true,'Stopped at '+state.current);
  assert.equal(state.result.score,total);
  assert.equal(state.result.errors,0);
  assert.equal(JSON.stringify(state.result.doorCase),original);
  assert.ok(state.result.scenario.includes(location));
  assert.equal(new Set(state.scoreLog.map(s=>s.step)).size,state.scoreLog.length);
  assert.ok(visited.size>=8);
}

const totals=[[17],[17],[25],[25],[19,17],[14,12],[17],[19,18]];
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
