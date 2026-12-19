/* 八关外观路由：所有业务动作继续交由原处理器判定。 */
function rfRadarBypass(name){
 const select=/_select$/.test(name),x=480,y=277;
 const label=(id,text,a,b)=>select?rfDialChoice(id,text,a,b,19,'#20271f'):rfText(a,b,text,23,'#20271f');
 return rfSvg(doorLabel(4)+'门间隙探测器独立雷达开关，雷达自动与雷达旁路',`
 <rect width="960" height="540" fill="#25372d"/>
 <rect x="26" y="27" width="908" height="74" fill="#d5d3bd"/><circle cx="188" cy="60" r="24" fill="url(#rfSteel)" stroke="#566056" stroke-width="4"/><path d="M177 51h22l-11 18z" fill="#62695b"/>
 <path d="M26 106h908" stroke="#1b2520" stroke-width="12"/>
 <rect x="26" y="117" width="908" height="301" fill="url(#rfSteel)" stroke="#647063" stroke-width="3"/><rect x="26" y="117" width="908" height="301" fill="url(#rfGrain)"/>
 <path d="M344 328a145 145 0 1 1 272 0l-44-16a98 98 0 1 0-184 0z" fill="#eeeee2"/>
 ${label('radar_auto','雷达自动',480,177)}${label('detector_bypass','雷达旁路',615,230)}${rfLock(x,y,true)}
 ${select?`<g id="bypassKey" class="rf-key-anchor" data-x="${x}" data-y="${y}"></g>`:rfTray('bypassKey')}
 ${rfText(447,453,doorLabel(4)+'门 · 间隙探测器旁路开关',20,'#e0e6d4')}
 ${rfText(407,489,select?'点击档位标签转动钥匙':'点击或拖动钥匙，插入雷达开关锁孔',15,'#cbd6bf')}`);
}
function rfGap(name,action='check_gap'){
 const select=/_select$/.test(name),key=/_key$/.test(name),f=sceneFacts(),bypass=f.gapBypass;
 const alarm=LEVEL.id!=='L3' && !bypass;
 const monitorAction=action==='check_gap'&&!select&&!key?rfAction:(_id,_label,body)=>body;
 const start=activeDoors?.first??1,side=activeDoors?.side??'A';
 const cells=Array.from({length:8},(_,i)=>{
   const label=(start+i)+side;
   const color=alarm&&label===doorLabel(4)?'#b2493a':'#5f8277';
   return `<rect x="${135+i*85}" y="146" width="64" height="66" fill="${color}" stroke="#bcc9ba"/>${rfText(167+i*85,191,label,15)}`;
 }).join('');
 const monitor=monitorAction(action,LEVEL.id==='L3'?'检查间隙探测器是否报警':'确认间隙探测报警段位',`<rect x="95" y="77" width="770" height="207" rx="4" fill="#172c29" stroke="#819183" stroke-width="5"/><rect x="110" y="92" width="740" height="176" fill="${bypass?'#355957':'#384b50'}"/>${rfText(480,126,'间隙探测监控',22)}${cells}${rfText(480,246,LEVEL.id==='L3'?'间隙探测正常':bypass?'间隙探测已旁路':f.obstacle?doorLabel(4)+' 门间隙探测报警':doorLabel(4)+' 门报警待核对 · 异物已移除',17)}`);
 const options=select?rfDialChoice('bypass_auto','自动',795,314,17)+rfDialChoice('bypass_on','旁路',864,399,17):rfText(795,314,'自动',17)+rfText(864,399,'旁路',17);
 const lock=rfLock(795,365,key||select);
 return rfSvg('间隙探测器盘，整侧旁路与站台门LCB旁路为不同设备',`<rect width="960" height="540" fill="#26382f"/><rect x="35" y="35" width="890" height="437" fill="url(#rfSteel)"/><rect x="48" y="48" width="864" height="411" fill="url(#rfBlack)"/>${monitor}${rfLamp(136,365,'间隙探测','red',alarm)}${rfLamp(302,365,'手动探测','green')}${rfLamp(468,365,'故障隔离','amber')}${rfLamp(634,365,'故障消除','amber')}${options}${!key&&!select&&action==='detector_bypass'?rfAction('detector_bypass','探测器整侧旁路',lock+`<rect x="747" y="323" width="155" height="96" fill="transparent" pointer-events="all"/>`):lock}${rfText(795,440,'整侧旁路',16)}${select?'<g id="bypassKey" class="rf-key-anchor" data-x="795" data-y="365"></g>':key?rfTray('bypassKey'):''}${rfText(432,506,'间隙探测器 · '+(key||select?'钥匙旁路操作':'核对报警与旁路状态'),16,'#c5d1b9')}`);
}
const rfFirstScene=sceneFor;
function rfGuideActions(svg){return svg.replace('</svg>',[['gesture','做引导动作'],['announce','使用引导用语'],['hurry','催促上车']].map(([id,label],i)=>rfAction(id,label,`<rect x="${534+i*137}" y="494" width="129" height="34" rx="4" fill="#2e483a" stroke="#a0b393"/>${rfText(598+i*137,516,label,12)}`)).join('')+'</svg>');}
sceneFor=function(name,node=NODES[state.current]){
 Cinema.scene=name;
 if(LEVEL.id==='L1')return rfFirstScene(name,node);
 const f=sceneFacts(),multi=['L3','L4'].includes(LEVEL.id);
 const opened=(defaultOpen=false)=>Array.from({length:8},(_,i)=>i+1).filter(d=>f.doors[d]?.body==='开启'||(!f.doors[d]?.body&&defaultOpen));
 const unresolvedOpenFaults=()=>CAR_DOORS.flat().filter(n=>!f.doors[n]?.body||f.doors[n].body==='卡住');
 const common={multi,protectedArea:f.fence,trainPresent:!f.trainClear&&(['L2','L3','L4','L5','L8'].includes(LEVEL.id))};
 if(name==='psl')return rfSignal();
 if(name==='ibp'||name==='locklight'){
  let svg=rfIBP(name);
  if(LEVEL.id==='L8'&&name==='ibp')svg=svg.replace('</svg>',rfAction('observe_ibp','确认关闭锁紧灯和间隙探测显示',`<rect x="666" y="362" width="239" height="79" fill="#473b35" stroke="#a18a60"/>${rfText(786,392,'间隙探测显示：报警',16)}${rfText(786,418,'点击核对盘面状态',13)}`)+'</svg>');
  return svg;
 }
 if(name==='psl_key'||name==='psl_select'||/^interlock_(panel|key|select)$/.test(name)||name==='train')return rfPSL(name);
 if(/^(lcb|bypass|ed_bypass|br_bypass)_(key|select)$/.test(name))return rfLCB(name);
 if(name==='radar_key'||name==='radar_select')return rfRadarBypass(name);
 if(name==='gap')return rfGap(name);
 if(name==='l5_alarm')return rfGap(name,'detector_bypass');
 if(name==='ibp2')return cPanelView(rfBaseScene(name,node),name); // 未提供站台门模块全貌，保留原整侧操作布局。
 if(['door_stuck','door_stuck_confirm','doors_locked'].includes(name))return rfStation({...common,closed:true,faultOpen:false,neighborOpen:name!=='doors_locked',faultDoors:name==='doors_locked'?[]:[4],boarding:true,confirmable:name==='door_stuck_confirm'});
 if(/^l3_/.test(name))return rfStation({...common,openDoors:opened(true),faultDoors:opened(true),pick:!!node.pickDoor,note:'两节车厢 · 8 道滑动门'});
 if(/^l4_/.test(name))return rfStation({...common,openDoors:opened(),faultDoors:unresolvedOpenFaults(),boarding:['4.1','4.2','4.7b','4.7c','4.12b'].includes(state.current),pick:!!node.pickDoor,pickOpen:!!node.pickDoor&&name!=='l4_pick_close',note:name==='l4_stuck'?doorLabel((f.firstTrain || FIRST_TRAIN)[1])+' 门仍卡住':'两节车厢 · 8 道滑动门'});
 if(/^l5_/.test(name))return rfStation({...common,faultOpen:f.doors[4]?.body!=='关闭',obstacle:f.obstacle,faultDoors:f.obstacle&&!f.doors[4]?.body?[4]:[],note:f.obstacle?'门缝夹有异物，门体未合拢':'异物已移除，继续核对锁紧与探测状态'});
 if(/^ed_(open|open2|train|closed)$/.test(name))return rfStation({closed:true,faultOpen:false,emergencyFault:name!=='ed_closed',openDoors:name==='ed_train'?[1,2]:[],protectedArea:f.fence,trainPresent:name==='ed_train'||branchSettings.train==='present',note:doorLabel(1)+' 滑动门 · '+(activeDoors?.location??'E1')+' 应急门 · '+doorLabel(2)+' 滑动门'});
 if(/^br_(broken|clean|taped|fenced)$/.test(name))return rfStation({...common,openDoors:opened(),broken:true,taped:f.tape,debris:f.debris,note:f.debris?'玻璃破裂 · 轨面碎片尚未清理':f.tape?'轨面已清理 · 门体已加固':'轨面已清理 · 门体待加固'}).replace('</svg>',rfAction('glass_push','推碰破裂玻璃',`<rect x="394" y="164" width="170" height="225" fill="transparent" pointer-events="all"/>`)+'</svg>');
 if(state.current==='8.7' && name==='in_stopped'){
  const open=state.completed.includes('t_open') && !state.completed.includes('t_close');
  const note=open?(f.obstacle?doorLabel(4)+' 门已拉开 · 间隙内有异物':'异物已移除 · 待拉合'):doorLabel(4)+' 门已关闭 · 间隙探测报警';
  return rfStation({...common,faultOpen:open,showGap:true,gapItem:open && f.obstacle,note});
 }
 if(/^in_/.test(name))return rfStation({...common,showGap:common.trainPresent,faultOpen:f.doors[4]?.body!=='关闭',faultDoors:!f.doors[4]?.body?[4]:[],note:f.trainClear?'列车已出清站台':f.obstacle?'列车在站台中部紧急制动停车 · 间隙报警':'异物已移除，继续核对发车条件'});
 if(name==='guide')return rfGuideActions(rfStation({...common,closed:true,boarding:LEVEL.id==='L4',openDoors:LEVEL.id==='L4'?opened():[],faultDoors:LEVEL.id==='L4'?unresolvedOpenFaults():[],guiding:state.completed.includes('gesture')}));
 if(name==='train_depart')return rfStation({...common,closed:true,openDoors:LEVEL.id==='L3'?opened(true):[],faultDoors:LEVEL.id==='L3'?opened(true):LEVEL.id==='L4'?unresolvedOpenFaults():[],departed:true});
 if(name==='protect')return rfBaseScene(name,node).replaceAll('fill="#0a1120"','fill="#3c4c3e"').replaceAll('fill="#1a2438"','fill="#a4ad9c"').replaceAll('fill="#dbe7f8"','fill="#243c37"').replaceAll('fill="#05080f"','fill="#172b27"');
 return rfBaseScene(name,node);
};
const SECOND_CAR_OFFSET=870;
function rfPanTo(offset,instant=false){
 const world=$('scene').querySelector('#rfDoorWorld');
 if(!world) return;
 Cinema.pan=offset;
 const transform='translate('+(-offset)+' 0)';
 if(instant)world.style.transition='none';
 world.setAttribute('transform',transform);
 if(instant){
  world.getBoundingClientRect();
  world.style.removeProperty('transition');
 }
 $('scene').querySelector('#rfDoorFences')?.setAttribute('transform',transform);
 cUpdateCamera();
}
const rfAllBind=bindSceneClicks;
bindSceneClicks=function(node){
 rfAllBind(node);
 if($('scene').querySelector('#rfDoorWorld')){
  const task=node.pickDoor;
  const order=task && platformOrder(task);
  const next=order?.[sceneFacts().picked.length]??order?.at(-1);
  rfPanTo(next>4||state.current==='4.7c'?SECOND_CAR_OFFSET:0,true);
 }
};
// 下一步之前刷新已观测到的现场，不把移除异物误画成门体已关闭。
const rfAllHandle=handleMulti;
handleMulti=function(act,el){const owner=state,step=state.current,before=state.completed.includes(act.id),out=rfAllHandle(act,el);if(owner===state&&step===state.current&&!before&&state.completed.includes(act.id)&&step!=='7.9'&&/^(br_|l5_|in_|ed_)/.test(NODES[step]?.scene)){const n=NODES[step];$('scene').innerHTML=sceneFor(n.scene,n);bindSceneClicks(n);bindKeyDrag(n);}return out;};
document.querySelector('.start-ver').textContent=RF_VERSION+' · 八关实物场景版';
