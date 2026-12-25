/* Learner preferences and home controls. */
const playerAppearance=window.matchMedia('(prefers-color-scheme: dark)');
const playerThemeControls=[...document.querySelectorAll('[data-player-theme]')];

function readPlayerPreference(key){
  try{return localStorage.getItem(key);}catch(error){return null;}
}

function writePlayerPreference(key,value){
  try{localStorage.setItem(key,value);}catch(error){}
}

let playerTheme=readPlayerPreference('hg_player_theme');

function applyPlayerTheme(){
  const manual=playerTheme==='light'||playerTheme==='dark';
  if(manual) document.documentElement.dataset.theme=playerTheme;
  else delete document.documentElement.dataset.theme;
  const dark=manual ? playerTheme==='dark' : playerAppearance.matches;
  syncBrowserBar();
  playerThemeControls.forEach(button=>{
    const label=dark?'切换浅色模式':'切换深色模式';
    button.dataset.appearance=dark?'dark':'light';
    button.setAttribute('aria-label',label);
    button.title=label;
  });
}

applyPlayerTheme();
if(playerAppearance.addEventListener) playerAppearance.addEventListener('change',applyPlayerTheme);
else playerAppearance.addListener(applyPlayerTheme);
playerThemeControls.forEach(button=>button.addEventListener('click',()=>{
  playerTheme=button.dataset.appearance==='dark'?'light':'dark';
  writePlayerPreference('hg_player_theme',playerTheme);
  applyPlayerTheme();
}));

const practicePreference='hg_player_practice_style';
setPracticeStyle(readPlayerPreference(practicePreference));
$('practiceOptions').addEventListener('change',()=>writePlayerPreference(practicePreference,selectedPracticeStyle));

const playerSetMode=setMode;
setMode=function(mode){
  playerSetMode(mode);
  if(LEVEL.id==='L5' && !state.started && state.mode==='practice'){
    branchSettings.fifth=practiceFifth;
    configureCase();
  }
  if(LEVEL.id==="L5"){PROG_KEY=trainingKey(LEVEL);syncFifthMenu();refreshResume();}
  renderHomeMode();
  if(!remediation) writePlayerPreference('hg_player_mode',state.mode);
};
setMode(readPlayerPreference('hg_player_mode'));

const playerResume=resumeGame;
resumeGame=function(){
  playerResume();
  if(!state.started) return;
  setPracticeStyle(selectedPracticeStyle);
  writePlayerPreference('hg_player_practice_style',selectedPracticeStyle);
  refreshPracticeHistory();
};

const playerLevelPreference='hg_player_level';
const playerSetLevel=setLevel;
setLevel=function(id,behavior='smooth'){
  if(id==='L5'&&!state.started && state.mode==='practice')branchSettings.fifth=practiceFifth;
  playerSetLevel(id);
  if(LEVEL.id!==id) return;
  renderHomeLevel(id,behavior);
  syncFifthMenu();
  if(!$('startScreen').classList.contains('hide')) writePlayerPreference(playerLevelPreference,id);
  refreshPracticeHistory();
};
const playerBackHome=backHome;
backHome=function(){
  playerBackHome();
  refreshPracticeHistory();
};

$('empInput').addEventListener('input',()=>{
  $('loginTip').textContent='';
  refreshResume();
  refreshPracticeHistory();
});
window.addEventListener('pageshow',()=>{
  if(state.started) return;
  renderHomeLevel(LEVEL.id,'instant');
  refreshResume();
  refreshPracticeHistory();
});
window.addEventListener('storage',event=>{
  if(state.started) return;
  if(event.key===null||event.key.startsWith('hg_progress_')) refreshResume();
  if(event.key===null||event.key.startsWith('hg_player_practice_result_')) refreshPracticeHistory();
});

const savedHomeLevel=readPlayerPreference(playerLevelPreference);
setLevel(LEVELS[savedHomeLevel]?.ready ? savedHomeLevel : 'L1','instant');
refreshResume();

/* Standard keyboard activation for scene controls uses the existing click handler. */
const playerBindSceneClicks=bindSceneClicks;
bindSceneClicks=function(node){
  playerBindSceneClicks(node);
  const scene=$('scene');
  const svg=scene.querySelector('svg');
  const controls=scene.querySelectorAll('[data-action]');
  if(controls.length && svg?.getAttribute('role')==='img') svg.setAttribute('role','group');
  for(const control of controls){
    if(!control.hasAttribute('role')) control.setAttribute('role','button');
    const door=control.dataset.door;
    if(!control.hasAttribute('tabindex')) control.setAttribute('tabindex','0');
    if(!control.hasAttribute('aria-label')){
      const label=door===undefined?simulationActionLabel({id:control.dataset.action},control):(Number(door)+1)+'A 门';
      control.setAttribute('aria-label',label||'现场控件');
    }
  }
};
$('scene').addEventListener('keydown',event=>{
  const control=event.target.closest('[data-action]');
  if(!control || event.repeat || !['Enter',' '].includes(event.key)) return;
  event.preventDefault();
  control.dispatchEvent(new MouseEvent('click',{bubbles:true}));
});
const playerPanTo=rfPanTo;
rfPanTo=function(offset,instant){
  playerPanTo(offset,instant);
  const first=offset===0?0:4;
  for(const door of $('scene').querySelectorAll('#rfDoorWorld [data-door][data-action]')){
    const index=Number(door.dataset.door);
    const visible=index>=first&&index<first+4;
    door.setAttribute('tabindex',visible?'0':'-1');
    door.setAttribute('aria-hidden',String(!visible));
  }
};

let renderedPlayerState,renderedPlayerStep;
const playerRender=render;
render=function(){
  const firstRender=state!==renderedPlayerState;
  if(firstRender || state.current!==renderedPlayerStep){
    renderedPlayerState=state;
    renderedPlayerStep=state.current;
    for(const id of ['trainingMain','sceneColumn','panel']) $(id).scrollTop=0;
  }
  playerRender();
  if(firstRender && !state.finished){
    $('stepTitle').tabIndex=-1;
    $('stepTitle').focus({preventScroll:true});
  }
};

document.addEventListener('keydown',event=>{
  const manual=$('manualLayer').classList.contains('show');
  const openModal=$('modalLayer').classList.contains('show');
  if(!manual && !openModal) return;
  if(event.key==='Escape'){
    if(manual) closeManual();
    else if($('exitHeading')) cancelTrainingExit();
    else if($('modalLayer').querySelector('.result-close')) closePracticeHistory();
    return;
  }
  if(event.key!=='Tab') return;
  const layer=$(manual?'manualLayer':'modalLayer');
  const focusable=[...layer.querySelectorAll('button:not(:disabled),summary')];
  const first=focusable[0],last=focusable.at(-1);
  if(!first) return;
  if(event.shiftKey&&(document.activeElement===first||document.activeElement.tabIndex===-1)){
    event.preventDefault();
    last.focus();
  }else if(!event.shiftKey&&document.activeElement===last){
    event.preventDefault();
    first.focus();
  }
});

/* The browser's own bars take the colour of whatever screen is showing. */
function syncBrowserBar(){
  const meta=document.querySelector('meta[name="theme-color"]');
  if(!meta) return;
  const solid=color=>color&&color!=='rgba(0, 0, 0, 0)'&&color!=='transparent';
  const home=document.getElementById('startScreen');
  if(home&&!home.classList.contains('hide')){
    const declared=getComputedStyle(home).getPropertyValue('--bar').trim();
    if(declared){meta.content=declared;return;}
    const own=getComputedStyle(home).backgroundColor;
    if(solid(own)){meta.content=own;return;}
  }
  const app=document.getElementById('app');
  const panel=app?getComputedStyle(app).backgroundColor:'';
  meta.content=solid(panel)?panel:getComputedStyle(document.body).backgroundColor;
}
function stepLevel(step){
  setLevel('L'+Math.min(8,Math.max(1,LEVEL.no+step)));
}
const playerSetTrainingVisible=setTrainingVisible;
setTrainingVisible=function(visible){playerSetTrainingVisible(visible);syncBrowserBar();};
syncBrowserBar();

/* Home: the highlighted level card, the captions and the row labels mirror the
   current selection. Works for every home layout in variants/*. */
function renderHomeLevel(id,behavior='smooth'){
  const tile=document.querySelector('.lv-tile[data-level="'+id+'"]');
  const no=$('homeLevelNo');
  if(no&&tile){
    no.textContent=LEVEL.name;
    $('homeLevelName').textContent=tile.dataset.name;
    const icon=document.querySelector('#startScreen .hc-icon');
    if(icon) icon.innerHTML=tile.querySelector('svg').outerHTML;
  }
  // only a band that really scrolls is scrolled; a grid must not move
  const track=tile&&tile.parentElement;
  if(track&&track.scrollWidth>track.clientWidth+1){
    // A programmatic scroll must not be read back as a swipe.
    clearTimeout(track._t);
    window.__hgScrollUntil=Date.now()+700;
    const frame=track.getBoundingClientRect();
    const card=tile.getBoundingClientRect();
    track.scrollTo({left:track.scrollLeft+card.left+card.width/2-frame.left-frame.width/2,behavior});
  }
  for(const arrow of document.querySelectorAll('#startScreen [data-step]')){
    const step=Number(arrow.dataset.step);
    arrow.disabled=(step<0&&LEVEL.no<=1)||(step>0&&LEVEL.no>=8);
  }
}
function renderHomeMode(){
  const hint=$('modeHint');
  const exam=state.mode==='exam';
  // 考核时把说明并进链接，一行放得下，切换模式页面就不会跳
  if(hint){
    hint.hidden=exam;
    if(!exam) hint.textContent='不限时 · 可重试';
    hint.closest('.seg-note').dataset.side=exam?'right':'left';
  }
  const rules=$('examRules');
  if(rules) rules.textContent=exam?'按表计分 · 一票否决 · 查看规则':'考核规则';
  for(const label of document.querySelectorAll('#startScreen [data-follows="practiceOptions"]')) label.dataset.off=exam?'1':'';
  // the switch itself stays in place (dimmed) so the page does not jump
  const practice=document.getElementById('practiceOptions');
  if(practice&&practice.dataset.off==='1') setPracticeOptionsOff(true);
  renderHomeStyle();
}
function renderHomeStyle(){
  const hint=$('styleHint');
  if(hint){hint.textContent=selectedPracticeStyle==='independent'?'自己观察现场并操作':'跟着步骤提示操作';hint.closest('.seg-note').dataset.side=selectedPracticeStyle==='independent'?'right':'left';}
}
const playerSetPracticeStyle=setPracticeStyle;
setPracticeStyle=function(style){playerSetPracticeStyle(style);renderHomeStyle();};
renderHomeLevel(LEVEL.id);
renderHomeMode();
syncBrowserBar();
syncBrowserBar();
