/* 八关统一视觉：复用原节点、事件规则与配分，只呈现已发生的现场状态。 */
function staffFigure(x,y,scale=1,gesture=false){
  return `<g transform="translate(${x} ${y}) scale(${scale})" pointer-events="none"><ellipse cx="0" cy="65" rx="18" ry="5" fill="#07131c" opacity=".3"/><path d="M-7 32 L-9 61 M7 32 L11 61" stroke="#223a50" stroke-width="9" stroke-linecap="round"/><path d="M-12 6 Q0-1 12 6 L10 34 L-10 34 Z" fill="#60b6c6" stroke="#183a50" stroke-width="2"/><path d="M-7 5 L-5 29 M7 5 L5 29" stroke="#e9df8c" stroke-width="4"/><path d="M-12 10 L-19 30 M12 10 L${gesture?37:18} ${gesture?7:30}" stroke="#263e52" stroke-width="7" stroke-linecap="round"/><circle cy="-9" r="10" fill="#e2b999"/><path d="M-11-13 Q0-25 11-13 L12-9 L-12-9 Z" fill="#1b3c58"/><path d="M-13-10 L13-10" stroke="#263b4a" stroke-width="3"/><rect x="-3" y="10" width="6" height="10" rx="1" fill="#e5eef0"/></g>`;
}
function waitingPassenger(x,y,coat,walking=false){return `<g transform="translate(${x} ${y})" pointer-events="none"><g class="${walking?'v-walking':''}"><ellipse cx="0" cy="53" rx="13" ry="4" fill="#102333" opacity=".25"/><path d="M-4 28 L-6 51 M5 28 L8 51" stroke="#283d4c" stroke-width="6" stroke-linecap="round"/><path d="M-9 5 Q0-1 9 5 L8 31 L-8 31 Z" fill="${coat}"/><path d="M-9 8 L-12 28 M9 8 L12 27" stroke="${coat}" stroke-width="5" stroke-linecap="round"/><rect x="10" y="25" width="11" height="16" rx="3" fill="#9b7a59"/><circle cy="-6" r="7" fill="#e0bca2"/><path d="M-7-8 Q-3-19 6-10 L7-4 L3-9 L-7-4 Z" fill="#283943"/></g></g>`;}
function uIronFence({left=362,right=490,back=375,front=455,flare=14}={}){
  const panel=(part,x1,y1,x2,y2)=>{
    const rail=h=>`<path d="M${x1} ${y1-h} L${x2} ${y2-h} L${x2} ${y2-h+9} L${x1} ${y1-h+9} Z" fill="#efc752" stroke="#9d7527" stroke-width="1.4"/>`;
    const bars=Array.from({length:6},(_,i)=>{const t=(i+1)/7,x=x1+(x2-x1)*t,y=y1+(y2-y1)*t;return `<path d="M${x} ${y-37} L${x} ${y-10}" stroke="#dfb542" stroke-width="3"/>`;}).join('');
    return `<g data-fence-part="${part}"><path d="M${x1} ${y1} L${x2} ${y2}" stroke="#102733" stroke-width="9" opacity=".35"/><path d="M${x1} ${y1+1} V${y1-45} M${x2} ${y2+1} V${y2-45}" stroke="#e4b943" stroke-width="5"/>${bars}${rail(42)}${rail(14)}<path d="M${x1-7} ${y1+2} H${x1+7} M${x2-7} ${y2+2} H${x2+7}" stroke="#b58b32" stroke-width="4"/></g>`;
  };
  return `<g pointer-events="none" role="img" aria-label="三块铁马连接成U型，左右纵向，外侧横向，开口朝向故障门">${panel('left',left,back,left-flare,front)}${panel('right',right,back,right+flare,front)}${panel('front',left-flare,front,right+flare,front)}</g>`;
}
function visualStation({closed=false,departed=false,protectedArea=false,guiding=false,confirmable=false,doorCount=8,doorOffset=0,openDoors=null,faultDoors=[4],pick=false,pickOpen=false,obstacle=false,broken=false,taped=false,debris=false,detector=false,detectorAction=true,gapBypass=false,emergency=false,trainPresent=true,note=''}={}){
  const doors=Array.from({length:doorCount},(_,i)=>{
    const x=53+i*108,w=98,fault=faultDoors.includes(i+1+doorOffset),open=openDoors?openDoors.includes(i+1+doorOffset):fault&&!closed;
    const stuckPick=LEVEL.id==='L4'&&state.current==='4.7b'&&i===3;
    const pickedGlass=`<rect x="${x+3}" y="156" width="92" height="204" fill="url(#vGlass)" stroke="#a1b9c5" stroke-width="2"/>${pickOpen&&!stuckPick?`<rect x="${x+33}" y="158" width="32" height="200" fill="#122c3d"/>`:''}`;
    return `<g data-door="${i}" class="${pick?'clickable door-pick':fault&&confirmable?'clickable':''}" ${pick?'data-action="pick_door"':fault&&confirmable?'data-action="confirm_open"':''}>
      <ellipse cx="${x+w/2}" cy="398" rx="49" ry="8" fill="#102a39" opacity=".32"/>
      <rect x="${x-4}" y="139" width="${w+8}" height="237" rx="4" fill="url(#vMetal)" stroke="#233e50" stroke-width="2"/>
      <rect x="${x+4}" y="157" width="${w-8}" height="201" fill="#122c3d"/>
      <g clip-path="url(#vb${i})">
        <g class="v-leaf ${fault&&closed?'v-close-left':''}" style="${open?'transform:translateX(-19px)':''}">
          <rect x="${x+3}" y="156" width="46" height="204" rx="2" fill="url(#vGlass)" stroke="#a1b9c5" stroke-width="2"/><path d="M${x+12} 165 L${x+29} 165 L${x+5} 295 L${x+5} 252 Z" fill="#def5ff" opacity=".15"/><rect x="${x+39}" y="250" width="4" height="26" rx="2" fill="#d4e1e5"/>
        </g>
        <g class="v-leaf ${fault&&closed?'v-close-right':''}" style="${open?'transform:translateX(19px)':''}">
          <rect x="${x+49}" y="156" width="46" height="204" rx="2" fill="url(#vGlass)" stroke="#a1b9c5" stroke-width="2"/><path d="M${x+59} 165 L${x+78} 165 L${x+51} 318 L${x+51} 265 Z" fill="#def5ff" opacity=".12"/><rect x="${x+54}" y="250" width="4" height="26" rx="2" fill="#d4e1e5"/>
        </g>
      </g>
      ${pick?`<g class="pick-cover">${pickedGlass}<rect x="${x+12}" y="330" width="74" height="22" rx="4" fill="#14332a"/><text x="${x+49}" y="345" text-anchor="middle" fill="#a7f3d0" font-size="13">${stuckPick?'仍卡住':pickOpen?'手动开':'手动关'}</text></g>`:''}
      ${broken&&i===3?`<path d="M${x+9} 181 L${x+48} 216 L${x+20} 253 M${x+48} 216 L${x+81} 192 M${x+48} 216 L${x+73} 310" fill="none" stroke="#e5f7ff" stroke-width="2"/>`:''}
      ${taped&&i===3?`<g stroke="#e5d1a2" stroke-width="5" opacity=".9">${[184,224,264,304,344].map(y=>`<path d="M${x} ${y} H${x+98}"/>`).join('')}<path d="M${x+24} 156 V360 M${x+74} 156 V360"/></g>`:''}
      ${obstacle&&i===3?`<g><rect x="${x+36}" y="300" width="26" height="25" rx="4" fill="#d5914d" stroke="#663f21" stroke-width="2"/><path d="M${x+41} 300 Q${x+49} 285 ${x+57} 300" stroke="#80582e" fill="none"/><text x="${x+49}" y="317" text-anchor="middle" fill="#3a2417" font-size="9">异物</text></g>`:''}
      <rect x="${x-3}" y="134" width="104" height="22" rx="3" fill="#304b5a"/><rect x="${x+35}" y="128" width="28" height="6" rx="3" fill="${fault?'#fbbf24':'#172b36'}"/>
      ${fault&&!closed?`<ellipse cx="${x+49}" cy="130" rx="25" ry="8" fill="#fbbf24" opacity=".16"/>`:''}
      <text x="${x+49}" y="150" fill="#e6eef2" text-anchor="middle" font-size="12" font-weight="700">${i+1+doorOffset}A</text>
      <path d="M${x+4} 363 L${x+94} 363" stroke="#b0c2c9" stroke-width="6"/>
      ${fault?`<rect x="${x+8}" y="190" width="25" height="20" rx="2" fill="#efcf65" opacity=".85"/><text x="${x+20}" y="204" text-anchor="middle" font-size="9" fill="#3b321c">注意</text>`:''}
      ${fault&&confirmable?`<rect x="${x-5}" y="126" width="108" height="249" fill="transparent" pointer-events="all"/>`:''}
    </g>`;
  }).join('');
  return `<svg viewBox="0 0 960 540" class="scene-svg v-station" role="img" aria-label="站台场景示意，${doorCount}道滑动门，${protectedArea?'已设置U型防护':'防护待确认'}">
    <defs>
      <linearGradient id="vWall" x2="0" y2="1"><stop stop-color="#344f63"/><stop offset="1" stop-color="#122c3c"/></linearGradient>
      <linearGradient id="vFloor" x2="0" y2="1"><stop stop-color="#647983"/><stop offset="1" stop-color="#263e50"/></linearGradient>
      <linearGradient id="vMetal"><stop stop-color="#6f8995"/><stop offset=".2" stop-color="#d2dfe1"/><stop offset=".5" stop-color="#829ca8"/><stop offset=".8" stop-color="#c1d0d5"/><stop offset="1" stop-color="#566e7b"/></linearGradient>
      <linearGradient id="vGlass" x1="0" x2="1" y2="1"><stop stop-color="#759ead" stop-opacity=".66"/><stop offset=".5" stop-color="#32586b" stop-opacity=".72"/><stop offset="1" stop-color="#698b98" stop-opacity=".58"/></linearGradient>
      ${Array.from({length:doorCount},(_,i)=>`<clipPath id="vb${i}"><rect x="${56+i*108}" y="156" width="92" height="204"/></clipPath>`).join('')}
    </defs>
    <rect width="960" height="540" fill="url(#vWall)"/>
    <path d="M0 0 L960 0 L900 86 L60 86 Z" fill="#536b79"/>
    ${[0,160,320,480,640,800,960].map(x=>`<path d="M${x} 0 L${480+(x-480)*.8} 86" stroke="#293f4e" stroke-width="2"/>`).join('')}
    <path d="M0 69 L960 69" stroke="#cbdadf" stroke-width="7"/>
    <path d="M100 39 L370 39 M590 39 L860 39" stroke="#e7f0e6" stroke-width="8" stroke-linecap="round"/>
    <rect x="370" y="59" width="220" height="53" rx="4" fill="#102b3e" stroke="#829aa5"/>
    <rect x="382" y="70" width="28" height="28" rx="14" fill="#c49135"/><text x="396" y="91" fill="white" text-anchor="middle" font-size="22">7</text>
    <text x="425" y="83" fill="#f0f5f5" font-size="20" font-weight="700">明珠广场</text><text x="425" y="101" fill="#b7cad2" font-size="10">MINGZHU GUANGCHANG</text>
    <text x="61" y="108" fill="#bfd3dc" font-size="12">站台门故障处置训练</text><text x="901" y="108" fill="#bfd3dc" font-size="12" text-anchor="end">行车方向 →</text>
    <g class="${departed?'v-train-depart':''}" ${!trainPresent?'opacity="0"':''}><rect x="0" y="169" width="960" height="190" fill="#c1d2d8"/><path d="M0 307 L960 307" stroke="#bd9236" stroke-width="18"/>
    ${Array.from({length:12},(_,i)=>`<rect x="${i*83-20}" y="188" width="63" height="78" rx="8" fill="#183d54" stroke="#7196a5" stroke-width="4"/>`).join('')}</g>
    <path d="M0 362 L960 362 L960 540 L0 540 Z" fill="url(#vFloor)"/>
    ${[389,430,488].map(y=>`<path d="M0 ${y} L960 ${y}" stroke="#b2bec1" opacity=".2"/>`).join('')}
    ${[0,120,240,360,480,600,720,840,960].map(x=>`<path d="M${480+(x-480)*.65} 362 L${x} 540" stroke="#afbec5" opacity=".17"/>`).join('')}
    <path d="M0 402 L960 402" stroke="#efd16e" stroke-width="6"/>
    <path d="M0 417 L960 417" stroke="#b9a555" stroke-width="10" stroke-dasharray="3 5"/>
    <text x="480" y="457" text-anchor="middle" fill="#d3d9cb" font-size="15" letter-spacing="6">请站在黄线外候车</text>
    <g transform="translate(53 0) scale(${emergency?1:8/doorCount} 1) translate(-53 0)">${doors}</g>
    ${debris?'<g fill="#c6e7f5" stroke="#7dabbc"><path d="M401 367 l13-5 7 8z M423 373 l8-8 9 8z M446 366 l8-6 3 10z"/><text x="426" y="393" text-anchor="middle" font-size="12" fill="#d3ebf4">轨面碎片</text></g>':''}
    ${detector?`<g ${detectorAction?'class="clickable" data-action="detector_bypass"':''}><rect x="58" y="434" width="220" height="42" rx="6" fill="#183344" stroke="#77919e"/><text x="168" y="451" text-anchor="middle" fill="#dae9ee" font-size="12">激光雷达探测器</text><text x="168" y="468" text-anchor="middle" fill="${gapBypass?'#a7f3d0':'#f8c48d'}" font-size="12">${gapBypass?'旁路位':obstacle?'报警 · 有异物':'报警待核对 · 异物已清除'}</text></g>`:''}
    ${broken?'<g class="clickable" data-action="glass_push"><rect x="380" y="160" width="92" height="200" fill="transparent" pointer-events="all"/></g>':''}
    ${emergency?`<g aria-label="应急门与左侧相邻8号滑动门"><rect x="743" y="137" width="157" height="235" fill="url(#vMetal)" stroke="#233e50" stroke-width="3"/><rect x="752" y="159" width="139" height="198" fill="#102737"/><g transform="${closed?'':'translate(-22 0)'}"><rect x="752" y="160" width="65" height="196" fill="url(#vGlass)" stroke="#b5c9d0" stroke-width="3"/></g><g transform="${closed?'':'translate(22 0)'}"><rect x="825" y="160" width="65" height="196" fill="url(#vGlass)" stroke="#b5c9d0" stroke-width="3"/></g><text x="823" y="151" text-anchor="middle" fill="#e4eef2" font-size="14">1A 应急门</text><path d="M750 265 H816 M826 265 H890" stroke="#ccdce2" stroke-width="5"/></g>`:''}
    ${protectedArea?(emergency?'<g transform="translate(390 0)">'+uIronFence()+'</g>':doorCount===12?'<g transform="translate(53 0) scale(.6667 1) translate(-53 0)">'+uIronFence()+'</g>':uIronFence()):''}
    ${staffFigure(protectedArea?550:650,protectedArea?453:450,.85,guiding)}
    ${waitingPassenger(detector?740:guiding?690:170,455,'#c0987a',guiding)}
    ${waitingPassenger(detector?820:guiding?770:240,460,'#a9b5c1',guiding)}
    ${waitingPassenger(detector?900:820,452,'#a67878',guiding)}
    <rect x="18" y="492" width="650" height="28" rx="6" fill="#102838" opacity=".87"/><text x="32" y="511" fill="#d6e5e9" font-size="12">${note|| (protectedArea?'故障门区域U型防护示意':'观察门体、门号与门头灯状态')}</text>
    <text x="940" y="519" text-anchor="end" fill="#bcced5" font-size="10">设备与空间为训练示意</text>
  </svg>`;
}
const visualBaseScene=sceneFor;
sceneFor=function(name,node){
  const f=sceneFacts();
  const count=['L3','L4'].includes(LEVEL.id)?12:8;
  const opened=(defaultOpen=false)=>Array.from({length:count},(_,i)=>i+1).filter(d=>f.doors[d]?.body==='开启'||(!f.doors[d]?.body&&defaultOpen));
  const shared={doorCount:count,protectedArea:f.fence,trainPresent:!f.trainClear};
  if(['door_open','door_confirm','door_closed'].includes(name))return visualStation({...shared,closed:name==='door_closed'||f.doors[4]?.body==='关闭',confirmable:name==='door_confirm'});
  if(['door_stuck','door_stuck_confirm','doors_locked'].includes(name))return visualStation({...shared,closed:true,openDoors:name==='doors_locked'?[]:[1,2,3,5,6,7,8],confirmable:name==='door_stuck_confirm',note:'4A滑动门无法打开，核对门体与门头灯状态'});
  if(/^l3_/.test(name))return visualStation({...shared,openDoors:name==='l3_pick_all_close'?Array.from({length:12},(_,i)=>i+1):opened(true),faultDoors:Array.from({length:12},(_,i)=>i+1),pick:!!node?.pickDoor,pickOpen:false,note:'整侧门无法关闭 · 逐门处置与整侧防护'});
  if(/^l4_/.test(name))return visualStation({...shared,openDoors:opened(),faultDoors:Array.from({length:12},(_,i)=>i+1),pick:!!node?.pickDoor,pickOpen:!!node?.pickDoor&&name!=='l4_pick_close',note:name==='l4_stuck4'?'4A门仍卡住，待T型钥匙手动处理':'整侧门无法打开 · 核对每节车辆可用门'});
  if(/^l5_/.test(name))return visualStation({...shared,openDoors:[1,2,3,5,6,7,8,...(f.doors[4]?.body==='关闭'?[]:[4])],obstacle:f.obstacle,detector:true,gapBypass:f.gapBypass,note:f.obstacle?'4A门夹有异物，门体尚未合拢':'异物已移除，继续核对门体、探测器与锁紧状态'});
  if(/^ed_(open|open2|train|closed)$/.test(name))return visualStation({closed:name==='ed_closed',doorCount:6,doorOffset:2,emergency:true,openDoors:f.doors[8]?.body==='开启'?[8]:[],faultDoors:[8],protectedArea:f.fence,trainPresent:name==='ed_train'||branchSettings.train==='present',note:'1A应急门与左侧相邻8A滑动门 · 核对列车位置后处置'});
  if(/^br_(broken|clean|taped|fenced)$/.test(name))return visualStation({...shared,closed:true,broken:true,taped:f.tape,debris:f.debris,note:f.debris?'4A门玻璃破裂，轨面碎片尚未清理':f.tape?'轨面已清理，玻璃已加固':'轨面碎片已清理，玻璃待加固'});
  if(/^in_/.test(name))return visualStation({...shared,closed:f.doors[4]?.body==='关闭',obstacle:f.obstacle,detector:true,detectorAction:false,gapBypass:f.gapBypass,note:f.trainClear?'列车已出清站台':f.obstacle?'列车在站台中部紧急制动停车，4A门夹有异物':'异物已移除，继续核对门体与发车条件'});
  if(name==='guide')return visualStation({...shared,openDoors:LEVEL.id==='L4'?opened():[],closed:LEVEL.id!=='L4',guiding:state.completed.includes('gesture')}).replace('</svg>',[['gesture','引导乘客'],['announce','扩音器引导'],['hurry','催促上车']].map(([id,label],i)=>`<g class="clickable" data-action="${id}"><rect x="${620+i*110}" y="460" width="104" height="26" rx="5" fill="#234355" stroke="#95adb9"/><text x="${672+i*110}" y="478" text-anchor="middle" fill="#e4eef2" font-size="12">${label}</text></g>`).join('')+'</svg>');
  if(name==='train_depart')return visualStation({...shared,openDoors:LEVEL.id==='L3'?opened(true):[],closed:true,departed:true,trainPresent:true});
  let svg=visualBaseScene(name,node);
  if(/key|select/.test(name)||['psl','ibp','ibp2','locklight','interlock_panel','gap','train'].includes(name)){
    // 保留原盘面几何和可点击区域，仅增加机壳层次、螺钉和材料色。
    svg=svg.replaceAll('fill="#22304d"','fill="#2d4656"');
    svg=svg.replace('</svg>','<g pointer-events="none" fill="#afc1c8" stroke="#152e3c" stroke-width="1">'+[[110,82],[430,82],[110,302],[430,302]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/><path d="M${x-2} ${y} H${x+2}"/>`).join('')+'</g></svg>');
  }
  if(name==='protect')svg=svg.replace('</svg>',staffFigure(455,205,.8,false)+'</svg>');
  return svg;
};
// 按原交互确认后显示动作结果；没有额外触发处置步骤。
const visualBaseHandle=handleMulti;
handleMulti=function(act,el){const step=state.current;const out=visualBaseHandle(act,el);if(state.current===step&&(/^(guide|l5_)/.test(NODES[step]?.scene))&&state.completed.includes(act.id)){
  $('scene').innerHTML=sceneFor(NODES[step].scene,NODES[step]);bindSceneClicks(NODES[step]);
}return out;};
document.querySelector('.start-ver').textContent='1.17.0 · 八关训练与考核整合版';
