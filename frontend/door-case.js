// 每局只保存方向和起始编号。交互、判分和动作动画沿用模板槽位。
function drawDoorCase(level, random=Math.random) {
  const side=random()<.5?'A':'B';
  const pick=count=>Math.floor(random()*count);
  if(level==='L3'||level==='L4') return {side,number:1+4*pick(5)};
  if(level==='L6') return {side,number:1+pick(6)};
  return {side,number:level==='L7'?2+pick(22):1+pick(24)};
}

function doorLayout(level, saved) {
  const multi=level==='L3'||level==='L4', emergency=level==='L6';
  const side=saved?.side==='B'?'B':'A';
  const n=saved?.number;
  const valid=Number.isInteger(n)&&n>=1&&n<=24&&
    (multi?n<=17&&n%4===1:emergency?n<=6:level!=='L7'||(n>=2&&n<=23));
  // 旧存档继续使用原题，不在续练时换题。
  const number=valid?n:multi||emergency?1:4;
  const first=multi?number:emergency?number*2-1:Math.max(1,Math.min(17,number-3));
  const slots=Array.from({length:8},(_,i)=>first+i);
  if(!multi&&!emergency){
    // 首尾门也要让八个汇报选项互异，且相邻门始终在界内。
    function place(index,value){
      const other=slots.indexOf(value);
      [slots[index],slots[other]]=[slots[other],slots[index]];
    }
    place(3,number);
    place(2,number===1?2:number-1);
    if(number<24&&number>1)place(4,number+1);
  }
  const direction=side==='A'?'上行':'下行';
  const label=slot=>slots[slot-1]+side;
  const location=multi?label(1)+'–'+label(8):emergency?'E'+number:label(4);
  function format(text){
    if(typeof text!=='string')return text;
    if(multi)text=text.replace(/第(一|二)节/g,(_,k)=>'第'+((first-1)/4+(k==='一'?1:2))+'节');
    return text.replace(/上行（或下行）|上下行|E[1-4](?!\d)|(?<![\d.])[1-8](?:A|号门|#)(?!\d)/g,token=>{
      if(token.startsWith('上'))return direction;
      if(token.startsWith('E'))return emergency?'E'+number:token;
      return label(Number(token[0]))+(token.endsWith('门')?'门':'');
    });
  }
  return {side,number,direction,location,first,multi,label,format};
}

let activeDoors=null;
function doorLabel(slot){return activeDoors?activeDoors.label(slot):slot+'A';}
function doorTextForCase(text){return activeDoors?activeDoors.format(text):text;}
function caseTitle(){
  return activeDoors.direction+' · '+doorTextForCase(LEVEL.fullTitle);
}

function applyDoorCase(saved){
  activeDoors=doorLayout(LEVEL.id,saved);
  const {side,number,format}=activeDoors;
  state.doorCase={side,number};
  // 深拷贝仅替换文案，保留 ID、出题分支、函数及配分。
  function localize(value){
    if(Array.isArray(value))return value.map(localize);
    if(value&&typeof value==='object')
      return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,localize(v)]));
    return format(value);
  }
  NODES=localize(LEVEL.nodes);
}

// 只处理 SVG 的可读文字，不改路径、颜色、控件 ID 及用于选择门体的属性。
const templateScene=sceneFor;
sceneFor=function(...args){
  const svg=templateScene(...args);
  if(!activeDoors||!svg)return svg;
  return svg.replace(/(aria-label="|data-fault-sticker=")([^"]*)"/g,
    (_,prefix,value)=>prefix+doorTextForCase(value)+'"')
    .replace(/>([^<>]+)</g,(_,text)=>'>'+doorTextForCase(text)+'<');
};
