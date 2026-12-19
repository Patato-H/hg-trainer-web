// 每局存方向和起始编号。滑动门动画、判分用原模板槽位，设备铭牌用实际门号。
function drawDoorCase(level, random=Math.random) {
  const side=random()<.5?'A':'B';
  const pick=count=>Math.floor(random()*count);
  if(level==='L3'||level==='L4') return {side,number:1+4*pick(5)};
  if(level==='L6') return {side,number:1+pick(6)};
  return {side,number:level==='L7'?2+pick(22):1+pick(24)};
}

// 只给前六对应急门编号。偶数门和下一道奇数门之间是固定门。
function platformGap(left) {
  if(left%2===0)return '固定门';
  return left<=11?'E'+((left+1)/2):'应急门';
}

function doorLayout(level, saved) {
  const multi=level==='L3'||level==='L4', emergency=level==='L6';
  const side=saved?.side==='B'?'B':'A';
  const n=saved?.number;
  const valid=Number.isInteger(n)&&n>=1&&n<=24&&
    (multi?n<=17&&n%4===1:emergency?n<=6:level!=='L7'||(n>=2&&n<=23));
  // 旧存档继续使用原题，不在续练时换题。
  const number=valid?n:multi||emergency?1:4;
  const first=multi?number:emergency?number*2-1:1+8*Math.floor((number-1)/8);
  const direction=side==='A'?'上行':'下行';
  const faultLeft=!multi&&!emergency&&level!=='L7'&&number%2===1;
  const pair=faultLeft?[4,3]:[3,4];
  function physical(slot){
    if(multi||emergency)return first+Number(slot)-1;
    if(level==='L7')return number+Number(slot)-4;
    return Number(slot)===3?(faultLeft?number+1:number-1):number;
  }
  const label=slot=>physical(slot)+side;
  const location=multi?label(1)+'–'+label(8):emergency?'E'+number:label(4);
  // 仅解析评估节点和手册中的旧文案，不扫描 SVG、属性、动作 ID 或评分配置。
  function format(text){
    if(multi)text=text.replace(/第(一|二)节/g,(_,k)=>'第'+((first-1)/4+(k==='一'?1:2))+'节');
    return text.replace(/上行（或下行）|上下行|E1(?!\d)|(?<![\d.])[1-8](?:A|号门|#)(?!\d)/g,token=>{
      if(token.startsWith('上'))return direction;
      if(token==='E1')return emergency?location:token;
      return label(Number(token[0]))+(token.endsWith('门')?'门':'');
    });
  }
  return {side,number,direction,location,first,multi,physical,label,format,faultLeft,pair};
}

let activeDoors=null;
function doorLabel(slot){return activeDoors?activeDoors.label(slot):slot+'A';}
function doorTextForCase(text){return activeDoors?activeDoors.format(text):text;}
function showCaseLocation(){
  return state.finished||(!isAssessment()&&!independentPractice());
}
function caseTitle(){
  const title=showCaseLocation()?doorTextForCase(LEVEL.fullTitle):LEVEL.subtitle;
  return activeDoors.direction+' · '+title;
}

// 汇报的八项按整组自然排列，判分绑定实际编号，不依赖第四个勾选框。
function singleDoorReport(items,layout){
  const common=items.filter(item=>!/^door\d+Open$/.test(item.id));
  const choices=Array.from({length:8},(_,index)=>{
    const number=layout.first+index;
    const name=number+layout.side;
    return {id:'door'+name+'Open',label:name+' 门常开',ok:number===layout.number,category:'body'};
  });
  return common.concat(choices);
}

function applyDoorCase(saved){
  activeDoors=doorLayout(LEVEL.id,saved);
  const {side,number,format}=activeDoors;
  state.doorCase={side,number};
  function localize(item){
    const copy={...item};
    for(const key of ['title','desc','brief','label','feedback','doneMsg']){
      if(typeof item[key]==='string')copy[key]=format(item[key]);
    }
    for(const key of ['items','actions','correctActions','options']){
      if(Array.isArray(item[key]))copy[key]=item[key].map(localize);
    }
    if(item.keyFlow)copy.keyFlow=localize(item.keyFlow);
    if(item.pickDoor)copy.pickDoor=localize(item.pickDoor);
    return copy;
  }
  NODES=Object.fromEntries(Object.entries(LEVEL.nodes).map(([id,node])=>[id,localize(node)]));
  if(LEVEL.id==='L1')NODES['1.1'].items=singleDoorReport(NODES['1.1'].items,activeDoors);
}
