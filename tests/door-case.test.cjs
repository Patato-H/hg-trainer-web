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
  run('saveProgress();backHome();resumeGame()');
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
