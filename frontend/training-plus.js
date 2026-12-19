/* 学习表现层：不改变节点、提示策略、评分、授权或考核判定。 */
const TRAINING_PLUS_VERSION='1.21.0';
const plusFresh=freshState;
freshState=function(...args){const s=plusFresh(...args);s.operationJournal=[];return s;};
const plusFeedback=document.createElement('div');plusFeedback.id='operationFeedback';plusFeedback.hidden=true;plusFeedback.setAttribute('role','status');plusFeedback.setAttribute('aria-live','polite');$('actions').before(plusFeedback);
function plusShowFeedback(){
 const event=(state.operationJournal||[]).at(-1);
 plusFeedback.hidden=!event||event.step!==state.current||state.finished;
 if(!plusFeedback.hidden)plusFeedback.innerHTML='<b>刚才的操作</b><span>'+esc(event.label)+'</span><p>'+esc(event.result)+'</p>';
}
function plusRecord(id,node,doorIndex){
 const step=state.current,journal=state.operationJournal||(state.operationJournal=[]);
 const act=[...(node.correctActions||[]),...(node.actions||[]),...(node.keyFlow?.options||[])].find(a=>a.id===id);
 const label=act?.label||({bypass_on:step==='8.8'?'间隙探测旁路':'站台门旁路',lcb_manual_close:'LCB手动关',lcb_manual_open:'LCB手动开',pick_door:doorLabel(doorIndex+1)+'门逐门操作'}[id])||simulationActionLabel({id})||'现场操作';
 let result=act?.feedback||'本次操作已记录。';
 if(id==='bypass_on')result=step==='8.8'?'雷达开关已转至旁路位；本次操作对象为间隙探测器。':'LCB旁路开关已转至旁路位。';
 if(id==='lcb_manual_close'||id==='lcb_manual_open'){
  const f=sceneFacts(),targets=Object.entries(f.doors).filter(([,d])=>d.body);
  result='钥匙已转至'+(id==='lcb_manual_close'?'手动关':'手动开')+'位。'+targets.map(([n,d])=>doorLabel(n)+'门：'+d.body).join('；');
 }
 if(id==='t_open')result='T型钥匙已手动拉开门体，异物仍待移除。';
 if(id==='t_remove')result='异物已移除；门体仍须按当前步骤拉合。';
 if(id==='t_close')result='门体已手动拉合，继续核对原流程要求的状态。';
 if(id==='pick_door')result=doorLabel(doorIndex+1)+' 门 · '+node.pickDoor.operation+' · '+sceneFacts().doors[doorIndex+1].body;
 if(!journal.some(e=>e.step===step&&e.id===id&&e.doorIndex===doorIndex))journal.push({step,id,doorIndex,label,result});
 plusShowFeedback();
}
const plusSceneAction=recordSceneAction;
recordSceneAction=function(id,node,doorIndex){plusSceneAction(id,node,doorIndex);plusRecord(id,node,doorIndex);};
const plusRender=render;
render=function(){plusRender();plusShowFeedback();};
const plusResume=resumeGame;
resumeGame=function(){let journal=[];try{journal=JSON.parse(localStorage.getItem(PROG_KEY)||'null')?.operationJournal||[];}catch(e){}plusResume();if(state.started){state.operationJournal=journal;plusShowFeedback();}};
const plusReport=renderReport;
renderReport=function(node,wrap){plusReport(node,wrap);const submit=[...wrap.querySelectorAll('button')].find(b=>b.textContent==='提交汇报');if(!submit)return;const original=submit.onclick;
 submit.onclick=()=>{const owner=state,step=state.current,labels=[...wrap.querySelectorAll('input:checked')].map(i=>node.items.find(it=>it.id===i.value)?.label).filter(Boolean);original();if(owner===state){(state.operationJournal||(state.operationJournal=[])).push({step,id:'submitted_report',label:'提交现场汇报',result:labels.length?labels.join('；'):'未选择汇报内容'});}};
};
// 设备专项使用独立状态和事件，只能从首页进入，不复用八关动作提交入口。
const EquipmentLab={open:false,index:0,stage:'device',device:null,errors:0,completed:0,angle:0};
const labCases=[
 {device:'radar',prompt:'辨认并操作间隙探测器雷达旁路。',position:'雷达旁路',x:480,y:277,angle:45,why:'雷达旁路的对象是间隙探测器；LCB旁路对应站台门，不能互相代替。'},
 {device:'lcb',prompt:'辨认并操作站台门LCB旁路。',position:'旁路',x:280,y:246,angle:70,why:'LCB旁路开关与手动开关在同一盘面，旁路在左、手动控制在右。'},
 {device:'psl',prompt:'辨认PSL互锁解除开关并转到允许位。',position:'允许',x:777,y:335,angle:55,why:'PSL互锁解除与左侧PSL操作允许为两个开关。本专项只练设备辨认，实际操作仍须完成关卡规定的前置条件。'}
];
const labLayer=document.createElement('div');labLayer.id='equipmentLab';labLayer.hidden=true;labLayer.setAttribute('role','dialog');labLayer.setAttribute('aria-modal','true');labLayer.setAttribute('aria-label','设备辨认专项');document.body.append(labLayer);
const labEntry=document.createElement('button');labEntry.id='equipmentLabEntry';labEntry.className='plus-lab-entry';labEntry.textContent='设备辨认专项';$('manualBtnStart').after(labEntry);labEntry.onclick=()=>openEquipmentLab();
function labSvg(device,prefix,interactive=false){
 let svg=device==='radar'?rfRadarBypass('br_bypass_key'):device==='lcb'?rfLCB('bypass_key'):rfPSL('interlock_key');
 svg=svg.replace(/\bid="([^"]+)"/g,(_,id)=>'id="'+prefix+id+'"').replace(/url\(#([^)]+)\)/g,(_,id)=>'url(#'+prefix+id+')').replace(/\sdata-(action|drag)="[^"]*"/g,'');
 svg=svg.replace(/<text\b[^>]*>[^<]*(?:点击|拖动|转动钥匙)[^<]*<\/text>/g,'');
 if(!interactive)return svg;
 const c=labCases[EquipmentLab.index];
 let hotspots=[{x:c.x,y:c.y,correct:true}];
 if(device==='lcb')hotspots.push({x:670,y:246,correct:false});
 if(device==='psl')hotspots.push({x:160,y:335,correct:false});
 svg=svg.replace('</svg>',hotspots.map(p=>'<circle data-lab-lock="'+(p.correct?'correct':'wrong')+'" cx="'+p.x+'" cy="'+p.y+'" r="42" fill="transparent" stroke="#e6cd80" stroke-width="3" stroke-dasharray="5 4" pointer-events="all"/>').join('')+(EquipmentLab.stage!=='lock'?'<g class="plus-lab-key" style="transform-origin:'+c.x+'px '+c.y+'px;transform:rotate('+EquipmentLab.angle+'deg)" pointer-events="none">'+rfMountedKey({x:c.x,y:c.y})+'</g>':'')+'</svg>');
 return svg;
}
function openEquipmentLab(){
 if(state.started&&!state.finished){toast('请先完成当前关卡，再进入设备专项');return;}
 $('app').inert=true;Object.assign(EquipmentLab,{open:true,index:0,stage:'device',device:null,errors:0,completed:0,angle:0,session:(EquipmentLab.session||0)+1});labLayer.hidden=false;renderEquipmentLab();labLayer.querySelector('[data-lab-close]').focus();
}
function closeEquipmentLab(){$('app').inert=false;EquipmentLab.open=false;labLayer.hidden=true;labLayer.innerHTML='';labEntry.focus();}
function renderEquipmentLab(message=''){
 const c=labCases[EquipmentLab.index];
 const top='<div class="plus-lab-shell"><header><div><b>设备辨认专项</b><p>独立练习，不计入八关成绩。操作前提请以原关卡为准。</p></div><button data-lab-close>返回</button></header>';
 if(EquipmentLab.stage==='done'){labLayer.innerHTML=top+'<h2>设备专项完成</h2><p>已完成3项设备辨认、锁孔选择和转档练习。</p><p>本次误选 '+EquipmentLab.errors+' 次，可重新练习巩固。</p><button data-lab-restart>再练一次</button></div>';}
 else{
  let content='';
  if(EquipmentLab.stage==='device')content='<div class="plus-device-grid">'+['radar','lcb','psl'].map((d,i)=>'<button data-lab-device="'+d+'" aria-label="选择设备'+(i+1)+'">'+labSvg(d,'lab'+i+'-')+'<span>选择设备 '+(i+1)+'</span></button>').join('')+'</div>';
  else{
   content='<div class="plus-lab-scene">'+labSvg(EquipmentLab.device,'lab-main-',true)+'</div>';
   if(EquipmentLab.stage==='position')content+='<div class="plus-lab-options">'+(c.device==='radar'?['雷达自动','雷达旁路']:c.device==='lcb'?['正常','旁路']:['禁止','允许']).map(label=>'<button data-lab-position="'+label+'">'+label+'</button>').join('')+'</div>';
   if(EquipmentLab.stage==='complete')content+='<p class="plus-lab-explanation">'+esc(c.why)+'</p><button data-lab-next>'+(EquipmentLab.index===2?'查看专项结果':'下一设备')+'</button>';
  }
  labLayer.innerHTML=top+'<h2>第'+(EquipmentLab.index+1)+'项 · '+esc(c.prompt)+'</h2><p class="plus-lab-instruction">'+(EquipmentLab.stage==='device'?'先选择对应设备':EquipmentLab.stage==='lock'?'点击对应的钥匙锁孔':EquipmentLab.stage==='position'?'钥匙已插入，选择目标档位':'操作完成')+'</p>'+content+'<p id="labFeedback" role="status" aria-live="polite">'+esc(message)+'</p></div>';
 }
 labLayer.querySelector('[data-lab-close]').onclick=closeEquipmentLab;
 labLayer.querySelector('[data-lab-restart]')?.addEventListener('click',openEquipmentLab);
 for(const b of labLayer.querySelectorAll('[data-lab-device]'))b.onclick=()=>{if(b.dataset.labDevice!==c.device){EquipmentLab.errors++;$('labFeedback').textContent='设备对象不符，再观察盘面名称和开关位置。';return;}EquipmentLab.device=c.device;EquipmentLab.stage='lock';renderEquipmentLab();};
 for(const b of labLayer.querySelectorAll('[data-lab-lock]'))b.onclick=()=>{if(EquipmentLab.stage!=='lock')return;if(b.dataset.labLock!=='correct'){EquipmentLab.errors++;$('labFeedback').textContent='这是另一个控制开关的锁孔，请核对操作对象。';return;}EquipmentLab.stage='position';renderEquipmentLab('钥匙已插入对应锁孔。');};
 for(const b of labLayer.querySelectorAll('[data-lab-position]'))b.onclick=()=>{if(b.dataset.labPosition!==c.position){EquipmentLab.errors++;$('labFeedback').textContent='当前任务目标为“'+c.position+'”，请重新选档。';return;}EquipmentLab.angle=c.angle;const key=labLayer.querySelector('.plus-lab-key');if(key)key.style.transform='rotate('+c.angle+'deg)';EquipmentLab.stage='turning';for(const btn of labLayer.querySelectorAll('[data-lab-position]'))btn.disabled=true;const session=EquipmentLab.session,index=EquipmentLab.index;setTimeout(()=>{if(!EquipmentLab.open||EquipmentLab.session!==session||EquipmentLab.index!==index||EquipmentLab.stage!=='turning')return;EquipmentLab.completed++;EquipmentLab.stage='complete';renderEquipmentLab('钥匙已转至'+c.position+'位。');},380);};
 labLayer.querySelector('[data-lab-next]')?.addEventListener('click',()=>{EquipmentLab.index++;EquipmentLab.stage=EquipmentLab.index===3?'done':'device';EquipmentLab.angle=0;renderEquipmentLab();});
}
labLayer.addEventListener('keydown',e=>{if(e.key==='Escape'){closeEquipmentLab();return;}if(e.key==='Tab'){const items=[...labLayer.querySelectorAll('button:not(:disabled)')];const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});
document.querySelector('.start-ver').textContent=TRAINING_PLUS_VERSION+' · 训练复盘与设备专项';
