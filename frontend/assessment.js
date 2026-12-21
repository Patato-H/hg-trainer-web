/* 考核修订：配分/否决以评估表为依据；第一关保留17分。 */
const ASSESSMENT_VERSION='1.13.0';
const assessmentConfigure=configureCase;
configureCase=function(){assessmentConfigure();if(LEVEL.id==='L8')NODES['8.2'].items.filter(i=>['number','support'].includes(i.id)).forEach(i=>i.optional=true);};
const assessmentBaseRender=render;
function isAssessment(){return state.mode==='exam';}
// 同一类事实同时报“开/关”“有/无”等矛盾结论，该类不能算正确汇报。
function reportCategory(item){
  if(item.category)return item.category;
  const s=item.label;
  if(/门头灯/.test(s))return 'lamp';
  if(/上行|下行/.test(s))return 'direction';
  if(/支援|派人|封箱胶/.test(s))return 'support';
  if(/列车.*位置|列车停|进站|出站|行车/.test(s))return 'traffic';
  if(/探测.*报警|报警类型|误报/.test(s))return 'alarm';
  if(/夹人|夹物|门洞外|受伤|无人|无人员/.test(s))return 'pinch';
  if(/门体|常开|未开|关闭|锁紧|破裂|破碎/.test(s))return 'body';
  if(/\d+#|站台门编号|滑动门故障|应急门/.test(s))return 'door';
  return 'other';
}
function assessReport(node,ids){
  const selected=new Set(ids),wrong=node.items.filter(i=>selected.has(i.id)&&!i.ok);
  const blocked=new Set(wrong.map(reportCategory));
  if(wrong.some(i=>/一切正常/.test(i.label)))['body','lamp','alarm','pinch'].forEach(c=>blocked.add(c));
  const required=node.items.filter(i=>i.ok&&!i.optional);
  const valid=required.filter(i=>selected.has(i.id)&&!blocked.has(reportCategory(i)));
  return {points:Math.min(node.score,valid.length*0.5),wrong:wrong.map(i=>i.label),missing:required.filter(i=>!selected.has(i.id)).map(i=>i.label),contradictions:[...blocked]};
}
const assessmentBaseReport=renderReport;
function renderExamReport(node,wrap){
  const grid=document.createElement('div');grid.className='report-grid';
  // 考核不显示拓展项是否为正确答案；拓展项也不改变配分。
  node.items.forEach(i=>{const l=document.createElement('label');l.className='report-item';const input=document.createElement('input');input.type='checkbox';input.value=i.id;l.append(input,document.createTextNode(' '+i.label));grid.append(l);});wrap.append(grid);
  const button=document.createElement('button');button.className='action-btn';button.textContent='提交汇报';
  button.onclick=()=>{
    if(state.locked||state.finished)return;
    state.locked=true;button.disabled=true;
    const result=assessReport(node,[...wrap.querySelectorAll('input:checked')].map(i=>i.value));
    addScore(result.points);
    if(result.wrong.length||result.missing.length){state.errors++;$('errorVal').textContent=state.errors;state.errorLog.push({step:state.current,msg:'汇报漏项：'+(result.missing.join('、')||'无')+'；错误/矛盾陈述：'+(result.wrong.join('、')||'无'),kind:'report',awarded:result.points,max:node.score});}
    toast('汇报已记录，考核结束后查看明细');scheduleStep(()=>goTo(node.next),650);
  };wrap.append(button);
}

// 一局内保留选项顺序。存档只记录选项 ID，正确性始终由当前题目判定。
function reportOrder(items,saved){
  const ids=items.map(i=>i.id);
  if(!isAssessment()||LEVEL.id==='L1')return ids;
  if(Array.isArray(saved)&&saved.length===ids.length&&ids.every(id=>saved.includes(id)))return saved;
  for(let i=ids.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [ids[i],ids[j]]=[ids[j],ids[i]];
  }
  return ids;
}
renderReport=function(node,wrap){
  const owner=state,step=state.current;
  const saved=state.reportDraft?.step===step?state.reportDraft:null;
  const order=reportOrder(node.items,saved?.order);
  const checked=order.filter(id=>Array.isArray(saved?.checked)&&saved.checked.includes(id));
  const draft=state.reportDraft={step,order,checked};
  const items=order.map(id=>node.items.find(i=>i.id===id));
  const draw=isAssessment()?renderExamReport:assessmentBaseReport;
  draw({...node,items},wrap);
  const grid=wrap.querySelector('.report-grid');
  const submit=wrap.querySelector('button');
  const active=()=>state===owner&&state.current===step&&state.reportDraft===draft&&
    !state.locked&&!state.finished&&!state.paused&&grid.isConnected;
  for(const input of grid.querySelectorAll('input'))input.checked=checked.includes(input.value);
  grid.onchange=()=>{
    if(!active())return;
    draft.checked=[...grid.querySelectorAll('input:checked')].map(input=>input.value);
    saveProgress();
  };
  const send=submit.onclick;
  submit.onclick=()=>{
    if(!active()||$('modalLayer').classList.contains('show'))return;
    send();
    if(state.locked){
      for(const input of grid.querySelectorAll('input'))input.disabled=true;
      saveProgress();
    }
  };
};
// 表中没有单步/整关失败秒数。考核记录用时；7.5明确要求10min，单独保留。
function applyAssessmentClock(){
  if(!isAssessment()&&state.current!=='7.5')return;
  if(state.current==='7.5'){
    if(!state.debrisDeadline)state.debrisDeadline=Date.now()+600000;
    state.stepDeadline=state.debrisDeadline;
    updateLeft();
  }else state.stepDeadline=0;
  $('timeWrap').style.display='';$('leftWrap').style.display=state.current==='7.5'?'':'none';
  if(isAssessment())$('chipTime').textContent='记录用时（碎片清理按表限10分钟）';
}
function checkDebrisTimeout(){
  if(state.current!=='7.5'||state.paused||state.finished||state.locked||!state.debrisDeadline)return false;
  if(updateLeft()>0)return false;
  if(isAssessment()){stepTimeout();return true;}
  state.errors++;
  state.errorLog.push({step:state.current,msg:'清理轨面碎片超过10分钟'});
  state.debrisDeadline=0;
  state.completed=[];
  render();
  saveProgress();
  toast('清理超时，本次未得分。请重新申请并在 10 分钟内完成清理。','err');
  return true;
}
render=function(){assessmentBaseRender();applyAssessmentClock();if(isAssessment()){
  $('stepTitle').textContent=NODES[state.current]?.title||'处置评估';
  $('learningStatus').textContent='考核进行中 · '+scenarioSummary()+(state.token==='local'?' · 本地成绩':'');
}};
tickLevelClock=function(){if(isAssessment())applyAssessmentClock();};
addHintButton=function(){};
useHint=function(){if(isAssessment())return;};
const assessmentBaseToast=toast;
const assessmentBaseFloat=spawnFloat;
spawnFloat=function(text,color){if(!isAssessment())assessmentBaseFloat(text,color);};
toast=function(msg,type){if(isAssessment()&&!state.finished)return assessmentBaseToast(type==='err'?'操作已记录':'操作已记录',type);return assessmentBaseToast(msg,type);};
const assessmentBaseHandle=handleMulti;
handleMulti=function(act,el){const result=assessmentBaseHandle(act,el);if(isAssessment()&&$('learningStatus'))$('learningStatus').textContent='考核进行中 · 操作已记录';return result;};

// 未完成与部分得分分开，零分前置动作也必须有完成记录。
const assessmentCompleted=new Set();
const assessmentBaseGoTo=goTo;
goTo=function(id){if(state.started&&!state.failed&&state.current&&id!==state.current&&!state.errorLog.some(e=>e.step===state.current))assessmentCompleted.add(state.current);return assessmentBaseGoTo(id);};
const assessmentBaseReview=stepReview;
stepReview=function(){return assessmentBaseReview().map(r=>{
  if(!isAssessment())return r;
  if(!r.score){r.txt=assessmentCompleted.has(r.id)?'已完成确认':'未完成确认';r.oneShot=assessmentCompleted.has(r.id);return r;}
  r.txt=r.e?'得分 '+fmt(r.s)+' / '+fmt(r.score)+'，失误 '+r.e+' 次':r.s<r.score?'得分 '+fmt(r.s)+' / '+fmt(r.score):'完成';return r;
});};
const assessmentBaseGrade=gradeOf,assessmentBaseGradeText=gradeText;
gradeOf=function(){if(isAssessment())return state.failedHard?'VETO':'RECORDED';return assessmentBaseGrade();};
gradeText=function(g){return g==='VETO'?'触发一票否决':g==='RECORDED'?'考核记录已生成':assessmentBaseGradeText(g);};
// 无后端新版评估协议，考核记录本地保存，避免旧服务用60%阈值判合格。
function saveAssessmentResult(reason, duration){
  if(!isAssessment())return;
  const result={version:ASSESSMENT_VERSION,level:LEVEL.id,doorCase:state.doorCase,empNo:state.empNo,at:new Date().toISOString(),reason,veto:!!state.failedHard,score:effScore(),total:TOTAL_SCORE,rubricTotal:rubricTotals[LEVEL.id],excluded:[...excludedSteps],duration,scores:state.scoreLog,errors:state.errorLog,completed:[...assessmentCompleted]};
  try{
    localStorage.setItem('hg_assessment_result_'+LEVEL.id+'_'+state.empNo,JSON.stringify(result));
    return true;
  }catch(e){ return false; }
}
const assessmentBaseFresh=freshState;
freshState=function(...args){assessmentCompleted.clear();return assessmentBaseFresh(...args);};
const assessmentBaseResume=resumeGame;
resumeGame=function(){let p;try{p=JSON.parse(localStorage.getItem(PROG_KEY)||'null');}catch(e){return;}assessmentBaseResume();if(!state.started||!p)return;assessmentCompleted.clear();(p.assessmentCompleted||[]).forEach(id=>assessmentCompleted.add(id));if(p.debrisLeft!=null)state.debrisDeadline=Date.now()+p.debrisLeft;applyAssessmentClock();};
Object.values(LEVELS).forEach(lv=>lv.progKey+='_assessment_v2');
document.querySelector('.start-ver').textContent=ASSESSMENT_VERSION+' · 评估表考核版';
document.querySelectorAll('.start-note').forEach(e=>{if(e.textContent.includes('考核秒数'))e.textContent='考核以评估表配分与一票否决为准，记录用时；轨面碎片清理按表限10分钟。第一关按作者设定17分。';});
document.querySelectorAll('.start-note').forEach(e=>{if(e.textContent.includes('排行榜'))e.textContent='练习可连接原成绩服务；考核成绩按评估表单独保存在本机。';});
setMode(state.mode);setLevel(LEVEL.id);
