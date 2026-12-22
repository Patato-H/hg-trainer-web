// Run with Node.js and jsdom installed: node --test tests/door-case.test.cjs
const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>readFileSync(path.join(__dirname,'../frontend',file),'utf8');
const dom=new JSDOM(read('index.html'),{url:'http://localhost/',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window, doc=w.document;
const run=code=>vm.runInContext(code,dom.getInternalVMContext());
const all=selector=>[...doc.querySelectorAll(selector)];
const byId=id=>doc.getElementById(id);
Object.assign(w,{
  matchMedia:()=>({matches:true,addEventListener(){}}),scrollTo(){},
  ResizeObserver:class{observe(){}},fetch:async()=>({ok:true,json:async()=>({ok:true})})
});
Object.assign(w.Element.prototype,{scrollTo(){},scrollIntoView(){}});
for(const script of doc.scripts){
  if(!script.type||script.type==='text/javascript')run(script.src?read(new URL(script.src).pathname.slice(1)):script.textContent);
}
after(()=>w.close());
const draw=run('drawDoorCase');
function start(level,number,side='B',mode='exam'){
  run('if(state.started)backHome()');
  w.drawDoorCase=()=>({side,number});
  run(`setLevel('L${level}');configureCase();setPracticeStyle('${mode}');
    activateTraining('${mode==='exam'?'exam':'practice'}','100001','测试','local',null,'${mode}')`);
}
const labels=()=>all('#scene [data-lamp]').map(e=>e.getAttribute('aria-label').split(' ')[0]);
const gaps=()=>all('#scene [data-emergency],#scene [data-fixed]').map(e=>e.dataset.emergency||'固定门');

test('所有抽题边界与编号范围',()=>{
  for(const [level,count,first,stride] of [[1,24,1,1],[2,24,1,1],[3,5,1,4],[4,5,1,4],[5,24,1,1],[6,6,1,1],[7,22,2,1],[8,24,1,1]]){
    for(const side of ['A','B'])for(let i=0;i<count;i++){
      const samples=[side==='A'?0:.5,i===0?0:i===count-1?1-Number.EPSILON:(i+.5)/count];
      const c=draw('L'+level,()=>samples.shift());
      assert.equal(c.number,first+i*stride);
      assert.equal(c.side,side);
    }
  }
});

test('1.1 考核不透露目标，逐个核对 48 题的选项和判分',()=>{
  for(const side of ['A','B'])for(let n=1;n<=24;n++){
    start(1,n,side);
    const answer=n+side;
    for(const id of ['learningStatus','whoami','stepDesc','stepTitle']){
      assert.ok(!byId(id).textContent.includes(answer),id+' 提前显示了 '+answer);
    }
    const left=n%2?n:n-1;
    assert.deepEqual(labels(),[left+side,(left+1)+side]);
    assert.equal(doc.querySelector('#scene [data-lamp="fault"]').getAttribute('aria-label'),answer+' 门头灯红色闪烁');
    const choices=all('#actions label').filter(e=>e.textContent.includes('门常开'));
    const base=Math.floor((n-1)/8)*8;
    assert.deepEqual(choices.map(e=>e.textContent.trim()),Array.from({length:8},(_,i)=>(base+i+1)+side+' 门常开'));
    const grade=run("ids=>assessReport(NODES['1.1'],['direction','doorHead','pinch',...ids])");
    const ids=choices.map(e=>e.querySelector('input').value);
    const correct=(n-1)%8;
    for(let i=0;i<8;i++)assert.equal(grade([ids[i]]).points,i===correct?2:1.5);
    assert.equal(grade(ids).points,1.5);
  }
});

test('两节车厢与第六关使用相同的应急门位置，不虚构 E7 及以后编号',()=>{
  for(let e=1;e<=6;e++){
    start(6,e);
    assert.deepEqual(labels(),[(e*2-1)+'B',e*2+'B']);
    assert.deepEqual(gaps(),['E'+e]);
    assert.equal(all('#scene [data-lamp="open"]').length,2);
    assert.equal(run("tKeyTarget(document.querySelector('#scene svg')).dataset.emergency"),'E'+e);
  }
  for(const level of [3,4])for(let n=1;n<=17;n+=4){
    start(level,n);
    assert.deepEqual(labels(),Array.from({length:8},(_,i)=>(n+i)+'B'));
    assert.deepEqual(gaps(),Array.from({length:7},(_,i)=>i%2?'固定门':n+i<13?'E'+((n+i+1)/2):'应急门'));
  }
});

test('第七关故障门两侧滑动门、固定门和应急门一致',()=>{
  for(let n=2;n<24;n++){
    start(7,n);
    assert.deepEqual(labels(),[(n-1)+'B',n+'B',(n+1)+'B']);
    assert.deepEqual(gaps(),[n-1,n].map(k=>k%2===0?'固定门':k>12?'应急门':'E'+((k+1)/2)));
    assert.equal(all('#scene [data-fixed] [data-action]').length,0);
  }
});

test('续练不重抽，独立练习不提示，复盘仍有准确门号',()=>{
  start(1,19,'B','independent');
  assert.ok(!byId('learningStatus').textContent.includes('19B'));
  run("saveProgress();backHome();$('empInput').value='100001';resumeGame()");
  assert.deepEqual(labels(),['19B','20B']);
  assert.ok(!byId('whoami').textContent.includes('19B'));
  run('finalizeTrainingResult()');
  assert.match(run('state.result.scenario'),/19B/);
  assert.match(run('state.result.title'),/19B/);
});

test('独立练习及考核开场从画面辨认门号，引导练习保留定位',()=>{
  for(let level=2;level<=8;level++){
    const number=level===6?6:[3,4].includes(level)?9:17;
    for(const mode of ['exam','independent','guided']){
      start(level,number,'B',mode);
      if(mode==='guided'){
        assert.ok(byId('learningStatus').textContent.includes(run('activeDoors.location')));
      }else{
        for(const id of ['whoami','stepDesc','stepTitle','learningStatus','actions']){
          assert.doesNotMatch(byId(id).textContent,/\d+B|E\d+/);
        }
      }
    }
  }
});

test('8.6 监控屏只标红当前故障门，检查全部分组边界',()=>{
  for(const n of [1,8,9,16,17,24]){
    start(8,n);
    run("goTo('8.6')");
    const red=all('#scene rect[fill="#b2493a"]');
    assert.equal(red.length,1);
    assert.equal(red[0].nextElementSibling.textContent,n+'B');
    const base=Math.floor((n-1)/8)*8;
    assert.deepEqual(all('#scene text').map(e=>e.textContent).filter(t=>/^\d+B$/.test(t)),
      Array.from({length:8},(_,i)=>base+i+1+'B'));
  }
});

test('4.7 和 4.9 继续按车厢和实际开门顺序判断，错门记录显示真实编号',()=>{
  start(4,9,'B','independent');
  const pick=run("slot=>handleDoorPick(NODES[state.current],document.querySelectorAll('#scene [data-door]')[slot-1])");
  run("goTo('4.7b')");
  pick(2);
  assert.equal(run('state.errorLog.at(-1).action'),'10B 门');
  assert.equal(run('sceneFacts().picked.join()'),'1');
  run("sceneFacts().firstTrain=[1,6];goTo('4.9b')");
  pick(6);
  assert.equal(run('state.errors'),2);
  assert.equal(run('state.errorLog.at(-1).action'),'14B 门');
  assert.equal(run('sceneFacts().picked.length'),0);
  pick(1);
  assert.equal(run('sceneFacts().picked.join()'),'1');
  assert.equal(run('platformOrder(NODES[state.current].pickDoor,sceneFacts()).map(doorLabel).join()'),'9B,14B');
});

test('防护结算期间不能再打开引导，转场清除旧说明',()=>{
  start(1,23,'A','independent');
  run("goTo('1.8');btnBarrier();btnBarrier();btnBarrier();btnSticker()");
  assert.equal(run('state.protectDone'),true);
  assert.equal(doc.querySelector('#actions .hint'),null);
  run('showLearningGuide()');
  assert.equal(doc.querySelector('[data-step-guide]'),null);
  assert.equal(run('state.learningHints.length'),0);
  run("goTo('1.9');showLearningGuide()");
  assert.ok(doc.querySelector('[data-step-guide]'));
  run("goTo('1.10')");
  assert.equal(doc.querySelector('[data-step-guide]'),null);
  assert.equal(byId('app').inert,false);
});

test('2.3 失焦和取消均不误发，可以重新按住汇报',async()=>{
  start(2,2,'B','independent');
  run("goTo('2.3')");
  doc.querySelector('#scene [data-action="ibp_stop"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  const p=doc.querySelector('.ptt');
  const key=type=>p.dispatchEvent(new w.KeyboardEvent(type,{key:' '}));
  key('keydown');
  w.dispatchEvent(new w.Event('blur'));
  key('keyup');
  assert.match(doc.querySelector('.ptt-status').textContent,/未发送/);
  const pointer=type=>p.dispatchEvent(Object.assign(new w.Event(type),{pointerId:5,isPrimary:true,button:0}));
  pointer('pointerdown');
  pointer('pointercancel');
  pointer('pointerup');
  assert.match(doc.querySelector('.ptt-status').textContent,/未发送/);
  assert.equal(run('state.score'),0);
  key('keydown');
  await new Promise(resolve=>setTimeout(resolve,420));
  key('keyup');
  assert.equal(doc.querySelector('.ptt-status').textContent,'已发送');
  await new Promise(resolve=>setTimeout(resolve,300));
  assert.equal(run('state.score'),2);
  assert.equal(run('state.errors'),0);
});

test('档位触区覆盖文字中心且相邻档位不重叠',()=>{
  const groups=[
    [['lcb_auto',670,154],['lcb_manual_close',756,202],['lcb_manual_open',770,277],['lcb_isolate',586,218]],
    [['interlock_auto',777,277],['interlock_permit',845,313]],
    [['psl_side_close',253,290],['psl_side_open',253,362]],
    [['bypass_auto',257,174],['bypass_on',355,247]],
    [['radar_auto',480,177],['detector_bypass',615,230]]
  ];
  for(const group of groups){
    const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.innerHTML=group.map(([id,x,y])=>w.rfDialChoice(id,id,x,y)).join('');
    const boxes=[];
    for(const [id,x,y] of group){
      const rect=svg.querySelector('[data-action="'+id+'"] rect');
      const [left,top,width,height]=['x','y','width','height'].map(k=>Number(rect.getAttribute(k)));
      const right=left+width,bottom=top+height;
      assert.ok(height>=72&&width>=108&&left<x&&x<right&&top<y&&y<bottom,id);
      for(const b of boxes)assert.ok(left>=b.right||right<=b.left||top>=b.bottom||bottom<=b.top,id);
      boxes.push({left,right,top,bottom});
    }
  }
});

test('汇报顺序和草稿跨续练保留，不沿用到下一局',()=>{
  const order=()=>all('#actions input').map(el=>[el.value,el.checked]);
  for(const mode of ['guided','independent','exam']){
    start(5,24,'B',mode);
    run("goTo('5.2')");
    const ids=all('#actions input').map(el=>el.value);
    assert.deepEqual(ids.slice().sort(),Array.from(run("NODES['5.2'].items"),i=>i.id).sort());
    const input=doc.querySelector('#actions input');
    input.click();
    const saved=order();
    run("backHome();$('empInput').value='100001';resumeGame()");
    assert.deepEqual(order(),saved);
    assert.equal(run('activeDoors.location'),'24B');
    start(5,1,'A',mode);
    run("goTo('5.2')");
    assert.equal(all('#actions input:checked').length,0);
  }
  const random=w.Math.random;
  try{
    w.Math.random=()=>0;
    assert.deepEqual(Array.from(run("reportOrder([{id:'a'},{id:'b'},{id:'c'}])")),['b','c','a']);
  }finally{w.Math.random=random;}
});

test('现场记录在汇报前隐藏，汇报后恢复，引导练习不受影响',()=>{
  for(const level of [5,7,8])for(const mode of ['independent','exam','guided']){
    start(level,19,'B',mode);
    for(const step of [1,2,3]){
      if(step!==1)run("goTo('"+level+'.'+step+"')");
      const facts=byId('sceneFacts'),hidden=step<3&&mode!=='guided';
      assert.equal(facts.hidden,hidden);
      if(hidden)assert.equal(facts.textContent,'');
      else if(level!==7)assert.match(facts.textContent,/19B/);
    }
  }
});

test('连续提交及转场时恢复只结算一次，旧按钮不能改新局',async()=>{
  start(1,17);
  for(const input of all('#actions input')){
    if(['direction','doorHead','pinch','door17BOpen'].includes(input.value))input.click();
  }
  const submit=doc.querySelector('#actions button');
  for(let i=0;i<10;i++)submit.onclick();
  assert.equal(run('state.score'),2);
  assert.equal(run('state.scoreLog.length'),1);
  assert.equal(all('#actions input:enabled').length,0);
  run("backHome();$('empInput').value='100001';resumeGame()");
  await Promise.resolve();
  assert.equal(run('state.current'),'1.2');
  assert.equal(run('state.score'),2);
  start(1,8);
  submit.onclick();
  await new Promise(resolve=>setTimeout(resolve,710));
  assert.equal(run('state.current'),'1.1');
  assert.equal(run('state.score'),0);
  assert.equal(run('state.errors'),0);
});

test('断网后保留补传记录，恢复并发重试只提交一次',async()=>{
  start(1,8,'B','guided');
  const oldFetch=w.fetch;
  try{
    w.fetch=async()=>{throw new TypeError('offline')};
    run("state.token='test';state.attemptId=31;finalizeTrainingResult()");
    await new Promise(resolve=>setTimeout(resolve,20));
    assert.equal(run('state.result.upload.state'),'retry');
    const pending=run("pendingResults('L1','100001')");
    assert.equal(pending.length,1);
    assert.equal(pending[0].payload.token,undefined);
    let submits=0;
    w.fetch=async url=>{
      if(url.endsWith('/finish'))submits++;
      return {ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>({ok:true,token:'test',items:[]})};
    };
    const send=run('uploadTrainingResult');
    await Promise.all([send(pending[0]),send(pending[0])]);
    assert.equal(submits,1);
    assert.equal(pending[0].upload.state,'synced');
    assert.equal(run("pendingResults('L1','100001').length"),0);
  }finally{w.fetch=oldFetch;}
});

test('同一设备的不同工号分别保留各关最近考核，不上传',()=>{
  for(const employee of ['100001','100002']){
    start(2,7);
    run(`state.empNo='${employee}';finalizeTrainingResult()`);
    assert.equal(run('state.result.upload.state'),'local');
  }
  for(const employee of ['100001','100002']){
    const record=JSON.parse(w.localStorage.getItem('hg_assessment_result_L2_'+employee));
    assert.equal(record?.empNo,employee);
    assert.equal(record.total,17);
  }
});

test('钥匙拖动只接受原指针，失去捕获时回弹且不插入',()=>{
  start(1,23);
  run("goTo('1.4')");
  const key=doc.querySelector('#scene [data-drag="key"]');
  const svg=key.ownerSVGElement;
  svg.createSVGPoint=()=>({matrixTransform(){return this}});
  for(const e of [svg,key,key.parentElement])e.getScreenCTM=()=>({inverse(){return this}});
  const fire=(type,pointerId,x=1)=>{
    const event=new w.MouseEvent(type,{clientX:x,bubbles:true,cancelable:true});
    Object.defineProperty(event,'pointerId',{value:pointerId});
    key.dispatchEvent(event);
  };
  const original=key.getAttribute('transform')||'';
  fire('pointerdown',1);
  fire('pointerup',2);
  assert.equal(run('KeyUX.busy'),false);
  assert.ok(key.classList.contains('kp-dragging'));
  fire('pointermove',1,90);
  fire('lostpointercapture',1);
  assert.ok(!key.classList.contains('kp-dragging'));
  assert.equal(key.getAttribute('transform')||'',original);
  fire('pointerup',1);
  assert.equal(run('KeyUX.busy'),false);
  assert.equal(run('state.keyInserted'),false);
});

test('防护完成后转场期间退出不能弹出跨步对话框',()=>{
  start(1,6,'A','independent');
  run("goTo('1.8');btnBarrier();btnBarrier();btnBarrier();btnSticker();requestTrainingExit()");
  assert.ok(run('state.protectDone'));
  assert.equal(byId('exitHeading'),null);
  assert.ok(!run('state.paused'));
  run('backHome()');
});

test('固定种子连续抽取一万次，门号、方向、车厢和邻门均在站台范围内',()=>{
  const layout=run('doorLayout');
  let seed=712345;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const seen=new Set();
  for(let i=0;i<10000;i++){
    const level='L'+(i%8+1);
    const saved=draw(level,random), door=layout(level,saved);
    seen.add(level+'/'+door.side+'/'+door.number);
    assert.equal(door.number,saved.number);
    assert.equal(door.side,saved.side);
    assert.equal(door.direction,door.side==='A'?'上行':'下行');
    const slots=door.multi?[1,2,3,4,5,6,7,8]:door.emergency?[1,2]:
      level==='L7'?[3,4,5]:door.pair;
    const numbers=slots.map(door.physical);
    assert.ok(numbers[0]>=1&&numbers.at(-1)<=24);
    assert.ok(numbers.every((v,index)=>v===numbers[0]+index));
    if(door.multi)assert.equal(numbers[0]%4,1);
    if(door.emergency)assert.equal(door.location,'E'+door.number);
  }
  assert.equal(seen.size,2*(24*4+5*2+6+22));
});

test('提前拉合与反向贴胶带不能得分，区分否决与普通失误',()=>{
  for(const mode of ['guided','independent','exam']){
    for(const [level,step,id] of [[8,'8.7','t_close'],[7,'7.7','tape_v'],[2,'2.3','report_dispatch']]){
      start(level,8,'A',mode);
      run(`goTo('${step}');handleMulti(NODES[state.current].correctActions.find(a=>a.id==='${id}'))`);
      assert.equal(run('state.errors'),1,step);
      assert.equal(run('state.score'),0);
      assert.equal(run('state.failedHard'),level===8&&mode==='exam');
      assert.ok(!run('state.completed').includes(id));
    }
  }
  run('backHome()');
});

test('8.7 只移除当前门内的提包，连续点击不会重复播放',()=>{
  start(8,24);
  run("goTo('8.7');state.completed=['t_open'];refreshObservableScene()");
  const bag=doc.querySelector('#scene [data-action="t_remove"]');
  assert.match(bag.getAttribute('aria-label'),/24B/);
  const media=w.matchMedia,svg=bag.ownerSVGElement,door=bag.closest('[data-door]');
  assert.ok(door);
  svg.createSVGPoint=()=>({matrixTransform(){return this}});
  svg.getScreenCTM=()=>({inverse(){return this}});
  let count=0;
  bag.animate=()=>{count++;return {cancel(){}}};
  try{
    w.matchMedia=()=>({matches:false});
    for(let i=0;i<15;i++)run('handleMulti(NODES[state.current].correctActions[1])');
    assert.equal(count,1);
    run('requestTrainingExit()');
    assert.equal(byId('exitHeading'),null);
  }finally{
    w.matchMedia=media;
    run('backHome()');
  }
});
test('同一关按工号分别续练，空工号和其他工号不能恢复',()=>{
  run('backHome()');
  w.localStorage.clear();
  start(2,15,'B','independent');
  run("goTo('2.3');saveProgress();backHome()");
  w.drawDoorCase=()=>({side:'A',number:6});
  run("activateTraining('practice','100002','测试','local',null,'guided');goTo('2.4');backHome()");
  for(const emp of ['', '10000', '100003']){
    byId('empInput').value=emp;
    run('refreshResume();resumeSavedProgress();resumeGame()');
    assert.equal(byId('resumeBtn').hidden,true);
    assert.equal(run('state.started'),false);
  }
  for(const [emp,step,door] of [['100001','2.3','15B'],['100002','2.4','6A']]){
    byId('empInput').value=emp;
    run('refreshResume();resumeSavedProgress()');
    assert.equal(run('state.empNo'),emp);
    assert.equal(run('state.current'),step);
    assert.equal(run('activeDoors.location'),door);
    run('backHome()');
  }
});

test('旧页面退出、清除或重开不能覆盖新页面的存档',async()=>{
  start(2,15,'B','independent');
  run("goTo('2.3');saveProgress()");
  const key=run('PROG_KEY'),storage=w.localStorage;
  const newer=JSON.stringify({...JSON.parse(storage.getItem(key)),current:'2.4',revision:'new-tab'});
  storage.setItem(key,newer);
  w.dispatchEvent(new w.Event('pagehide'));
  assert.equal(run('saveProgress()'),false);
  assert.equal(run('removeTrainingProgress()'),false);
  const confirm=w.confirm;
  try{w.confirm=()=>true;await run('restart()');}finally{w.confirm=confirm;}
  assert.equal(storage.getItem(key),newer);
  storage.removeItem(key);
  w.dispatchEvent(new w.Event('pagehide'));
  assert.equal(storage.getItem(key),null);
  run('backHome()');
});

test('旧版存档只迁移给原工号，恢复时更新版本并保留现场',()=>{
  w.localStorage.clear();
  start(2,9,'B','guided');
  run("goTo('2.3');saveProgress();backHome()");
  const storage=w.localStorage,key=run('PROG_KEY'),legacy=run('LEVEL.progKey');
  const old=JSON.parse(storage.getItem(key));
  delete old.revision;
  storage.setItem(legacy,JSON.stringify(old));
  storage.removeItem(key);
  byId('empInput').value='100002';
  run('resumeSavedProgress()');
  assert.equal(run('state.started'),false);
  assert.ok(storage.getItem(legacy));
  byId('empInput').value='100001';
  run('resumeSavedProgress()');
  assert.equal(run('activeDoors.location'),'9B');
  assert.equal(storage.getItem(legacy),null);
  const first=JSON.parse(storage.getItem(key)).revision;
  assert.ok(first);
  run('backHome();resumeSavedProgress()');
  assert.notEqual(JSON.parse(storage.getItem(key)).revision,first);
  run('backHome()');
});
