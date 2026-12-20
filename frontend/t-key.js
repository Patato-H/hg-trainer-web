/* T型钥匙使用原动作入口播放操作示意，动画结束后只调用一次原处理器。 */
const TKeyUX={owner:null,step:null,busy:false,generation:0};
function tKeyReset(){
 if(TKeyUX.owner!==state||TKeyUX.step!==state.current){TKeyUX.owner=state;TKeyUX.step=state.current;TKeyUX.busy=false;TKeyUX.generation++;$('scene').classList.remove('tk-busy');$('actions').classList.remove('tk-busy');$('tKeyStatus').hidden=true;}
}
function tKeyIsAction(act){return !!act&&['tkey','t_open','t_close','t_remove'].includes(act.id);}
function tKeyCanAct(act,node){
 if(state.failed||state.finished||state.locked||state.completed.includes(act.id))return false;
 const required=(node.correctActions||[]).find(a=>a.id===act.id),after=act.after||required?.after;
 return !after||state.completed.includes(after);
}
function tKeyTarget(svg){
 if(LEVEL.id==='L6')return svg.querySelector('[data-emergency]');
 if(state.current==='4.7c'){
  const door=(sceneFacts().firstTrain || FIRST_TRAIN)[1];
  return svg.querySelector('[data-door="'+(door-1)+'"]');
 }
 return svg.querySelector('[data-door="3"]');
}
function tKeyAnimate(act,node,commit){
 tKeyReset();if(TKeyUX.busy)return;
 if(!tKeyCanAct(act,node))return commit();
 const owner=state,step=state.current,generation=TKeyUX.generation,svg=$('scene').querySelector('svg');
 TKeyUX.busy=true;$('scene').classList.add('tk-busy');$('actions').classList.add('tk-busy');
 const buttons=[...$('actions').querySelectorAll('button')].map(button=>({button,disabled:button.disabled}));
 buttons.forEach(({button})=>{button.disabled=true;});
 const status=$('tKeyStatus');status.hidden=false;
 status.textContent=act.id==='t_remove'?'正在移除异物':act.id==='t_close'?'使用T型钥匙，手动拉合门体':'T型钥匙插入到位，开始手动操作';
 const target=svg&&tKeyTarget(svg),reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let layer=null;const animations=[];
 if(svg&&typeof svg.createSVGPoint==='function'){
  let x=426,y=285;
  if(target){const r=target.getBoundingClientRect(),point=svg.createSVGPoint();point.x=r.x+r.width*.5;point.y=r.y+r.height*.66;const local=point.matrixTransform(svg.getScreenCTM().inverse());x=local.x;y=local.y;}
  if(act.id!=='t_remove'){
   layer=document.createElementNS('http://www.w3.org/2000/svg','g');layer.classList.add('tk-instrument');layer.setAttribute('aria-hidden','true');layer.setAttribute('transform',`translate(${x} ${y})`);
   layer.innerHTML='<ellipse cx="0" cy="7" rx="17" ry="5" fill="#071722" opacity=".35"/><circle r="10" fill="#17323e" stroke="#a8b8b5" stroke-width="2"/><g class="tk-tool"><path d="M0 0V-42M-24-42H24" stroke="#756849" stroke-width="9" stroke-linecap="round"/><path d="M-1-1V-42M-22-44H22" stroke="#e2cd94" stroke-width="5" stroke-linecap="round"/><path d="M0-4V-35" stroke="#fbefcb" stroke-width="1.5"/></g>';
   svg.append(layer);
  }
  const realistic=!!svg?.classList.contains('rf-scene');
  const leaves=target?[...target.querySelectorAll(realistic?'.rf-leaf':LEVEL.id==='L6'?':scope > g':'.v-leaf')]:[];
  if(target?.hasAttribute('data-door')&&act.id!=='t_remove'){
    if(act.id==='t_close')AudioFX.closing();
    // T 型钥匙直接移动当前门扇，先设置到位后的灯态，再覆盖运动黄闪。
    const lamp=target.querySelector('[data-lamp]');
    if(lamp){
      const cx=Number(lamp.querySelector('.rf-glow').getAttribute('cx'));
      lamp.outerHTML=rfHeadLamp(cx,Number(target.dataset.door)+1,act.id==='t_close'?'off':'open');
      if(!reduce)showMovingLamp(target,680);
    }
  }
  if(!reduce)leaves.slice(0,LEVEL.id==='L6'?1:2).forEach((leaf,i)=>{
   if(typeof leaf.animate!=='function')return;
   const direction=i===0?-1:1,open=realistic?leaf.getAttribute('data-open-transform'):`translateX(${direction*(LEVEL.id==='L6'?22:19)}px)`,closed='translateX(0px)';
   const frames=act.id==='t_close'?[{transform:open},{transform:closed}]:LEVEL.id==='L6'?[{transform:open},{transform:closed,offset:.5},{transform:open}]:[{transform:closed},{transform:open}];
   if(act.id!=='t_remove')animations.push(leaf.animate(frames,{duration:680,easing:'ease-in-out',fill:'forwards'}));
  });
  if(act.id==='t_remove'&&!reduce){const text=[...svg.querySelectorAll('text')].find(t=>t.textContent==='异物');const item=text?.parentElement;if(item?.animate)animations.push(item.animate([{opacity:1},{opacity:0}],{duration:440,fill:'forwards'}));}
 }
 const milliseconds=reduce?0:720;
 scheduleStep(()=>{
  layer?.remove();
  if(owner!==state||step!==state.current||generation!==TKeyUX.generation){animations.forEach(a=>a.cancel());return;}
  TKeyUX.busy=false;$('scene').classList.remove('tk-busy');$('actions').classList.remove('tk-busy');
  buttons.forEach(({button,disabled})=>{if(button.isConnected)button.disabled=disabled;});
  const out=commit();
  setTimeout(()=>animations.forEach(a=>{if(!a.effect?.target?.isConnected)a.cancel();}),1000);
  status.textContent=state.failed?'本次操作请按原流程复盘':act.feedback||'操作已完成，继续按流程确认';
  return out;
 },milliseconds);
}
const tKeyStatus=document.createElement('div');tKeyStatus.id='tKeyStatus';tKeyStatus.hidden=true;tKeyStatus.setAttribute('role','status');tKeyStatus.setAttribute('aria-live','polite');$('actions').before(tKeyStatus);
const tKeyBaseHandle=handleMulti;
handleMulti=function(act,el){const node=NODES[state.current];if(tKeyIsAction(act)&&node.correctActions?.some(a=>a.id===act.id))return tKeyAnimate(act,node,()=>tKeyBaseHandle(act,el));return tKeyBaseHandle(act,el);};
const tKeyBaseActions=renderActions;
renderActions=function(node){tKeyBaseActions(node);tKeyReset();for(const button of $('actions').querySelectorAll('button')){
 const act=node.actions?.find(a=>a.correct&&tKeyIsAction(a)&&a.label===button.textContent.trim());if(!act)continue;
 const original=button.onclick;button.onclick=()=>tKeyAnimate(act,node,original);
}};
const tKeyBaseBind=bindSceneClicks;
bindSceneClicks=function(node){tKeyBaseBind(node);const original=$('scene').onclick;$('scene').onclick=e=>{
 const target=e.target.closest('[data-action]'),act=node.actions?.find(a=>a.correct&&a.id===target?.dataset.action&&tKeyIsAction(a));
 if(act){e.stopPropagation();return tKeyAnimate(act,node,()=>original(e));}return original(e);
};};
const tKeyBaseRender=render;render=function(){tKeyReset();return tKeyBaseRender();};
document.querySelector('.start-ver').textContent='1.19.3 · 八关钥匙操作整合版';
