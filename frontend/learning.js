/* 独立练习与针对性复盘；不改变节点、配分、否决或考核规则。 */
const LEARNING_VERSION='1.14.0';
let selectedPracticeStyle='guided';
let remediation=null;
function independentPractice(){return state.mode==='practice'&&state.practiceStyle==='independent';}
const learningBaseFresh=freshState;
freshState=function(...args){const s=learningBaseFresh(...args);s.practiceStyle=selectedPracticeStyle;s.learningHints=[];return s;};
const practiceOptions=document.createElement('div');practiceOptions.id='practiceOptions';
practiceOptions.innerHTML='<div class="choice-label" id="practiceStyleTitle">练习方式</div><div class="choice-row" role="group" aria-labelledby="practiceStyleTitle"><label><input type="radio" name="practiceStyle" value="guided" checked><span>引导练习</span></label><label><input type="radio" name="practiceStyle" value="independent"><span>独立练习</span></label></div>';
$('modeGroup').after(practiceOptions);
function setPracticeStyle(style){
  selectedPracticeStyle=style==='independent'?'independent':'guided';
  for(const input of practiceOptions.querySelectorAll('input')) input.checked=input.value===selectedPracticeStyle;
}
practiceOptions.addEventListener('change',event=>setPracticeStyle(event.target.value));
const learningBaseMode=setMode;
/* 考核时练习方式不适用：变灰但占位，页面高度不变，切换模式时不跳动 */
function setPracticeOptionsOff(off){
  practiceOptions.dataset.off=off?'1':'';
  for(const input of practiceOptions.querySelectorAll('input')) input.disabled=off;
}
setMode=function(mode){learningBaseMode(mode);setPracticeOptionsOff(state.mode==='exam');};
const learningBaseRender=render;
render=function(){learningBaseRender();if(!independentPractice())return;
  const n=NODES[state.current];if(!n)return;
  $('stepTitle').textContent=n.title;
  $('stepDesc').textContent=n.brief||'观察现场状态，按处置流程完成操作。';
  const hint=$('actions').querySelector('.multi-hint');
  if(hint){const groups=multiGroups(n);if(groups)hint.textContent='本步任务：已完成 '+groups.filter(g=>g.some(id=>state.completed.includes(id))).length+' / '+groups.length;}
  updateLearningHintCount();
};
function updateLearningHintCount(){
  const steps=(state.learningHints||[]).filter(id=>id!=='manual').length;
  $('learningStatus').textContent='独立练习 · '+scenarioSummary()+' · 引导使用 '+steps+' 步';
}
function showLearningGuide(){
  if(!independentPractice()||state.locked||state.protectDone||state.finished)return;
  state.learningHints=state.learningHints||[];
  if(!state.learningHints.includes(state.current))state.learningHints.push(state.current);
  const n=NODES[state.current];
  updateLearningHintCount();
  showModal('<div class="modal" data-step-guide><h2>本步引导</h2><p>'+esc(n.desc||n.title)+'</p><p>本次已记为使用引导，不影响练习配分。</p><button onclick="closeModal()">返回独立练习</button></div>');
}
const learningBaseActions=renderActions;
renderActions=function(node){learningBaseActions(node);if(!independentPractice())return;
  const hint=$('actions').querySelector('.multi-hint');
  if(hint){const g=multiGroups(node);if(g)hint.textContent='本步任务：已完成 '+g.filter(x=>x.some(id=>state.completed.includes(id))).length+' / '+g.length;}
  if(state.protectDone||state.locked)return;
  const b=document.createElement('button');b.className='action-btn hint';b.textContent='查看本步引导';b.onclick=showLearningGuide;$('actions').append(b);
};

// 解释限于评估表及现有动作，不生成未核定的现场处置规则。
function learningExplanation(node,id=state.current){
  if(node.type==='report')return '汇报要与当前画面一致；遗漏信息会让协同岗位缺少判断依据，相互矛盾的陈述也不能视为正确汇报。';
  if(node.pickDoor)return '要处理的是本步骤指定的门组；先识别门号与范围，不能把已经处理的门或其他门当作目标。';
  if(node.scene==='protect'||node.requiresMonitor||/防护/.test(node.title))return '门体处置不等于乘客防护完成；应核对本步要求的围挡、告示、引导或监护是否全部到位。';
  if(/7\.7/.test(id))return '胶带从金属门框起粘，再按先横后竖的顺序加固；不能把门框固定留到最后才开始。';
  if(/8\.8/.test(id))return '间隙探测旁路与站台门旁路是不同对象；应先认清盘面，不能用一种操作代替另一种。';
  if(node.scene==='interlock_panel'||/8\.11/.test(id))return '现场安全确认、相应操作及出清后汇报各有前提；只完成其中一项不能代替整段处置。';
  if(node.keyFlow){
    const opt=(node.keyFlow.options||[]).find(o=>o.correct);
    return '盘面档位对应不同功能。本步要求'+(opt?.label||'指定档位')+'，选错档位不能视为目标动作已完成。'+(node.keyFlow.requires?'本步还要求先完成授权。':'若表内允许先操作后汇报，两项仍须都完成。');
  }
  return '应结合本步现场状态和规定的前置条件操作；相似按钮或后续动作不能替代当前考核点。';
}
function nextLearningAction(node){
  const act=(node.correctActions||[]).find(a=>!state.completed.includes(a.id)&&(!a.after||state.completed.includes(a.after)));
  return act?.label||act?.feedback||(node.actions||[]).find(a=>a.correct)?.label||(node.keyFlow?.options||[]).find(o=>o.correct)?.label||node.desc||node.title;
}
const learningBaseVeto=veto;
veto=function(act){
  const n=NODES[state.current],before=state.errorLog.length;
  learningBaseVeto(act);
  const entry=state.errorLog[state.errorLog.length-1];
  if(state.errorLog.length>before&&entry) entry.reason=learningExplanation(n);
  if(state.mode!=='practice')return;
  const html='<div class="modal"><h2>这一步需要再确认</h2><p><b>刚才的操作：</b>'+esc(entry?.action||'当前盘面操作')+'</p><p><b>为什么：</b>'+esc(learningExplanation(n))+'</p><p><b>接下来：</b>'+esc(nextLearningAction(n))+'</p><p>练习可重试，原有失误记录保留。</p><button onclick="retryStep()">重试本步</button><button class="ghost" onclick="startLearningSegment(\''+state.current+'\')">连同前置步骤重练</button><button class="ghost" onclick="'+(remediation?'returnLearningSession()':'restart()')+'">'+(remediation?'返回原进度':'从头开始')+'</button></div>';
  showModal(html);
};
function learningRoute(){
  const route=[],seen=new Set();let id=LEVEL.start;
  while(id!=='END'&&NODES[id]&&!seen.has(id)){seen.add(id);route.push(id);id=nextIdOf(NODES[id]);}
  return route;
}
function learningSegment(id){const route=learningRoute(),i=route.indexOf(id);return i<0?[]:route.slice(Math.max(0,i-1),i+1);}
function startLearningSegment(id){
  const plan=learningSegment(id);if(!plan.length)return;
  if(!remediation){remediation={state,selectedStyle:selectedPracticeStyle,assessmentCompleted:[...assessmentCompleted],beganAt:Date.now(),plan,index:0};}
  else {remediation.plan=plan;remediation.index=0;}
  stepEpoch++;closeModal();clearInterval(window.__hgTimer);
  state=freshState('practice',remediation.state.empNo,remediation.state.name,'local',true);
  state.doorCase=remediation.state.doorCase;
  state.practiceStyle='guided';state.current=plan[0];
  render();startTimer();toast('专项重练：'+plan.join(' → ')+'；本段不改原成绩或考核记录');
}
function returnLearningSession(){
  if(!remediation)return;
  stepEpoch++;clearInterval(window.__hgTimer);closeModal();
  const saved=remediation;remediation=null;state=saved.state;selectedPracticeStyle=saved.selectedStyle;
  assessmentCompleted.clear();saved.assessmentCompleted.forEach(id=>assessmentCompleted.add(id));
  const paused=Date.now()-saved.beganAt;state.pausedMs=(state.pausedMs||0)+paused;
  if(state.debrisDeadline)state.debrisDeadline+=paused;
  setMode(state.mode);
  if(state.finished)reopenResult();
  else {render();startTimer();state.failed=false;clearToast();toast('已返回原进度；原成绩与失误记录保留');}
}
const learningBaseGoTo=goTo;
goTo=function(id){
  if(id!==state.current&&$('modalLayer').querySelector('[data-step-guide]'))closeModal();
  if(!remediation)return learningBaseGoTo(id);
  stepEpoch++;
  if(remediation.index+1<remediation.plan.length){remediation.index++;state.current=remediation.plan[remediation.index];state.completed=[];state.barriers=0;state.stickerDone=false;state.monitorDone=false;state.protectDone=false;state.locked=false;render();return;}
  clearInterval(window.__hgTimer);state.finished=true;
  showModal('<div class="modal"><h2>专项重练完成</h2><p>已练习 '+esc(remediation.plan.join(' → '))+'</p><p>本段失误 '+state.errors+' 次。原成绩、错误记录及考核结果未改动。</p><button onclick="returnLearningSession()">返回原成绩或进度</button><button class="ghost" onclick="startLearningSegment(\''+remediation.plan[remediation.plan.length-1]+'\')">再练一遍</button></div>');
};
const learningBaseResume=resumeGame;
resumeGame=function(){let p;try{p=JSON.parse(localStorage.getItem(PROG_KEY)||'null');}catch(e){return;}learningBaseResume();if(!state.started||!p)return;state.practiceStyle=p.practiceStyle==='independent'?'independent':'guided';state.learningHints=p.learningHints||[];if(state.mode==='practice')selectedPracticeStyle=state.practiceStyle;render();applyAssessmentClock();};
const learningBaseReport=renderReport;
renderReport=function(node,wrap){
  learningBaseReport(node,wrap);
  if(state.mode!=='practice')return;
  const submit=[...wrap.querySelectorAll('button')].find(b=>b.textContent==='提交汇报');
  if(!submit)return;
  const original=submit.onclick;
  submit.onclick=()=>{const before=state.errorLog.length;original();if(state.errorLog.length>before&&state.failed!==true){
    const modal=$('modalLayer');if(modal.classList.contains('show')){
      const reason=document.createElement('p');reason.textContent=learningExplanation(node);modal.querySelector('.modal').append(reason);
      const b=document.createElement('button');b.textContent='连同前置步骤重练';b.onclick=()=>startLearningSegment(state.current);modal.querySelector('.modal').append(b);
    }
  }};
};
const learningBaseRestart=restart;
restart=function(){if(remediation){startLearningSegment(remediation.plan[remediation.plan.length-1]);return;}return learningBaseRestart();};
const learningBaseHome=backHome;
backHome=function(){if(remediation){returnLearningSession();return;}return learningBaseHome();};
const learningBaseManual=showManual;
showManual=function(){if(independentPractice()){state.learningHints=state.learningHints||[];if(!state.learningHints.includes('manual'))state.learningHints.push('manual');}return learningBaseManual();};
document.querySelector('.start-ver').textContent=LEARNING_VERSION+' · 引导练习 / 独立练习 / 考核';
setMode(state.mode);
