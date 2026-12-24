/* 八关实物外观。照片只作为外观参考；节点、评分、授权和动作处理器不变。 */
const RF_VERSION='1.21.0';
function rfDoorLabel(){return state.current==='4.7a'?'1A门':state.current==='7.4a'||state.current==='7.4b'?'3A、5A门':state.current==='6.5b'?'1A门':/^7\.8/.test(state.current)?'4A门':'4A门';}
function rfText(x,y,s,size=14,fill='#eef0e9',extra=''){
 return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${fill}" ${extra}>${cEsc(s)}</text>`;
}
function rfDefs(){return `<defs>
 <linearGradient id="rfSteel"><stop stop-color="#69706e"/><stop offset=".12" stop-color="#d2d3c9"/><stop offset=".3" stop-color="#a5aba5"/><stop offset=".55" stop-color="#e0dfd4"/><stop offset=".8" stop-color="#929a96"/><stop offset="1" stop-color="#565f5c"/></linearGradient>
 <linearGradient id="rfBlack" x2=".8" y2="1"><stop stop-color="#303735"/><stop offset=".4" stop-color="#111b1c"/><stop offset="1" stop-color="#232c2a"/></linearGradient>
 <linearGradient id="rfGlass" x2=".8" y2="1"><stop stop-color="#263a3b"/><stop offset=".42" stop-color="#0c181b"/><stop offset="1" stop-color="#344340"/></linearGradient>
 <linearGradient id="rfFloor" x2="0" y2="1"><stop stop-color="#a3aaa1"/><stop offset="1" stop-color="#c3c8bb"/></linearGradient>
 <linearGradient id="rfWhite" x2="0" y2="1"><stop stop-color="#e3e5dc"/><stop offset="1" stop-color="#bcc3b9"/></linearGradient>
 <radialGradient id="rfGreen"><stop stop-color="#aeffcf"/><stop offset=".3" stop-color="#20eb88"/><stop offset="1" stop-color="#087c45"/></radialGradient>
 <pattern id="rfGrain" width="13" height="4" patternUnits="userSpaceOnUse"><path d="M0 .5h13M2 2.5h7" stroke="#eff1da" stroke-opacity=".08"/></pattern>
 <pattern id="rfGrid" width="40" height="32" patternUnits="userSpaceOnUse"><path d="M40 0H0v32" fill="none" stroke="#79827a" stroke-width=".6"/></pattern>
 <pattern id="rfHazard" width="30" height="24" patternUnits="userSpaceOnUse" patternTransform="skewX(-30)"><rect width="30" height="24" fill="#18201c"/><rect width="16" height="24" fill="#e4d121"/></pattern>
 </defs>`;}
function rfSvg(label,body,cls='rf-panel'){return `<svg viewBox="0 0 960 540" class="scene-svg rf-scene ${cls}" role="img" aria-label="${cEsc(label)}">${rfDefs()}${body}</svg>`;}
function rfScrews(x,y,w,h){return [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="4" fill="url(#rfSteel)" stroke="#4d5551"/><path d="M${a-2} ${b}h4" stroke="#454d49"/>`).join('');}
function rfAction(id,label,body){return `<g class="clickable rf-control" data-action="${id}" role="button" aria-label="${cEsc(label)}">${body}</g>`;}
function rfDialChoice(id,label,x,y,size=20,ink='#eef0e9'){
 return rfAction(id,label,
  '<circle class="rf-dial-mark" cx="'+x+'" cy="'+(y-size-4)+'" r="4"/>'+
  rfText(x,y,label,size,ink)+
  '<rect x="'+(x-54)+'" y="'+(y-31)+'" width="108" height="49" rx="9" fill="transparent" pointer-events="all"/>');
}
function rfLock(x,y,active=false){return `<g ${active?'class="lock-hole"':''}><circle cx="${x}" cy="${y}" r="33" fill="url(#rfSteel)" stroke="#515750" stroke-width="3"/><circle cx="${x}" cy="${y}" r="26" fill="url(#rfSteel)" stroke="#e4e4d6" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="18" fill="#a2a89b" stroke="#626b60"/><path d="M${x-3} ${y-13}h6v26h-6z" fill="#17201b"/>${active?`<circle cx="${x}" cy="${y}" r="39" fill="transparent" pointer-events="all"/>`:''}</g>`;}
function rfLamp(x,y,label,color='red',lit=false,size=26){
 const face=lit?(color==='green'?'url(#rfGreen)':color==='red'?'#ff4039':'#ffc23c'):(color==='green'?'#28332e':color==='red'?'#8e292c':'#a77020');
 return `<g pointer-events="none">${lit?`<circle cx="${x}" cy="${y}" r="${size+9}" fill="${color==='green'?'#3af89b':'#ffb742'}" opacity=".1"/>`:''}<circle cx="${x}" cy="${y}" r="${size+4}" fill="url(#rfSteel)" stroke="#161f1b" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${size}" fill="${face}" stroke="#d1d5bd" stroke-width="1"/><circle cx="${x}" cy="${y}" r="${size-7}" fill="none" stroke="#f2f0db" opacity=".22" stroke-dasharray="1 2"/>${rfText(x,y+size+29,label,14)}</g>`;
}
function rfKeyBody(seated=false){return `<path d="${seated?'M-5-5h10v12h-10z':'M-5-26h10v33h-10z'}" fill="url(#rfSteel)" stroke="#6c756a"/><path d="M-18 3Q-21 3-23 10l-4 24q-1 9 8 9h38q9 0 8-9l-4-24q-2-7-5-7z" fill="url(#rfSteel)" stroke="#e9e9d6" stroke-width="1.5"/><circle cx="17" cy="33" r="3.5" fill="#364139"/><path d="M-8 18v13m0-13 12 13V18" fill="none" stroke="#737c71" stroke-width="2"/>`;}
function rfTray(id){return `<g class="key-tray" transform="translate(853 430)"><rect x="-43" y="-43" width="86" height="99" rx="8" fill="#24342f" stroke="#8d9b89" stroke-dasharray="4 4"/><text x="0" y="47" text-anchor="middle" fill="#e0e3d3" font-size="12">点击或拖动</text><g id="${id}" class="drag-key" data-drag="key">${rfKeyBody()}</g></g>`;}
function rfLCB(name){
 const bypass=/bypass/.test(name),select=/_select$/.test(name),x=bypass?280:670,y=246;
 const options=NODES[state.current]?.keyFlow?.options||[];
 const pos=(id,label,a,b)=>select&&options.some(o=>o.id===id)&&id.startsWith(bypass?'bypass_':'lcb_')?rfDialChoice(id,label,a,b,20,'#17241e'):rfText(a,b,label,20,'#19251d');
 return rfSvg(rfDoorLabel()+'LCB实物布局，左侧旁路，右侧手动开关',`
 <rect width="960" height="540" fill="#182925"/><rect x="28" y="70" width="904" height="290" rx="3" fill="url(#rfSteel)" stroke="#59645c" stroke-width="4"/><rect x="28" y="70" width="904" height="290" fill="url(#rfGrain)"/>
 ${rfText(480,40,rfDoorLabel()+' · LCB就地控制盘',19,'#d6decf')}${rfScrews(48,89,862,252)}
 <circle cx="280" cy="242" r="101" fill="#edeee5"/><path d="M184 273A101 101 0 0 0 376 273L184 273" fill="#c82530"/>
 ${pos('bypass_auto','正常',257,174)}${pos('bypass_on','旁路',355,247)}${rfText(280,318,'非 紧 急 勿 动',17,'#fff1e5')}
 <path d="M301 171q38 10 48 45" stroke="#242e23" stroke-width="5" fill="none"/><path d="m299 171 14-4-6 14m43 35-11-8 16-5" fill="#242e23"/>
 ${rfLock(280,246,bypass)}
 <path d="M557 291a115 115 0 1 1 221 0l-37-12a76 76 0 1 0-146 0z" fill="#eeefe5"/>
 ${pos('lcb_isolate','隔离',586,218)}${pos('lcb_auto','自动',670,154)}${pos('lcb_manual_close','手动关门',756,202)}${pos('lcb_manual_open','手动开门',770,277)}${rfLock(670,246,!bypass)}
 ${rfLamp(480,249,'','green',false,18)}
 ${rfText(bypass?280:670,395,bypass?'旁路开关':'手动开关',17,'#ecdfab')}
 ${select?`<g id="${bypass?'bypassKey':'lcbKey'}" class="rf-key-anchor" data-x="${x}" data-y="${y}"></g>`:rfTray(bypass?'bypassKey':'lcbKey')}
 ${rfText(430,476,select?'点击档位刻度，转动钥匙':'点击右下角钥匙，或将钥匙拖到发光锁孔',16,'#e3dbaa')}`);
}
function rfSignal(){
 const button=(x,id,label,c)=>rfAction(id,label,rfLamp(x,267,label,c,false,43)+`<circle cx="${x}" cy="267" r="51" fill="transparent" pointer-events="all"/>`);
 return rfSvg('信号系统，左开门联动、中关门联动、右发车确认',`<rect width="960" height="540" fill="#22322d"/><rect x="55" y="65" width="850" height="399" rx="7" fill="url(#rfSteel)"/> <rect x="68" y="78" width="824" height="372" rx="3" fill="url(#rfBlack)"/>${rfScrews(80,91,799,345)}${rfText(480,155,'信号系统',37)}${button(235,'psl_open','开门联动','green')}${button(480,'psl_close','关门联动','red')}${rfLamp(725,267,'发车确认','amber',false,43)}<path d="M89 104l200 288M630 94l191 234" stroke="#dfe4cc" stroke-width="3" opacity=".035"/>${rfText(480,501,'站台端 · 联动开关按钮',14,'#b9c5b3')}`);
}
function rfIBP(name){
 const lock=name==='locklight';
 const lit=lock&&lockLit();
 const cancel=(NODES[state.current]?.correctActions||[]).some(a=>a.id==='cancel_stop')?'cancel_stop':'ibp_cancel';
 const rectButton=(x,label,color,id)=>{
  const b=`<rect x="${x-27}" y="228" width="54" height="58" rx="2" fill="#373f38" stroke="url(#rfSteel)" stroke-width="7"/><rect x="${x-19}" y="236" width="38" height="41" fill="${color}" stroke="#b9b8a1"/><path d="M${x-32} 284v-61h63v61" fill="none" stroke="#ece9d1" stroke-width="2" opacity=".48"/>${rfText(x,317,label,16,'#232c23')}<rect x="${x-36}" y="217" width="72" height="112" fill="transparent" pointer-events="all"/>`;
  return id?rfAction(id,label,b):`<g pointer-events="none">${b}</g>`;
 };
 return rfSvg(lock?'IBP站台门模块，ASD/EED关闭锁紧指示灯'+(lit?'亮':'不亮'):'IBP信号模块，取消紧停和紧急停车为方形按钮',`
 <rect width="960" height="540" fill="#303e36"/><rect x="28" y="53" width="904" height="420" fill="#c3c7ba" stroke="url(#rfSteel)" stroke-width="10"/><rect x="38" y="63" width="884" height="400" fill="url(#rfGrid)"/>
 <path d="M645 63v400" stroke="#545f51" stroke-width="5"/>${rfText(330,125,'信 号',32,'#202b21')}${rfText(786,125,'站台门',25,'#202b21')}
 ${rfText(220,196,'紧急停车指示灯',14,'#253023')}<circle cx="220" cy="164" r="12" fill="#5b6356"/>
 ${rectButton(153,'取消紧停','#b69b43',lock?null:cancel)}${rectButton(285,'紧急停车','#9e343a',lock?null:'ibp_stop')}${rectButton(440,'报警切除','#466a8f',null)}
 <path d="M65 382h525m-50-10 35 10-35 10" fill="none" stroke="#2a4c72" stroke-width="9"/>${rfText(323,431,'上下行分区 · 信号模块局部',13,'#414d3d')}
 ${lock?rfAction('observe_lock','观察ASD/EED关闭锁紧灯',rfLamp(787,243,'','green',lit,29)+`<rect x="670" y="190" width="237" height="157" fill="transparent" pointer-events="all"/>`):rfLamp(787,243,'','green',false,29)}
 ${rfText(787,312,'ASD/EED',19,'#253023')}${rfText(787,342,'关闭锁紧',19,'#253023')}
 ${rfText(480,512,lock?'观察指示灯状态':'车控室 · IBP综合后备盘',15,'#cad2c0')}`);
}
function rfPSL(name){
 const side=/^psl_/.test(name),entry=name==='interlock_panel',key=/_key$/.test(name),select=/_select$/.test(name),train=name==='train',x=side?160:777,y=335;
 const confirmLabel=LEVEL.id==='L8'?'与值班站长确认现场安全':'与车控室确认现场安全';
 const switchLabel=(id,label,a,b)=>select?rfDialChoice(id,label,a,b,17):rfText(a,b,label,15);
 let extra='';
 if(entry)extra=rfAction('confirm',confirmLabel,`<rect x="60" y="465" width="285" height="47" rx="5" fill="#334b40" stroke="#a4b49b"/>${rfText(202,494,confirmLabel,16)}`)+rfAction('cancel_stop','取消紧停',`<rect x="360" y="465" width="235" height="47" rx="5" fill="#454a32" stroke="#c5bb78"/>${rfText(478,494,'车控室 · 取消紧停',16)}`)+rfText(767,494,'互锁解除钥匙开关 ↑',15,'#dccd91');
 if(train)extra=rfAction('reset_auto','打回禁止位',`<rect x="160" y="465" width="285" height="47" rx="5" fill="#334b40" stroke="#a4b49b"/>${rfText(302,494,'打回禁止位',15)}`)+rfAction('set_permit','打至允许位',`<rect x="480" y="465" width="285" height="47" rx="5" fill="#454a32" stroke="#c5bb78"/>${rfText(622,494,'打至允许位',16)}`);
 return rfSvg('PSL就地控制盘实物布局，两排指示灯与钥匙开关',`
 <rect width="960" height="540" fill="#22342c"/><rect x="33" y="35" width="894" height="401" rx="3" fill="url(#rfSteel)"/><rect x="46" y="48" width="868" height="376" fill="url(#rfBlack)"/>${rfScrews(58,61,844,350)}${rfText(480,105,'就地控制盘',30)}
 ${rfLamp(160,176,'开门状态','red')}${rfLamp(368,176,'ASD/EED关闭锁紧','green')}${rfLamp(570,176,'PSL同侧互锁','red')}${rfLamp(777,176,'ASD/EED互锁解除','red',sceneFacts().interlock==='允许')}
 ${rfLock(160,335,side)}${rfText(160,276,'禁止',15)}${side&&select?rfDialChoice('psl_side_close','关门',253,290,17):rfText(222,306,'关门',15)}${side&&select?rfDialChoice('psl_side_open','开门',253,362,17):rfText(226,352,'开门',15)}${rfText(160,395,'PSL操作允许',16)}
 ${rfLamp(368,335,'PSL操作状态','green')}${rfLamp(570,335,'试灯','green')}
 ${!side?switchLabel('interlock_auto','禁止',777,277)+switchLabel('interlock_permit','允许',845,313):rfText(777,277,'禁止',15)+rfText(845,313,'允许',15)}
 ${entry?rfAction('interlock_key_entry','互锁解除钥匙孔',rfLock(777,y)+`<circle cx="777" cy="${y}" r="45" fill="transparent" pointer-events="all"/>`):(train?'<g transform="rotate('+(sceneFacts().interlock==='允许'?72:0)+' 777 335)">'+rfLock(777,y)+'</g>':rfLock(777,y,!side&&(key||select)))}${rfText(777,395,'互锁解除',16)}
 ${select?`<g id="${side?'pslKey':'interlockKey'}" class="rf-key-anchor" data-x="${x}" data-y="${y}"></g>`:key?rfTray(side?'pslKey':'interlockKey'):''}${extra}
 ${key||select?rfText(395,490,'盘面档位文字按实物照片还原',14,'#b8c6b2'):''}`);
}
function rfTrainGap(cx,hasItem){
 const bag=rfAction('t_remove','移除4A门间隙内的提包',`
  <ellipse cx="26" cy="382" rx="38" ry="6" fill="#02090c" opacity=".7"/>
  <path d="M14 348v-7a12 12 0 0 1 24 0v7" fill="none" stroke="#f1b16a" stroke-width="5"/>
  <rect x="-4" y="345" width="60" height="36" rx="6" fill="#c36428" stroke="#462b1e" stroke-width="2"/>
  <path d="M-2 350h56v9H-2z" fill="#ee9846"/><path d="M11 346v34m30-34v34" stroke="#71391a" stroke-width="4"/>
  <rect x="-15" y="320" width="84" height="72" fill="transparent" pointer-events="all"/>`);
 return `<g transform="translate(${cx} 0)">
  <rect x="-110" y="161" width="220" height="194" fill="url(#rfSteel)"/>
  <path d="M0 161V355" stroke="#263134" stroke-width="6"/>
  <rect x="-98" y="178" width="82" height="90" rx="9" fill="#23383d"/>
  <rect x="16" y="178" width="82" height="90" rx="9" fill="#23383d"/>
  <path d="M-110 298H110" stroke="#21776e" stroke-width="16"/>
  <path d="M-110 354H110M-110 394H110" stroke="#aab4b3" stroke-width="7"/>
  ${hasItem?bag:''}
 </g>`;
}
function rfHeadLamp(cx,num,mode){
 const label={fault:'红色闪烁',open:'黄色常亮',off:'熄灭'}[mode];
 const color={fault:'#ff3030',open:'#ffdf32',off:'#423b2b'}[mode];
 return `<g role="img" aria-label="${num}A 门头灯${label}" data-lamp="${mode}" class="${mode==='fault'?'rf-door-lamp-flash':''}">
   <rect x="${cx-18}" y="146" width="36" height="12" rx="4" fill="#252e2a"/>
   <rect class="rf-bulb" x="${cx-15}" y="148" width="30" height="8" rx="3" fill="${color}"/>
   <ellipse class="rf-glow" cx="${cx}" cy="152" rx="24" ry="9" fill="${color}" opacity="${mode==='off'?0:.22}"/>
 </g>`;
}
function rfStation({cycle=false,showGap=false,gapItem=false,closed=false,near=Cinema.camera==='close',confirmable=false,protectedArea=false,faultSticker=false,guiding=false,departed=false,faultOpen=!closed,neighborOpen=false,multi=false,openDoors=null,pick=false,pickOpen=false,obstacle=false,broken=false,taped=false,debris=false,emergencyFault=false,trainPresent=false,boarding=false,faultDoors=[],note=''}={}){
 const defs=[];
 const emergencyBay=LEVEL.id==='L6';
 const cabins=[],passages=[],lanes=[];
 const door=(x,w,num,emergency=false)=>{
  const isFault=num===4,open=emergency?emergencyFault:openDoors?openDoors.includes(num):(isFault?faultOpen:neighborOpen),dy=161,dh=238,half=(w-12)/2;
  const guarded=LEVEL.id==='L4'&&!emergency&&sceneFacts().doors[num]?.protected;
  const carDoor=boarding && trainPresent && !emergency && !guarded && (!cycle || open);
  if(cycle&&!emergency&&num===4&&LEVEL.id!=='L6')faultSticker=sceneFacts().faultSticker||false;
  const bypassed=broken && !emergency && sceneFacts().doors[num]?.bypass;
  // E1 故障时相邻滑动门只显示关联黄灯，不触发滑动门闪烁或改变门体状态。
  const steadyYellow=emergencyBay && emergencyFault && (num===1||num===2);
  const lamp=bypassed?'off':steadyYellow?'open':faultDoors.includes(num)?'fault':open?'open':'off';
  const picked=pick&&!emergency&&sceneFacts().picked.includes(num);
  const info=multi&&!emergency?sceneFacts().doors[num]:null;
  const status=info?.body==='卡住'?'仍卡住':info?.method==='手动拉合'?'已拉合':info?.body==='开启'?'已开启':info?.mode||'';

  const cx=x+w/2;
  if(trainPresent||departed)cabins.push(rfCabin(x,w,cabins.length,carDoor&&!departed));
  if(!emergency){
   lanes.push(`<g transform="translate(${cx} 429)" opacity=".83">
    <path d="M-46 0l-5 59M46 0l5 59" stroke="#d3b83c" stroke-width="3"/>
    <path d="M-5 6h10v17h8L0 36l-13 -13h8Z" fill="#256960"/>
    <path d="M-61 29V13m-6 7 6-7 6 7M61 29V13m-6 7 6-7 6 7" stroke="#975239" stroke-width="3" fill="none"/>
   </g>`);
   if(carDoor&&open&&!departed&&(cycle||['4.8','4.12b','2.1'].includes(state.current)))passages.push(rfExchange(cx,num));
  }
  if(cycle && !emergency && open){
   const halfCar=(w-14)/2;
   cabins.push('<g data-car-door="'+num+'" transform="translate('+(x+7)+' 0)" clip-path="url(#car'+num+')">'+
      [0,1].map(i=>'<g class="car-leaf" data-move="'+((i?1:-1)*halfCar)+'"><rect x="'+(i*halfCar)+'" y="161" width="'+halfCar+'" height="236" fill="url(#rfSteel)" stroke="#293e40"/><rect x="'+(i*halfCar+8)+'" y="182" width="'+(halfCar-16)+'" height="110" rx="7" fill="#385050"/></g>').join('')+'</g>');
   defs.push('<clipPath id="car'+num+'"><rect y="161" width="'+(w-14)+'" height="238"/></clipPath>');
  }
  const clip='rfDoor'+num;defs.push(`<clipPath id="${clip}"><rect x="${x+5}" y="${dy}" width="${w-10}" height="${dh}"/></clipPath>`);
  const leaf=(left)=>{const lx=x+6+(left?0:half),move=open?(left?-half*.62:half*.62):0;
   const transform=emergency&&emergencyBay&&!left?'translateX(0px)':emergency&&open?`translateX(${left?-8:8}px) scaleX(.82)`:`translateX(${move}px)`;
   return `<g class="rf-leaf v-leaf" data-open-transform="${emergency?`translateX(${left?-8:8}px) scaleX(.82)`:`translateX(${left?-half*.62:half*.62}px)`}" style="transform-origin:${left?lx:lx+half}px 161px;transform:${transform}"><rect x="${lx}" y="${dy}" width="${half}" height="${dh}" fill="url(#rfGlass)" fill-opacity="${trainPresent||departed ? .43 : 1}" stroke="#0c1414" stroke-width="3"/><path d="M${lx+8} 172h10l-10 174h-6z" fill="#e4ece2" opacity=".08"/><path d="M${lx+2} 379h${half-3}" stroke="url(#rfSteel)" stroke-width="17"/>
    ${emergency?`<rect x="${lx+1}" y="276" width="${half-2}" height="18" fill="url(#rfHazard)"/><circle cx="${left?lx+half-5:lx+5}" cy="270" r="2.4" fill="#d9ddcd"/>`:`<rect x="${lx+2}" y="277" width="${half-4}" height="17" fill="#d1aa29"/>${rfText(lx+half/2,288,left?'请勿阻止关门':'灯闪请勿上下车',4.4,'#202516')}<path d="m${lx+half/2} 209-9 17h18z" fill="#d0aa35" stroke="#b4b695" stroke-width=".6"/><path d="M${lx+half/2} 214v6m0 2v1" stroke="#303b2a"/><circle cx="${lx+half/2}" cy="252" r="8" fill="none" stroke="#a9b8a5" stroke-width="1"/><path d="m${lx+half/2-2} 247-5 5 5 5m4-10 5 5-5 5" stroke="#a9b8a5" fill="none"/><rect x="${lx+half/2-7}" y="331" width="14" height="37" rx="1" fill="#b62730"/>${rfText(lx+half/2,343,left?'先下':'排队',6)}${rfText(lx+half/2,355,left?'后上':'候车',6)}`}
    ${broken&&isFault?`<path d="M${lx+half*.12} 181l${half*.52} 35-${half*.42} 45m${half*.42}-45 ${half*.32}-48m-${half*.32} 48 ${half*.25} 112" fill="none" stroke="#d6e5d9" stroke-width="2"/>`:''}
    ${taped&&isFault?`<g stroke="#d9cf9e" stroke-width="5" opacity=".88">${[192,235,278,321,364].map(y=>`<path d="M${lx} ${y}h${half}"/>`).join('')}<path d="M${lx+half/2} 162v225"/></g>`:''}
   </g>`;
  };
  return `<g ${emergency?`data-emergency="${num}" ${emergencyFault?'aria-label="E1 应急门左扇故障"':''}`:`data-door="${num-1}"`} ${pick&&!emergency?`class="clickable door-pick" data-action="pick_door" data-picked="${picked?1:0}"`:confirmable&&isFault?'class="clickable" data-action="confirm_open"':''}><rect x="${x}" y="153" width="${w}" height="254" fill="${trainPresent||departed?'transparent':'#0d1616'}"/>
  <g clip-path="url(#${clip})">${showGap&&isFault?rfTrainGap(x+w/2,gapItem):''}${leaf(true)}${leaf(false)}</g><path d="M${x} 155v247M${x+w} 155v247" stroke="url(#rfSteel)" stroke-width="5"/>
  <rect x="${x}" y="128" width="${w}" height="25" fill="#e0e1d7"/><path d="M${x} 148h${w}" stroke="#c7a82d" stroke-width="9"/>${rfText(x+w/2,139,emergency?num:num+'A',emergencyBay?21:multi?17:9,'#293329')}
  ${emergency&&LEVEL.id==='L1'?`<g data-emergency-lamp="${num}" role="img" aria-label="${num} 应急门门头灯熄灭">
    <rect x="${x+w/2-13}" y="148" width="26" height="9" rx="3" fill="#252e2a" stroke="#b2b5a2"/>
    <rect x="${x+w/2-9}" y="150" width="18" height="4" rx="1.5" fill="#424b45"/>
  </g>`:!emergency?rfHeadLamp(x+w/2,num,lamp):''}
  ${obstacle&&isFault?`<g><rect x="${x+w/2-12}" y="319" width="24" height="29" rx="3" fill="#be7845" stroke="#684c2f"/>${rfText(x+w/2,338,'异物',9,'#f1e3cd')}</g>`:''}
  ${faultSticker&&isFault&&!emergency?`<g data-fault-sticker="4A" role="img" aria-label="4A 门已贴此门故障标识" transform="translate(${x+w/2} ${dy+dh/2})">
    <rect x="-32" y="-22.5" width="64" height="45" rx="4" fill="#a7252f" stroke="#ffe4d4" stroke-width="2"/>
    ${rfText(0,-4,'此门',14,'#fff4e9')}${rfText(0,14,'故障',14,'#fff4e9')}
  </g>`:''}
  ${multi?`<rect x="${x+5}" y="170" width="${w-10}" height="37" rx="4" fill="${emergency?'#73401e':'#103e41'}"/>
    ${rfText(x+w/2,197,emergency?'应急门':num+'A',emergency?20:29,'#fff','font-weight="700"')}`:''}
  ${info?.protected?`<g data-guard-sticker="${num}"><rect x="${x+15}" y="234" width="${w-30}" height="37" rx="3" fill="#932820"/>${rfText(x+w/2,260,'此门故障',21)}</g>`:''}
  ${status?`<rect x="${x+10}" y="342" width="${w-20}" height="38" rx="5" fill="${info.body==='卡住'?'#8e3029':'#155343'}"/>${rfText(x+w/2,369,status,23)}`:''}
  ${pick&&!emergency?`<rect x="${x}" y="128" width="${w}" height="279" fill="transparent" pointer-events="all"/>`:''}
  ${confirmable&&isFault?`<rect x="${x}" y="153" width="${w}" height="254" fill="transparent" pointer-events="all"/>`:''}</g>`;
 };
 const adjacent=LEVEL.id==='L7';
 const rightDoor={x:637,width:287};
 // 两个 960 宽的取景区共用中间一块固定玻璃。固定门没有锁、分缝或点击区域。
 const fixed=(x,w)=>`<g data-fixed="" role="img" aria-label="固定门">
   <rect x="${x}" y="153" width="${w}" height="252" fill="url(#rfGlass)" stroke="url(#rfSteel)" stroke-width="5"/>
   <path d="M${x+5} 285h${w-10}" stroke="#c5cbba" stroke-width="13"/>
   ${rfText(x+w/2,195,'固定门',19,'#d5e6de')}</g>`;
 const carriage=(start,index)=>{
   const [a,b,c,d]=CAR_DOORS[index];
   return door(start,149,a)+door(start+149,88,'E'+(index*2+1),true)+door(start+237,149,b)
     +fixed(start+386,88)+door(start+474,149,c)+door(start+623,88,'E'+(index*2+2),true)+door(start+711,149,d);
 };
 const doors=cycle&&emergencyBay?[door(36,287,1),door(337,286,'E1',true),door(637,287,2)].join(''):multi?carriage(10,0)+fixed(870,90)+carriage(960,1):adjacent?[door(24,178,3),door(207,178,'E1',true),door(390,178,4),door(573,178,'E2',true),door(756,178,5)].join(''):[door(36,287,emergencyBay?1:3),door(337,286,'E1',true),door(rightDoor.x,rightDoor.width,emergencyBay?2:4)].join('');
 const viewX=LEVEL.id==='L6'||LEVEL.id==='L7'?120:240;
 return rfSvg(emergencyBay?'明珠广场站，1A 滑动门、E1 应急门、2A 滑动门，'+(trainPresent?'有列车':'无列车'):'明珠广场站，滑动门—应急门—滑动门排列，'+(multi?'两节车厢，8 道滑动门、4 道应急门、3 道固定门':emergencyFault?'E1应急门敞开':faultOpen?'4号门未关闭':'4号门已合拢'),`
 <defs>${defs.join('')}</defs><rect width="960" height="540" fill="#1a2623"/>
 <g><path d="M0 0h960v74H0z" fill="#172420"/>${[35,155,275,395,515,635,755,875].map(x=>`<path d="m${x} 0 30 53 17-4-22-49" fill="#8bafad"/><path d="m${x+37} 0 25 48" stroke="#e9eedb" stroke-width="3"/>`).join('')}<path d="M0 65h960" stroke="#dbe0d4" stroke-width="4"/>
 <rect y="75" width="960" height="77" fill="url(#rfWhite)"/><path d="M0 146h960" stroke="#c7ab32" stroke-width="12"/>
 ${rfText(135,emergencyBay?96:105,'← 开往翡翠公园',19,'#293329')}${rfText(135,emergencyBay?111:126,'下一站  徽园',10,'#505d4c')}${rfText(804,emergencyBay?96:108,'7号线 · 明珠广场',21,'#253226')}${rfText(804,emergencyBay?111:129,'MINGZHU GUANGCHANG',8,'#4f5c49')}
 <path d="M340 107h286" stroke="#baaa4a" stroke-width="3"/>${[350,388,426,464,502,540,578,616].map((x,i)=>`<circle cx="${x}" cy="107" r="4" fill="${i===2?'#bda22f':'#d9dcd1'}" stroke="#aea960"/>`).join('')}${rfText(426,emergencyBay?118:126,'明珠广场',8,'#4b5239')}
 <rect y="157" width="960" height="246" fill="#091317"/>
 <rect y="400" width="960" height="170" fill="url(#rfFloor)"/>${[432,476,532].map(y=>`<path d="M0 ${y}h960" stroke="#687b6b" stroke-width=".7" opacity=".5"/>`).join('')}${[0,120,240,360,480,600,720,840,960].map(x=>`<path d="M${480+(x-480)*.7} 400 ${x} 540" stroke="#687b6b" stroke-width=".7" opacity=".5"/>`).join('')}
 <g ${multi?'id="rfDoorWorld"':''}>
  <g pointer-events="none" aria-hidden="true">
   ${cabins.length?`<g class="rf-cabins ${departed?'rf-train-depart':''}">${cabins.join('')}</g>`:''}
   <path d="M0 405h1830" stroke="#edf6ed" stroke-width="4" opacity=".56"/>
   <path d="M0 410h1830" stroke="#f2eee1" stroke-width="7" stroke-dasharray="52 12 7 18" opacity=".34"/>
   ${lanes.join('')}
  </g>
  ${doors}
  <g pointer-events="none" aria-hidden="true">${passages.join('')}</g>
 </g><path d="M0 424h960" stroke="#e3c92e" stroke-width="5"/>${rfText(690,441,'请在黄线外候车',9,'#394431')}
 ${debris?`<g fill="#c5dfcf" stroke="#536d5a"><path d="M429 401l15-9 7 10zM468 405l13-12 6 14zM501 402l11-11 5 12z"/>${rfText(480,419,'轨面碎片',10,'#2e4431')}</g>`:''}
 ${rfCrowd({protectedArea,guiding,multi,adjacent,emergencyBay})}
 ${multi&&protectedArea?`<g id="rfDoorFences" style="transition:transform .45s ease">${[10,960].flatMap((start,i)=>[0,474].map((offset,j)=>{
   const even=LEVEL.id==='L4';
   const n=CAR_DOORS[i][j*2+Number(even)];
   const x=start+offset+(even?237:0);
   return sceneFacts().doors[n]?.protected?'<g data-guard-fence="'+n+'">'+uIronFence({left:x+8,right:x+141,back:410,front:479,flare:8})+'</g>':'';
 })).join('')}</g>`:''}
 ${protectedArea?(LEVEL.id==='L1'?uIronFence({left:rightDoor.x-11,right:rightDoor.x+rightDoor.width+11,back:410,front:490,flare:12}):multi?'':emergencyFault||adjacent?'<g transform="translate(-259 0) scale(1.73 1) translate(0 25)">'+uIronFence()+'</g>':'<g transform="translate(41 0) scale(1.73 1) translate(0 25)">'+uIronFence()+'</g>'):''}
 ${protectedArea?staffFigure(LEVEL.id==='L1'?601:584,453,.66,guiding):''}
 </g><rect x="22" y="504" width="${note?680:329}" height="23" rx="3" fill="#203c2e" opacity=".88"/>${rfText(note?362:185,520,note||(near?'4A滑动门 · 门体近景':'明珠广场站 · 站台全景'),12,'#e2e5d6')}`,'rf-station').replace('viewBox="0 0 960 540"',near&&!multi?'viewBox="'+viewX+' 45 720 405"':'viewBox="0 0 960 540"');
}
// 人物坐标以脚底为原点。外观按位置固定，切换镜头时保持同一批乘客。
function rfRider(i,seat=false,walking=false){
 const coat=['#457990','#cb7754','#729784','#9e7690','#d2a052','#586284','#b3c4ce','#953e42'][i%8];
 const skin=['#e1a584','#f3c7a0','#c68e71'][i%3],hair=i%3?'#242b38':'#563d38';
 const phone=!walking&&i%4===1;
 return `<g stroke-linecap="round">
 <ellipse rx="14" ry="3" fill="#132f38" opacity=".24"/>
 <g fill="none" stroke-width="7" stroke="#273749">
  ${seat?'<path d="M-5 -29l-5 7 4 15h-4M5 -29l6 7 -2 15h4" stroke-width="9"/>':
  '<path class="rf-stride" d="M-5 -30L-7 -4h-3"/><path class="rf-stride rf-right" d="M5 -30L7 -4h3"/>'}
 </g>
 <g>
 <path d="M-12 -50Q-11 -59 0 -59T12 -50L11 -27H-11Z" fill="${coat}"/>
 <path d="M-9 -52L-14 -34M9 -52L14 -38${phone?'l-6 -10':'v4'}" stroke="${coat}" stroke-width="6" fill="none"/>
 <path d="M-9 -54Q0 -45 8 -55L0 -51Z" fill="#fff" opacity=".48"/>
 <g class="rf-head"><rect x="-8" y="-73" width="16" height="17" rx="7" fill="${skin}"/>
 <path d="M-9 -63Q-12 -76 0 -76T9 -62L5 -69Q0 -65 -9 -66Z" fill="${hair}"/>
 ${i%3===0?`<circle cx="-7" cy="-72" r="5" fill="${hair}"/>`:''}
 <path d="M-3 -63h.5m6 0h.5" stroke="#483539" stroke-width="1.6"/></g>
 ${phone?'<path d="M8 -52l2 7" stroke="#152937" stroke-width="6"/><path d="M8 -52l1 5" stroke="#b1edef" stroke-width="3"/>':
 !seat&&i%4===2?'<path d="M-7 -54L9 -32" stroke="#463f3c" stroke-width="3"/><rect x="2" y="-39" width="14" height="12" rx="3" fill="#855237"/>':
 !seat&&i%4===3?'<rect x="-17" y="-54" width="10" height="23" rx="4" fill="#354052"/><path d="M-8 -55v16" stroke="#354052" stroke-width="3"/>':''}
 </g></g>`;
}

function rfCabin(x,w,i,aisle){
 const left=aisle?w*.18:9,width=w-left*2;
 const riders=Math.max(1,Math.floor(width/36));
 return `<g transform="translate(${x} 0)">
  <rect y="160" width="${w}" height="238" fill="url(#rfSteel)"/>
  <path d="M0 314h${w}" stroke="#bd9b21" stroke-width="16"/>
  <g transform="translate(${left} 0)">
   <rect y="${aisle?168:182}" width="${width}" height="${aisle?226:121}" rx="8" fill="#d9dfd2" stroke="#263e43" stroke-width="6"/>
   <path d="M4 201h${width-8}v54H4Z" fill="#536d74"/>
   <path d="M5 250h${width-10}v23H5Z" fill="#46958d"/><path d="M5 270h${width-10}" stroke="#a0d9cb" stroke-width="4"/>
   ${aisle?`<path d="M3 308H${width-3}v82H3Z" fill="#839592"/>`:''}
   ${Array.from({length:riders},(_,j)=>`<g transform="translate(${(j+.5)*width/riders} 292) scale(.9)">${rfRider(i*3+j,true)}</g>`).join('')}
   <path d="M6 190H${width-6}" stroke="#ffffed" stroke-width="6"/>
   <path d="M5 205h${width-10}M10 205v${aisle?164:90}" stroke="#e9b346" stroke-width="4"/>
   ${Array.from({length:riders},(_,j)=>`<path transform="translate(${(j+.5)*width/riders} 205)" d="M0 0v7l-5 7h10l-5 -7" stroke="#fff5cf" stroke-width="2" fill="none"/>`).join('')}
   ${aisle?`<g transform="translate(${width*.63} 365) scale(1.84)">${rfRider(i+3)}</g>`:
   `<path d="M${width*.64} 185l-22 114h9l24 -114" fill="#fff" opacity=".15"/>`}
  </g></g>`;
}

function rfExchange(cx,num){
 return `<g transform="translate(${cx} 0)" data-passage="${num}">
  ${['exit','enter'].map((dir,i)=>`<g class="rf-flow rf-${dir}">${rfRider(num+i,false,true)}</g>`).join('')}
 </g>`;
}

function rfCrowd({protectedArea,guiding,multi,adjacent,emergencyBay}){
 const clearCenter=adjacent||emergencyBay;
 const queues=multi?[24,204,441,678,902]:adjacent?[34,238,727,915]:[43,290,397,553,671,903];
 const people=[];
 queues.forEach((cx,i)=>{
  if((clearCenter&&cx>320&&cx<630)||(protectedArea&&!clearCenter&&!multi&&cx>600))return;
  const offsets=[[-12,15,-2],[-22,8,-8,25],[18,-10,7,-21],[-16,19,2]];
  offsets[i%4].forEach((dx,j)=>{
   const x=cx+dx,y=[454,465,485,491][j]+(i*5+j*3)%9;
   people.push({x,y,id:i*5+j});
  });
 });
 return `<g class="rf-crowd" pointer-events="none" aria-label="黄线后分散候车的乘客">
 ${people.sort((a,b)=>a.y-b.y).map(({x,y,id})=>`<g transform="translate(${x} ${y}) scale(${.82+(y-450)*.004+id%3*.04})">
  <g class="rf-commuter ${guiding&&id%5===2?'rf-step':''}" style="--pace:${3.8+id%7*.41}s;--phase:-${id*.73}s">
   ${rfRider(id)}
   ${id%7===0?'<path d="M14 -34v19" stroke="#374b55" stroke-width="3"/><rect x="11" y="-23" width="15" height="21" rx="3" fill="#b36b40" stroke="#603e34"/><path d="M16 -19v12m5 -12v12" stroke="#e7a970"/>':''}
  </g></g>`).join('')}</g>`;
}
const rfBaseScene=sceneFor;
sceneFor=function(name,node){
 if(LEVEL.id==='L2'&&['door_stuck','door_stuck_confirm','doors_locked'].includes(name))return rfStation({closed:true,faultOpen:false,neighborOpen:name!=='doors_locked',confirmable:name==='door_stuck_confirm'});
 if(LEVEL.id!=='L1')return rfBaseScene(name,node);
 Cinema.scene=name;
 if(['door_open','door_confirm','door_closed'].includes(name))return rfStation({closed:name==='door_closed'||sceneFacts().doors[4]?.body==='关闭',faultDoors:name==='door_closed'||sceneFacts().doors[4]?.body==='关闭'?[]:[4],near:Cinema.camera==='close',confirmable:name==='door_confirm'});
 if(name==='psl')return rfSignal();
 if(name==='ibp'||name==='locklight')return rfIBP(name);
 if(/^(lcb|bypass)_(key|select)$/.test(name))return rfLCB(name);
 if(/^interlock_(panel|key|select)$/.test(name)||name==='train')return rfPSL(name);
 if(name==='train_depart')return rfStation({closed:true,departed:true});
 if(name==='guide'){
  const facts=sceneFacts();
  // Earlier saves stored the completed protection as one flag for all three barriers and the sticker.
  const faultSticker=facts.faultSticker??facts.fence;
  return rfStation({closed:true,protectedArea:facts.fence,faultSticker,guiding:state.completed.includes('gesture')})
   .replace('</svg>',[['gesture','做引导动作'],['announce','使用引导用语'],['hurry','催促上车']].map(([id,label],i)=>{
    const x=24+i*138;
    return rfAction(id,label,`<rect x="${x}" y="466" width="129" height="30" rx="4" fill="#2e483a" stroke="#a0b393"/>${rfText(x+64.5,486,label,12)}`);
   }).join('')+'</svg>');
 }
 if(name==='protect')return rfBaseScene(name,node).replaceAll('fill="#0a1120"','fill="#3c4c3e"').replaceAll('fill="#1a2438"','fill="#a4ad9c"').replaceAll('fill="#dbe7f8"','fill="#243c37"').replaceAll('fill="#05080f"','fill="#172b27"');
 return rfBaseScene(name,node);
};
// 原互锁入口直接使用SVG字典；仅在第一关入口成功后替换外观，保留原前置检查。
const rfBind=bindSceneClicks;
bindSceneClicks=function(node){
 rfBind(node);
 const original=$('scene').onclick;
 $('scene').onclick=e=>{
  const id=e.target.closest('[data-action]')?.dataset.action;
  const allowed=id==='interlock_key_entry'&&state.completed.includes('cancel_stop')&&!state.locked&&!state.failed&&!state.finished;
  original(e);
  if(allowed){$('scene').innerHTML=sceneFor('interlock_key',node);bindSceneClicks(node);bindKeyDrag(node);}
 };
};
// 实物盘按标签中心定位。文字和锁孔共用 SVG 坐标，缩放、横竖屏不影响角度。
const rfAngle=keyUXAngle;
keyUXAngle=function(id){
 const svg=$('scene').querySelector('svg.rf-scene');
 const anchor=svg?.querySelector('.rf-key-anchor');
 if(!anchor)return rfAngle(id);
 const choice=id?svg.querySelector('[data-action="'+id+'"]'):svg.querySelector('[data-action="bypass_auto"]');
 const label=choice?.querySelector('text');
 if(!label)return 0;
 const dx=Number(label.getAttribute('x'))-Number(anchor.dataset.x);
 const dy=Number(label.getAttribute('y'))-Number(label.getAttribute('font-size'))*.35-Number(anchor.dataset.y);
 return Math.atan2(dx,-dy)*180/Math.PI;
};
const rfGeometry=keyUXGeometry;
keyUXGeometry=function(svg,node){const anchor=svg.querySelector('.rf-key-anchor');return anchor?{x:+anchor.dataset.x,y:+anchor.dataset.y}:rfGeometry(svg,node);};
const rfPaint=keyUXPaint;
function rfMountedKey(p){
 // 钥匙柄原图朝下。转为朝上作为零位，箭头与柄共用锁孔旋转中心。
 return `<g transform="translate(${p.x} ${p.y})">
  <g transform="rotate(180) scale(.8)"><ellipse cx="2" cy="22" rx="29" ry="25" fill="#08140d" opacity=".24"/>${rfKeyBody(true)}</g>
  <path d="M0 -45L-11 -30H11Z" fill="#ffca49" stroke="#322510" stroke-width="2" stroke-linejoin="round"/>
 </g>`;
}
keyUXPaint=function(node){
 rfPaint(node);
 const svg=$('scene').querySelector('svg'),key=svg?.querySelector('.kp-seated-key');
 if(key&&svg.classList.contains('rf-scene')){
  const p=keyUXGeometry(svg,node);key.classList.add('rf-key-mounted');
  // 驻留钥匙的图形以锁孔为原点；外层继续绕同一个锁孔转档。
  key.innerHTML=rfMountedKey(p);
  key.setAttribute('aria-label',KeyUX.choice?'钥匙指向'+KeyUX.choice.label:'已插入锁孔的钥匙');
 }
};
const rfInsert=doKeyInsert;
doKeyInsert=function(node){
 const svg=$('scene').querySelector('svg');
 if(!svg?.classList.contains('rf-scene'))return rfInsert(node);
 keyUXReset();if(KeyUX.busy||state.keyInserted)return;
 if(!keyUXAllowed(node)){toast('先完成本步要求的前置操作');keyUXSync(node);return;}
 const key=svg.querySelector('[data-drag="key"]');if(!key)return;
 const owner=state,step=state.current,gen=KeyUX.generation,p=keyUXGeometry(svg,node);
 const point=svg.createSVGPoint();point.x=0;point.y=0;
 const start=point.matrixTransform(key.getScreenCTM()).matrixTransform(svg.getScreenCTM().inverse());
 const ghost=document.createElementNS('http://www.w3.org/2000/svg','g');ghost.classList.add('rf-inserting-key');ghost.setAttribute('pointer-events','none');ghost.innerHTML=rfKeyBody();svg.append(ghost);key.style.opacity='0';
 const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 ghost.style.transform=`translate(${start.x}px,${start.y}px)`;
 KeyUX.busy=true;KeyUX.phase='inserting';keyUXSync(node);svg.querySelector('.lock-hole')?.classList.add('rf-insert-target');
 const valid=()=>owner===state&&step===state.current&&gen===KeyUX.generation&&!state.failed&&!state.finished;
 const later=(fn,ms)=>scheduleStep(()=>{if(!valid()){ghost.remove();return;}fn();},ms);
 void ghost.getBoundingClientRect();ghost.style.transform=`translate(${p.x}px,${p.y-55}px) rotate(180deg)`;
 later(()=>{ghost.classList.add('rf-key-push');ghost.style.transform=`translate(${p.x}px,${p.y}px) rotate(180deg)`;$('keyStatus').textContent='钥匙对准锁孔，正在推入';},reduced?0:430);
 later(()=>{ghost.classList.add('rf-key-seated');ghost.innerHTML=rfKeyBody(true);$('keyStatus').textContent='钥匙已插入到位';AudioFX.click();},reduced?0:850);
 // 保留到位钥匙，直至原处理器切换档位盘面，避免中间出现空锁孔。
 later(()=>{keyUXOriginalInsert(node);KeyUX.phase='seated';keyUXSync(node);},reduced?0:1080);
};
document.querySelector('.start-ver').textContent=RF_VERSION+' · 第一关实物场景预览';
