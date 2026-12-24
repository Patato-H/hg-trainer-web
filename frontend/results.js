function practiceResultKey(level,employee,legacy=false){
  return 'hg_player_practice_result_'+level+'_'+employee+(!legacy&&level==='L5'?'_'+fifthIndex():'');
}

// 每局单独存放，下一次练习不会覆盖尚未确认的成绩。补传时重新登录。
function pendingKey(result){
  return result.pendingStorageKey??practiceResultKey(result.level,result.payload.emp_no)+'_pending_'+result.payload.submission_id;
}

function keepPending(result){
  const {token,...payload}=result.payload;
  try{
    // 异步回执可能在玩家切换第五关场景之后到达，始终清理原局次。
    result.pendingStorageKey=pendingKey(result);
    localStorage.setItem(result.pendingStorageKey,JSON.stringify({payload,lastStep:result.lastStep}));
    return true;
  }catch(e){return false;}
}

function pendingResults(level,employee,legacy=false){
  const prefix=practiceResultKey(level,employee,legacy)+'_pending_';
  const records=[];
  try{
    for(const key of Object.keys(localStorage)){
      if(!key.startsWith(prefix))continue;
      try{
        const {payload,lastStep}=JSON.parse(localStorage.getItem(key));
        if(payload.emp_no===employee && key===prefix+payload.submission_id && lastStep){
          records.push({level,lastStep,payload,pendingStorageKey:key,upload:{state:'retry'},archived:true,score:payload.score,total:payload.total});
        }
      }catch(e){ /* 单条损坏不影响其他局 */ }
    }
  }catch(e){}
  return records;
}

function readPracticeHistory(level,employee,legacy=false){
  if(!/^\d{6}$/.test(employee)) return null;
  try{
    const result=JSON.parse(localStorage.getItem(practiceResultKey(level,employee,legacy))||'null');
    if(result?.empNo===employee && result.level===level && Array.isArray(result.rows)) return result;
  }catch(error){}
  return null;
}

// 旧版第五关混合了两条路线，历史成绩只供查看和补传，不归入任一新版场景。
function refreshLegacyFifth(employee){
  const button=$('legacyFifthBtn'),note=$('legacyFifthNote');
  button.hidden=note.hidden=true;
  button.onclick=null;
  if(LEVEL.id!=='L5'||!/^\d{6}$/.test(employee))return;
  try{
    const old=JSON.parse(localStorage.getItem(LEVEL.progKey));
    note.hidden=old?.empNo!==employee||!!readTrainingProgress(LEVEL);
  }catch{}
  const record=readPracticeHistory('L5',employee,true);
  if(!record)return;
  const count=pendingResults('L5',employee,true).length;
  button.hidden=false;
  button.textContent='查看第五关旧版成绩'+(count?' · '+count+' 局待同步':'');
  button.onclick=()=>renderTrainingResult({...record,legacy:true,archived:true,
    upload:{state:'local',message:'第五关旧版记录，不计入新版场景。'}});
}
function refreshPracticeHistory(){
  const button=$('practiceResultBtn');
  const employee=$('empInput').value.trim();
  refreshLegacyFifth(employee);
  let result=null;
  for(const card of document.querySelectorAll('[data-level]')){
    const record=readPracticeHistory(card.dataset.level,employee);
    card.querySelector('.level-complete').hidden=!(record && !record.reason);
    if(card.dataset.level===LEVEL.id) result=record;
  }
  button.hidden=!result;
  button.replaceChildren();
  button.onclick=null;
  if(!result) return;

  const title=document.createElement('b');
  title.textContent='查看最近成绩';
  const detail=document.createElement('span');
  const count=pendingResults(result.level,employee).length;
  detail.textContent='得分 '+fmt(result.score)+' / '+fmt(result.total)+(count?' · '+count+' 局待同步':'');
  button.append(title,detail);
  button.onclick=()=>renderTrainingResult({
    ...result,archived:true,upload:{state:'local',message:'此成绩为本机保存的练习记录。'}
  });
}

function showPendingResults(result){
  const anchor=document.querySelector('.result-sheet .result-local');
  if(!anchor)return;
  for(const record of pendingResults(result.level,result.empNo,result.legacy)){
    const box=document.createElement('section');
    box.className='result-sync';
    const label=document.createElement('div');
    const retry=document.createElement('button');
    retry.className='ghost';
    retry.textContent='重试上传';
    box.append(label,retry);
    anchor.after(box);
    const paint=()=>{
      box.dataset.status=record.upload.state;
      label.textContent=fmt(record.score)+' / '+fmt(record.total)+' 分 · '+mmss(record.payload.duration_s)+' · '+(record.upload.message||'待同步');
      retry.hidden=record.upload.state!=='retry';
    };
    retry.onclick=async()=>{
      const task=uploadTrainingResult(record);
      paint();
      await task;
      paint();
      refreshPracticeHistory();
    };
    paint();
  }
}

/* 结算数据绑定局次，专项重练可临时切换训练状态。 */
function finalizeTrainingResult(reason=''){
  const owner=state;
  owner.finished=true;
  clearInterval(window.__hgTimer);
  clearToast();
  if(reason) AudioFX.alarm(); else AudioFX.win();

  const duration=elapsedSec();
  const score=effScore();
  const assessment=isAssessment();
  const rows=stepReview().map(row=>({
    ...row,
    completed:owner.completedSteps?.includes(row.id) || (assessment && assessmentCompleted.has(row.id)),
    brief:NODES[row.id].brief||NODES[row.id].desc||row.title,
    explanation:learningExplanation(NODES[row.id],row.id),
    events:(owner.operationJournal||[]).filter(event=>event.step===row.id),
    mistakes:owner.errorLog.filter(event=>event.step===row.id)
  }));
  const result={
    level:LEVEL.id, title:LEVEL.fullTitle, scenario:scenarioSummary(), empNo:owner.empNo, name:owner.name,
    duration, score, total:TOTAL_SCORE, errors:owner.errors, reason, rows, assessment,
    style:owner.practiceStyle, grade:gradeText(gradeOf()), lastStep:owner.current
  };
  let localSaved=false;
  if(assessment) localSaved=saveAssessmentResult(reason||'完成',duration);
  else {
    try{
      localStorage.setItem(practiceResultKey(result.level,result.empNo),JSON.stringify(result));
      localSaved=true;
    }catch(e){}
  }
  removeTrainingProgress();
  if(!assessment && !reason && owner.token && owner.token!=='local' && owner.attemptId){
    const nonce=crypto.getRandomValues(new Uint8Array(16));
    result.payload={
      emp_no:owner.empNo,token:owner.token,attempt_id:owner.attemptId,
      total:result.total,score,errors:result.errors,duration_s:duration,
      passed:!owner.failedHard && score/result.total>=0.6,steps:owner.errorLog.map(e=>e.step),
      submission_id:Array.from(nonce,value=>value.toString(16).padStart(2,'0')).join('')
    };
    result.queued=keepPending(result);
    result.upload={state:'pending',message:'正在提交本局成绩…'};
  }else{
    result.upload={state:'local',message:localSaved?'记录已保存在本机。':'浏览器存储不可用，本次记录仅在当前页面可查看。'};
  }
  owner.result=result;
  renderTrainingResult(result);
  if(result.payload) uploadTrainingResult(result);
}

function resultStep(row,archived){
  const reviewed=row.completed || row.s>0 || row.mistakes.length || row.events.length;
  const doorText=value=>esc(String(value??'').replace(/\b(\d{1,2})#/g,'$1A'));
  const warning=row.mistakes.length>0 || (row.score>0 && row.s<row.score);
  const mark=row.score>0 ? fmt(row.s)+' / '+fmt(row.score)+' 分'
    : row.completed ? '已确认' : reviewed ? '未完成确认' : '未到达';
  return `<details class="result-step">
    <summary><span class="result-step-id">${esc(row.id)}</span><span class="result-step-title"><b>${doorText(row.title)}</b>
      ${row.mistakes.length?'<small>失误 '+row.mistakes.length+' 次</small>':''}</span>
      <span class="result-step-mark ${warning?'needs-review':''}">${mark}</span></summary>
    <div class="result-step-body">
      <p><b>现场现象</b> ${doorText(row.brief)}</p>
      ${row.events.length?'<p><b>本次操作</b></p><ul>'+row.events.map(event=>'<li>'+doorText(event.label)+' · '+doorText(event.result)+'</li>').join('')+'</ul>':''}
      ${row.mistakes.map(event=>'<p class="result-error">'+doorText([event.action,event.msg].filter(Boolean).join(' · '))+'</p>').join('')}
      <p><b>处置原因</b> ${doorText(row.explanation)}</p>
      ${archived?'':`<button class="ghost" onclick="startLearningSegment('${esc(row.id)}')">重练此步及前置步骤</button>`}
    </div>
  </details>`;
}

function renderTrainingResult(result){
  const mode=result.assessment?'考核':result.style==='independent'?'独立练习':'引导练习';
  const priority=result.rows.find(row=>row.mistakes.length)||
    result.rows.find(row=>row.score>0 && row.s<row.score);
  const practiceStep=result.archived?null:result.reason?result.lastStep:priority?.id;
  const scorePercent=Math.max(0,Math.min(100,result.score/result.total*100));
  const uploadSection=(result.payload||result.assessment)
    ? '<section id="uploadStatus" class="result-sync" aria-live="polite"></section>'
    : '<p class="result-local">'+esc(result.upload.message)+'</p>';
  showModal(`
    <div class="modal result-sheet ${result.reason?'result-veto':''}" role="dialog" aria-modal="true" aria-labelledby="resultTitle">
      <div class="result-scroll">
        <header class="result-hero">
          <div class="result-context"><span>${esc(LEVELS[result.level].name)}</span><span>${mode}</span></div>
          <h2 id="resultTitle" tabindex="-1">${result.reason?'处置未通过':'处置完成'}</h2>
          <p>${esc(result.title)}${result.empNo?' · '+esc(result.empNo):''}${result.name?' '+esc(result.name):''}</p>
          <div class="result-score-line"><div><strong>${fmt(result.score)}</strong><span> / ${fmt(result.total)} 分</span></div>
            <span class="result-grade">${esc(result.grade)}</span></div>
          <div class="result-meter" style="--score:${scorePercent}%" aria-hidden="true"></div>
          <p class="result-scenario">${esc(result.scenario)}</p>
          <dl class="result-stats"><div><dt>用时</dt><dd>${mmss(result.duration)}</dd></div>
            <div><dt>失误</dt><dd>${result.errors} 次</dd></div></dl>
        </header>
        <div class="result-content">
          ${result.reason?'<p class="result-reason">'+esc(result.reason)+'</p>':''}
          ${uploadSection}
          <section class="result-review" aria-labelledby="resultReviewTitle">
            <h3 id="resultReviewTitle">处置复盘</h3>
            ${practiceStep?`<div class="result-priority"><p><b>优先重练</b> ${esc(practiceStep+' '+(result.rows.find(row=>row.id===practiceStep)?.title||''))}</p>
            <button class="ghost" onclick="startLearningSegment('${esc(practiceStep)}')">开始专项重练</button></div>`:''}
            <div class="result-steps">${result.rows.map(row=>resultStep(row,result.archived)).join('')}</div>
          </section>
          ${result.payload?'<section class="result-board"><h3>本场景排行榜</h3><div id="boardStatus"></div></section>':''}
        </div>
      </div>
      <footer class="result-footer">
        <p id="resultActionStatus" aria-live="polite"></p>
        ${result.archived?'<button class="ghost result-close" onclick="closePracticeHistory()">关闭成绩</button>':`
        <button class="ghost" onclick="backHome()">返回首页</button>
        <button id="resultRestart" onclick="restart()">${result.assessment?'再考一局':'再练一局'}</button>`}
      </footer>
    </div>`);
  if(result.archived)showPendingResults(result);
  paintResultUpload(result);
  $('resultTitle').focus({preventScroll:true});
}

function paintResultUpload(result){
  if(state.result!==result || !$('uploadStatus')) return;
  const {state:status,message}=result.upload;
  const box=$('uploadStatus');
  box.dataset.status=status;
  const keyboardRetry=box.contains(document.activeElement);
  box.innerHTML='<div><b>'+({pending:'上传中',retry:'待同步',blocked:'未同步',synced:'已同步',local:'本机考核记录'}[status])+
    '</b><p>'+esc(message)+'</p></div>'+
    (status==='retry'?'<button id="retryResultUpload" class="ghost" onclick="uploadTrainingResult(state.result)">重试上传</button>':'');
  if(keyboardRetry){
    const target=$('retryResultUpload')||box;
    target.tabIndex=target===box?-1:0;
    target.focus({preventScroll:true});
  }
  const board=$('boardStatus');
  if(!board) return;
  if(result.board?.items.length){
    board.innerHTML='<ol>'+result.board.items.map(item=>'<li><span>'+esc(item.emp_no+' '+(item.name||''))+
      '</span><span>'+fmt(item.best)+' 分 · '+mmss(item.best_time)+'</span></li>').join('')+'</ol>';
  }else if(result.board){
    board.textContent=result.board.message||'本场景暂无上榜记录。';
  }else{
    board.textContent=status==='synced'?'正在获取排名…':'成绩同步后显示排名。';
  }
}

// 同一局的结算页和历史记录可能同时请求重试，共用正在进行的提交。
const uploadsInFlight=new Map();
async function uploadTrainingResult(result){
  if(!result?.payload || result.sending || !['pending','retry'].includes(result.upload.state))return;
  const id=result.payload.submission_id;
  const existing=uploadsInFlight.get(id);
  if(existing){
    result.upload={state:'pending',message:'正在提交本局成绩…'};
    await existing.task;
    result.upload=existing.result.upload;
    paintResultUpload(result);
    return;
  }
  const task=submitTrainingResult(result);
  uploadsInFlight.set(id,{task,result});
  try{await task;}finally{uploadsInFlight.delete(id);}
}
async function submitTrainingResult(result){
  result.sending=true;
  result.upload={state:'pending',message:'正在提交本局成绩…'};
  paintResultUpload(result);
  const payload=result.payload;
  try{
    const submit=async ()=>{
      const {emp_no,token,attempt_id}=payload;
      // 确认服务器已有该局的进度，即使之前的进度请求未到达。
      await postTraining('/attempt/progress',{emp_no,token,attempt_id,step:result.lastStep,score:result.score});
      return postTraining('/attempt/finish',payload);
    };
    let data;
    try{
      if(!payload.token)payload.token=(await postTraining('/enter',{emp_no:payload.emp_no})).token;
      data=await submit();
    }catch(error){
      if(error.status!==401) throw error;
      const login=await postTraining('/enter',{emp_no:payload.emp_no});
      payload.token=login.token;
      if(state.result===result) state.token=login.token;
      data=await submit();
    }
    const parts=[data.score==null?'本局成绩已记录':'入库得分 '+fmt(data.score)+' / '+fmt(result.total)];
    if(data.passed===false) parts.push('本局未达到上榜条件');
    if(data.best!=null && data.rank!=null) parts.push('同场景最好 '+fmt(data.best)+' 分 · 第 '+data.rank+' 名');
    result.upload={state:'synced',message:parts.join('。')+'。'};
  }catch(error){
    if(error.status===409){
      result.upload={state:'synced',message:'服务器已有本局的结算记录。'};
    }else{
      const retry=!error.status || error.status===200 || error.status===408 || error.status===429 || error.status>=500;
      result.upload={state:retry?'retry':'blocked',message:retry
        ? (result.queued===false?'本机无法保存补传记录，请留在此页重试。':'暂时无法确认成绩是否入库，可在「查看最近成绩」中重试。')
        : (error.message||'服务器无法接收本局成绩。')};
    }
  }finally{
    result.sending=false;
    paintResultUpload(result);
  }
  if(result.upload.state!=='synced') return;
  try{localStorage.removeItem(pendingKey(result));}catch(e){}
  if(result.archived || !state.started)refreshPracticeHistory();
  if(result.archived)return;
  try{
    const query=new URLSearchParams({limit:8,level:result.level,total:result.total});
    const {response,data}=await fetchTrainingJson(API+'/leaderboard?'+query,{cache:'no-store'});
    if(!response.ok || !Array.isArray(data.items)) throw new Error();
    result.board={items:data.items};
  }catch(e){
    result.board={items:[],message:'排行榜暂时不可用。'};
  }
  paintResultUpload(result);
}

function closePracticeHistory(){
  closeModal();
  ($('practiceResultBtn').hidden?$('legacyFifthBtn'):$('practiceResultBtn')).focus();
}
document.querySelector('.start-ver').textContent='v'+document.querySelector('meta[name="version"]').content+(document.querySelector('meta[name="variant"]')?' · 方案'+document.querySelector('meta[name="variant"]').content:'');
