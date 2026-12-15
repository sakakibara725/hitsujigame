'use strict';
const RASTER_SCALE=3;
function makeCanvas(w=600,h=450,scale=2){const c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);c.getContext('2d').setTransform(scale,0,0,scale,0,0);return c;}
function prepareDisplay(c,scale=RASTER_SCALE){c.width=600*scale;c.height=450*scale;c.getContext('2d').setTransform(scale,0,0,scale,0,0);return c;}

const styles=[
['afro','アフロひつじ','ヘルメットで頭を守るように、準備をひとつしておくと、思いきって新しいことに飛び込める一年になりそう。','ヘルメット','☁'],
['belly','腹巻きひつじ','頼れる人とのつながりが、あなたの安全帯に。ちょっと勇気のいることにも、安心して挑戦できる一年になりそう。','安全帯','◎'],
['dots','水玉ひつじ','丸シールで目印をつけるように、日々の「いいこと」をひとつずつ拾っていくと、小さな幸せが増える一年になりそう。','丸シール','∴'],
['stripe','しましまひつじ','メジャーで測るように、時間や気持ちにどれくらい余裕があるか確かめてみて。自分にちょうどいいペースで進める一年になりそう。','メジャー','≋'],
['fluffy','もこもこひつじ','大事なものをプチプチで包むように、自分にもクッションを。ひと息つく時間を取ると、心にふわっと余裕が生まれる一年になりそう。','プチプチ','❋'],
['clean','すっきりひつじ','はさみで余分なところを切り落とすように、抱えすぎた予定を少し減らしてみて。身軽に次へ進める一年になりそう。','はさみ','✧']
];
const activePatterns=new Set(styles.map(s=>s[0]));
const points=[];
// Seeded random sampling: no rows, spiral or repeating tuft sizes.
let seed=42731;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function inSheep(x,y){return (Math.abs((x-272)/184)**2.8+Math.abs((y-232)/101)**2.8<1&&!(x>396&&y<145))||(x>410&&((x-450)/55)**2+((y-110)/30)**2<1);}
for(let n=0;n<12000&&points.length<380;n++){const x=67+rand()*455,y=75+rand()*290,r=10+rand()*12;if(inSheep(x,y)&&!points.some(p=>(p.x-x)**2+(p.y-y)**2<((p.r+r)*.39)**2))points.push({x,y,r,on:true,cut:0,tilt:rand()-.5,stretch:.7+rand()*.4});}// Fill small gaps between the randomly spaced wool tufts before play.
for(let y=79;y<345;y+=9)for(let x=75;x<510;x+=9)if(inSheep(x,y)&&!points.some(p=>Math.hypot(p.x-x,p.y-y)<p.r*.72))points.push({x,y,r:14+rand()*3,on:true,cut:0,tilt:rand()-.5,stretch:.9});
points.sort((a,b)=>a.y-b.y);
function keep(id,p){const{x,y}=p;switch(id){case'afro':return x>410&&y<139;case'belly':return x>228&&x<300&&y>130;case'scarf':return x>395&&y>189&&y<238;case'socks':return y>328;case'pack':return x>218&&x<337&&y<215;case'pants':return x<181&&y>220;case'mohawk':return x>434&&x<465&&y<130;case'beard':return x>426&&y>180&&y<223;case'dots':return [[150,231],[265,192],[350,276],[239,306]].some(([a,b])=>(x-a)**2+(y-b)**2<27**2);case'stripe':return x<396&&y>133&&Math.floor((y-133)/36)%2===0;case'fluffy':return true;default:return false;}}
// Recognise scattered islands anywhere, rather than requiring the sample dots' positions.
function scatteredWool(ps){const body=ps.filter(p=>p.on&&!(p.x>410&&p.y<139)),pending=new Set(body),groups=[];while(pending.size){const first=pending.values().next().value,group=[first],queue=[first];pending.delete(first);while(queue.length){const a=queue.pop();for(const b of pending)if(Math.hypot(a.x-b.x,a.y-b.y)<(a.r+b.r)*.78){pending.delete(b);group.push(b);queue.push(b);}}if(group.length>=3)groups.push(group);}const compact=groups.filter(g=>{const xs=g.map(p=>p.x),ys=g.map(p=>p.y),w=Math.max(...xs)-Math.min(...xs)+24,h=Math.max(...ys)-Math.min(...ys)+24;return Math.max(w/h,h/w)<2.7&&Math.max(w,h)<145;});return compact.length>=3&&compact.reduce((n,g)=>n+g.length,0)>body.length*.55;}
// Compare how much wool was kept inside each shape versus outside it.
// Look for a broad horizontal cut with wool above and below it.
function horizontalCut(ps){
 const body=ps.filter(p=>p.x>=110&&p.x<395);
 for(let y=169;y<=295;y+=9){
  let spans=0;
  for(let x=110;x<395;x+=95){
   let total=0,cut=0,above=0,below=0;
   for(const p of body){
    if(p.x<x||p.x>=x+95)continue;
    const dy=p.y-y;
    if(Math.abs(dy)<=13){total++;if(!p.on)cut++;}
    else if(p.on&&Math.abs(dy)<=63){if(dy<0)above++;else below++;}
   }
   if(total>=3&&cut>=total*.65&&above>=2&&below>=2)spans++;
  }
  if(spans===3)return true;
 }
 return false;
}
function classify(ps) {
  const remaining = ps.filter(p => p.on);
  const fraction = remaining.length / ps.length;
  const style = id => styles.find(entry => entry[0] === id);
  if (fraction < .045) return style('clean');
  if (fraction > .92) return style('fluffy');
  if (fraction <= .73 && scatteredWool(ps)) return style('dots');
  if (horizontalCut(ps)) return style('stripe');
  if (fraction > .73) return style('fluffy');

  let bestId = null;
  let bestScore = 0;
  for (const id of ['afro', 'belly', 'dots', 'stripe']) {
    const region = ps.filter(p => keep(id, p));
    const hits = region.filter(p => p.on).length;
    const inside = hits / region.length;
    const outside = (remaining.length - hits) / (ps.length - region.length);
    const separation = inside - outside;
    const minimumSeparation = id === 'stripe' ? .22 : .14;
    if (separation < minimumSeparation) continue;

    const precision = hits / remaining.length;
    const score = separation * (.35 + .65 * precision);
    if (score > bestScore) {
      bestId = id;
      bestScore = score;
    }
  }
  if (bestId) return style(bestId);
  return style(fraction < .28 ? 'dots' : 'fluffy');
}

const $=id=>document.getElementById(id),canvas=prepareDisplay($('sheep'),matchMedia('(pointer: coarse)').matches?1.5:2),ctx=canvas.getContext('2d');prepareDisplay($('titleSheep'));prepareDisplay($('resultSheep'));let history=[],drawing=false,last=null,edited=false,result=null;let found=[];try{found=JSON.parse(localStorage.getItem('fukugari-collection')||'[]');if(!Array.isArray(found))found=[];found=[...new Set(found.filter(id=>activePatterns.has(id)))];}catch{};
// Both the guide and collection use this single six-sheep catalogue.
function populateGuide(){const select=$('guide'),free=document.createElement('option');free.value='';free.textContent='自由刈り（ガイドなし）';select.replaceChildren(free);const group=document.createElement('optgroup');group.label='羊のお手本・全'+styles.length+'種類';for(const s of styles){const option=document.createElement('option');option.value=s[0];option.textContent=s[1];group.append(option);}select.append(group);}
populateGuide();
function syncGuidePicker(){const id=$('guide').value,s=styles.find(s=>s[0]===id);$('guidePicker').textContent=(s?s[1]:'自由刈り（ガイドなし）')+' ⌄';}
function openGuidePicker(){const options=$('guideOptions');options.replaceChildren();for(const item of [['','自由刈り（ガイドなし）','✂'],...styles.map(s=>[s[0],s[1],s[4]])]){const button=document.createElement('button');button.type='button';button.className='guide-option';button.textContent=item[2]+' '+item[1];button.setAttribute('aria-pressed',String($('guide').value===item[0]));button.onclick=()=>{$('guide').value=item[0];$('guide').onchange();$('guideDialog').close();$('guidePicker').focus();};options.append(button);}$('guideDialog').showModal();}
$('guidePicker').onclick=openGuidePicker;$('guideClose').onclick=()=>{$('guideDialog').close();$('guidePicker').focus();};syncGuidePicker();
function ellipse(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
const SHEEP_INK='#252c29',WOOL='#fffdf5';
function puff(c,x,y,r,stretch=.85,tilt=0){c.save();c.translate(x,y);c.rotate(tilt);ellipse(c,0,0,r,r*stretch,WOOL);ellipse(c,-r*.48,-r*.23,r*.6,r*.51,WOOL);ellipse(c,r*.4,r*.16,r*.59,r*.48,WOOL);c.restore();}
const guideMasks=new Map();
// Use the very same tuft sprites and keep() rule as the automatic finish.
// The coloured area is current fleece minus fleece that will be kept.
function silhouette(c,id,part='body'){
 if(!id)return;for(const key of guideMasks.keys())if(!key.startsWith(id+':'))guideMasks.delete(key);const ps=part==='head'?headPoints:bodyPoints,key=fleeceRevision,slot=id+':'+part;let cached=guideMasks.get(slot);
 if(!cached||(cached.key!==key&&(!drawing||performance.now()-cached.at>=80))){const mask=cached?.mask||makeCanvas(600,450,1),remaining=cached?.remaining||makeCanvas(600,450,1);const m=mask.getContext('2d'),k=remaining.getContext('2d');m.globalCompositeOperation='source-over';m.clearRect(0,0,600,450);k.clearRect(0,0,600,450);for(const p of ps)if(p.on){const h=part==='head'?headTuft(p):p,draw=t=>part==='head'?stamp(t,woolSheet,p,h.x,h.y,41.6):stamp(t,woolSheet,p,p.x,p.y);draw(m);if(keep(id,p))draw(k);}m.globalCompositeOperation='destination-out';m.drawImage(remaining,0,0,600,450);m.globalCompositeOperation='source-in';m.fillStyle='#d67845';m.fillRect(0,0,600,450);cached={key,mask,remaining,at:performance.now()};guideMasks.set(slot,cached);}
 c.save();c.globalAlpha=.48;c.drawImage(cached.mask,0,0,600,450);c.restore();
}

const resultIdleFleece=makeCanvas();let resultIdleStart=0;
const fleece=makeCanvas(600,450,canvas.width/600);const fc=fleece.getContext('2d');
// Batch wool from shared textures. Outline all visible tufts before filling.
const sheetRows=Math.ceil(points.length/24);
const woolSheet=makeCanvas(24*64,sheetRows*64,1.5),inkSheet=makeCanvas(24*64,sheetRows*64,1.5);

const headPoints=[],bodyPoints=[];
points.forEach((p,i)=>{
 const x=(i%24)*64+32,y=Math.floor(i/24)*64+32;
 p.sx=(x-32)*1.5;p.sy=(y-32)*1.5;
 puff(woolSheet.getContext('2d'),x,y,p.r,p.stretch,p.tilt);
 {
 const ink=inkSheet.getContext('2d'),rim=2.5;
 ink.save();ink.translate(x,y);ink.rotate(p.tilt);ink.fillStyle=SHEEP_INK;
 for(const [dx,dy,rx,ry] of [[0,0,1,p.stretch],[-.48,-.23,.6,.51],[.4,.16,.59,.48]]){
   ellipse(ink,p.r*dx,p.r*dy,p.r*rx+rim,p.r*ry+rim,SHEEP_INK);
 }
 ink.restore();}
 (p.x>410&&p.y<139?headPoints:bodyPoints).push(p);
});
function stamp(c,sheet,p,x,y,size=64){
 c.drawImage(sheet,p.sx,p.sy,96,96,x-size/2,y-size/2,size,size);
}
const headPaint=makeCanvas(140,110);
let headWoolKey='';
function drawHeadWool(c){
 const title=document.body.dataset.screen==='title',key=title?'title':headPoints.reduce((bits,p)=>bits*2+Number(p.on),0);
 if(key!==headWoolKey){
  headWoolKey=key;
  const paint=headPaint.getContext('2d');paint.clearRect(0,0,140,110);
  for(const sheet of [inkSheet,woolSheet])for(const p of headPoints)if(title||p.on){
   const h=headTuft(p);stamp(paint,sheet,p,h.x-380,h.y-70,41.6);
  }
 }
 c.drawImage(headPaint,380,70,140,110);
}
// Cache the united skin silhouette once, without seams.
const bodySkin=makeCanvas();{
 const mask=makeCanvas(),m=mask.getContext('2d'),b=bodySkin.getContext('2d');
 m.beginPath();m.roundRect(88,131,368,202,87);m.fillStyle=WOOL;m.fill();ellipse(m,90,238,25,19,WOOL);ellipse(m,417,211,36,61,WOOL);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;b.drawImage(mask,1.5*Math.cos(a),1.5*Math.sin(a),600,450);}
 m.globalCompositeOperation='source-in';m.fillStyle=SHEEP_INK;m.fillRect(0,0,600,450);b.drawImage(mask,0,0,600,450);
}

function render(c=ctx,guide=true,happy=false,bodyOnly=false,region=null){
 if(c===ctx)c.clearRect(0,0,600,450);
 if(!bodyOnly)drawLegs(c,0);
 c.drawImage(bodySkin,0,0,600,450);
 for(const sheet of [inkSheet,woolSheet])for(const p of bodyPoints){
   if(!p.on)continue;
   if(region&&(p.x<region.left-32||p.x>region.right+32||p.y<region.top-32||p.y>region.bottom+32))continue;
   stamp(c,sheet,p,p.x,p.y);
 }
 if(guide&&!bodyOnly)silhouette(c,$('guide').value);if(!bodyOnly)drawHead(c,{happy,blink:guide&&idleBlink,guideId:guide?$('guide').value:''});
}
// Cache the leg shape once.
const legPaint=makeCanvas(64,100);{
 const c=legPaint.getContext('2d');
 ellipse(c,32,43,13.5,36.5,'#fffdf5');ellipse(c,32,72,14.5,10.5,'#fffdf5');
 ellipse(c,32,43,12,35,SHEEP_INK);ellipse(c,32,72,13,9,SHEEP_INK);
}
// Keep the ground contact fixed vertically while the body bobs.
function drawContactShadow(c){
 c.save();
 c.translate(0,-pose.y);
 ellipse(c,265,372,148,16,'rgba(151,100,15,.14)');
 for(const x of [165,337])ellipse(c,x,361,18,4,'rgba(125,80,13,.20)');
 for(const x of [194,366])ellipse(c,x,379,19,4,'rgba(125,80,13,.24)');
 c.restore();
}
function drawLegs(c,step=0){let i=0;for(const [x,y] of [[165,325],[337,325],[194,343],[366,343]]){const lift=Math.sin(step+(i++%2)*Math.PI)*5;c.save();c.translate(x,y);c.rotate(Math.sin(step+(i%2)*Math.PI)*.07*(step?1:0));c.drawImage(legPaint,-32,lift-43,64,100);c.restore();}}
function drawHead(c,{happy=false,blink=false,tilt=0,ear=0,shock=false,graze=0,guideId='',bare=points.every(p=>!p.on)}={}){
 c.save();if(graze){c.translate(-28*graze,110*graze);c.translate(420,208);c.rotate(.72*graze);c.translate(-420,-208);}c.translate(420,208);c.rotate(tilt);c.translate(-420,-208);c.translate(452,176);c.scale(1.38,1.30);c.translate(-452,-176);
 for(const [x,y,rot] of [[402,150,-1.10],[504,150,1.10]]){c.save();c.translate(x,y);c.rotate(rot+(x<450?1:-1)*(ear+(shock?.45:0)));c.beginPath();c.ellipse(0,0,11.5,25,0,0,Math.PI*2);c.strokeStyle="#fffdf5";c.lineWidth=2.25;c.stroke();c.fillStyle=SHEEP_INK;c.fill();c.restore();}
 c.beginPath();c.ellipse(454,172,45,61,0,0,Math.PI*2);
 c.strokeStyle='#fffdf5';c.lineWidth=2.25;c.stroke();
 c.fillStyle=SHEEP_INK;c.fill();
 drawHeadWool(c);if(guideId)silhouette(c,guideId,'head');
 for(const x of [435,472]){if(blink||happy){c.strokeStyle=WOOL;c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(x-6,174);c.quadraticCurveTo(x,happy?165:179,x+6,174);c.stroke();}else{ellipse(c,x,174,shock?9:7,shock?12:8,WOOL);ellipse(c,x+(shock?0:1),174,shock?3.5:3,shock?5:4,SHEEP_INK);}}
 c.save();c.translate(0,8);c.fillStyle=WOOL;c.beginPath();c.moveTo(447,195);c.quadraticCurveTo(454,192,461,195);c.quadraticCurveTo(460,201,454,202);c.quadraticCurveTo(448,200,447,195);c.fill();
 c.strokeStyle=WOOL;c.lineWidth=2.3;c.lineCap='round';c.beginPath();c.moveTo(454,201);c.lineTo(454,214);c.moveTo(444,211);c.quadraticCurveTo(454,219+(graze?Math.sin(performance.now()/140)*2:0),464,211);c.stroke();c.restore();
 c.restore();
}

let fleeceRevision=0,lastFleecePaint=-Infinity,completionSeen=false;try{completionSeen=localStorage.getItem('fukugari-complete-seen')==='1';}catch{}
let idleBlink=false,celebrationStart=null,nextGrazeAt=0,headReactStart=null,headReactReady=true,headReactCooldown=0;

let autoDone=false;
function updateSheepGuide() {
  const guide = $('guide').value;
  const message = $('sheepGuide');
  const hasOrangeWool = guide && guide !== 'fluffy' && points.some(p => p.on && !keep(guide, p));
  const done=guide && !hasOrangeWool && (guide!=='fluffy'||autoDone);
  message.hidden = !guide||!!done;
  if(done)$('status').textContent='運勢をみよう';
  else if($('status').textContent==='運勢をみよう')$('status').textContent='指でなぞって毛を刈ろう';
  const text = !guide ? '' : guide === 'fluffy' ? 'もこもこは、毛を残したままでOK。'
    : hasOrangeWool ? 'オレンジ色の毛を刈ろう' : '';
  if (message.textContent !== text) message.textContent = text;
}
function update(partial=false){if(partial!==true)patch=null;fleeceRevision++;sceneDirty=true;const bare=points.every(p=>!p.on);if(bare&&!shockSeen){soundEffect('bare');shockSeen=true;shockStart=performance.now();$('status').textContent='わっ、すっきり！';}else if(!bare){shockSeen=false;shockStart=null;}updateSheepGuide();const shaved=Math.round(100*(1-points.filter(p=>p.on).length/points.length));const label='刈った毛 '+shaved+'%';if($('percent').textContent!==label)$('percent').textContent=label;if(partial===true){$('undo').disabled=false;return;}$('undo').disabled=history.length===0;$('count').textContent=found.filter(id=>styles.some(s=>s[0]===id)).length+'/'+styles.length;}
function snapshot(){history.push(points.map(p=>p.on));if(history.length>30)history.shift();}
function hideResult(){autoDone=false;$('result').hidden=true;document.querySelector('.game').hidden=false;document.querySelector('.intro').hidden=true;document.body.dataset.screen='play';result=null;$('status').textContent='指でなぞって毛を刈ろう';}
let dragRect;
function pos(e){const r=dragRect||canvas.getBoundingClientRect();return rotated()?{x:(e.clientY-r.top)*600/r.height,y:(r.right-e.clientX)*450/r.width}:{x:(e.clientX-r.left)*600/r.width,y:(e.clientY-r.top)*450/r.height};}
const portraitMode=matchMedia('(orientation: portrait)');function rotated(){return portraitMode.matches;}
let target=null,blade=null,particles=[],sceneDirty=true,startedAt=0,shockStart=null,shockSeen=false,finishPending=false;
let pose={x:0,y:0,tilt:0,ear:0,step:0,facing:1,graze:0},idle={kind:'rest',start:0,duration:2600,dir:1},idleNext='walk';
function resetPose(){idleNext='walk';nextGrazeAt=performance.now()+22000+Math.random()*14000;headReactStart=null;headReactReady=true;headReactCooldown=0;pose={x:0,y:0,tilt:0,ear:0,step:0,facing:1,graze:0};idle={kind:'rest',start:performance.now(),duration:2200+Math.random()*1800,dir:1};}
function animateIdle(now,dt){if(reduced){pose={x:0,y:0,tilt:0,ear:0,step:0,facing:1,graze:0};return;}if(now-idle.start>idle.duration){const kind=idle.kind==='rest'?(document.body.dataset.screen==='play'&&now>=nextGrazeAt&&!drawing?'graze':idleNext):'rest';if(kind==='graze')nextGrazeAt=now+30000+Math.random()*18000;if(kind!=='rest'){const choices=document.body.dataset.screen==='title'?['tilt','ears']:['walk','walk','tilt','ears'];idleNext=choices[Math.floor(Math.random()*choices.length)];}idle={kind,start:now,duration:kind==='rest'?4200+Math.random()*2600:kind==='walk'?3300:kind==='graze'?3800:1800,dir:Math.random()<.5?-1:1};}const p=Math.min(1,(now-idle.start)/idle.duration),wave=Math.sin(Math.PI*p),walking=document.body.dataset.screen==='play'&&idle.kind==='walk'&&!drawing&&!(shockStart!==null&&now-shockStart<1900),move=walking?wave*42*idle.dir:0;if(walking)pose.facing=(Math.cos(Math.PI*p)*idle.dir<0?-1:1);else if(Math.abs(move-pose.x)>.5&&!drawing)pose.facing=move<pose.x?-1:1;pose.x+=(move-pose.x)*(1-Math.exp(-dt*4));pose.y=walking?-Math.abs(Math.sin(p*Math.PI*6))*2:0;pose.step=walking?p*Math.PI*6:0;pose.tilt=idle.kind==='tilt'&&!drawing?wave*.15*idle.dir:0;pose.graze=document.body.dataset.screen==='play'&&idle.kind==='graze'&&!drawing&&!(shockStart!==null&&now-shockStart<1900)?Math.min(1,wave*2.5):0;pose.ear=idle.kind==='ears'?Math.sin(p*Math.PI*4)*wave*.22:0;}
const titleFleece=makeCanvas();const titleFC=titleFleece.getContext('2d');

function aim(e){const p=pos(e),r=dragRect||canvas.getBoundingClientRect(),scale=(rotated()?r.height:r.width)/600;p.y-=e.pointerType==='touch'?55/scale:0;target=p;}
function headTuft(p){return {x:452+(p.x-452)*.66,y:127+(p.y-110)*.65};}
function screenPoint(p){const head=p.x>410&&p.y<139,h=head?headTuft(p):p,x=head?452+(h.x-452)*1.38:p.x,y=head?176+(h.y-176)*1.30:p.y;return {x:300+(x-300)*pose.facing+pose.x,y:y+pose.y};}
// Reserve only the far-right endpoint for shaving the whole sheep.
function brushRadius(){const value=Math.max(0,Math.min(100,Number($('brush').value)));return value===100?800:10+75*Math.pow(value/99,1.65);}
function updateBrushLabel(){const value=Number($('brush').value),label=value===100?'全体':value<25?'細め':value<65?'標準':'太め';$('brushLabel').textContent=label;$('brush').setAttribute('aria-valuetext',value===100?'全体・丸刈り':label);}
$('brush').addEventListener('input',updateBrushLabel);updateBrushLabel();
// Only repaint the blade trail. Other edits invalidate the entire fleece.
let patch=null;
function markCut(p){
 if(sceneDirty&&!patch)return;
 if(!patch)patch={left:600,top:450,right:0,bottom:0};
 patch.left=Math.min(patch.left,Math.floor((p.x-34)/2)*2);
 patch.top=Math.min(patch.top,Math.floor((p.y-34)/2)*2);
 patch.right=Math.max(patch.right,Math.ceil((p.x+34)/2)*2);
 patch.bottom=Math.max(patch.bottom,Math.ceil((p.y+34)/2)*2);
}
// Transform the blade once per frame, using the same fixed coordinates as the wool.
for(const p of points){
 const h=p.x>410&&p.y<139?headTuft(p):null;
 p.hitX=h?452+(h.x-452)*1.38:p.x;
 p.hitY=h?176+(h.y-176)*1.30:p.y;
}
function shaveAt(dt){
 const radius=brushRadius(),x=300+(blade.x-pose.x-300)*pose.facing,y=blade.y-pose.y;
 let changed=false;
 for(const p of points){
  if(!p.on)continue;
  const dx=p.hitX-x,dy=p.hitY-y;
  if(dx*dx+dy*dy>=radius*radius){if(p.cut>0)p.cut=Math.max(0,p.cut-dt*.35);continue;}
  p.cut+=dt;
  if(p.cut<.06)continue;
  markCut(p);p.on=false;changed=true;
  if(particles.length<18){
   const q=screenPoint(p);
   particles.push({x:q.x,y:q.y,vx:(Math.random()-.5)*85,vy:-28-Math.random()*45,r:p.r*(.3+Math.random()*.3),life:0,duration:1.3+Math.random(),spin:Math.random()*6});
  }
 }
 if(changed){soundEffect('cut');edited=true;update(true);}
}
const firstCut = {x: 267, y: 225};
const shaveTutorial = $('shaveTutorial');
function showShaveTutorial() {
  shaveTutorial.hidden = false;
  const clipper = $('clipper');
  clipper.style.translate='none';
  clipper.style.left = (firstCut.x / 6) + '%';
  clipper.style.top = (firstCut.y / 4.5) + '%';
  clipper.hidden = false;
  $('status').textContent = '羊を触ってみよう';
}
function hideShaveTutorial() {
  shaveTutorial.hidden = true;
  $('clipper').hidden = true;
}
canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary||(e.button!==0&&e.pointerType==='mouse'))return;if(celebrationStart!==null||finishPending)return;hideShaveTutorial();hideResult();snapshot();drawing=true;pose.graze=0;dragRect=canvas.getBoundingClientRect();aim(e);blade={...target};startedAt=performance.now();$('clipper').style.left='0';$('clipper').style.top='0';canvas.setPointerCapture(e.pointerId);$('clipper').hidden=false;});
canvas.addEventListener('pointermove',e=>{if(drawing)aim(e);});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drawing=false;dragRect=null;target=null;$('clipper').hidden=true;});
function reset(){hideShaveTutorial();resetFinishHint();$('guideHint').hidden=true;$('complete').hidden=true;cancelWoolTransition();resetPose();shockStart=null;shockSeen=false;finishPending=false;document.querySelector('.game').classList.remove('is-finishing');celebrationStart=null;document.querySelector('.game').inert=false;$('finish').disabled=false;hideResult();history=[];drawing=false;dragRect=null;target=null;particles=[];$('clipper').hidden=true;points.forEach(p=>{p.on=true;p.cut=0;});edited=false;update();$('hint').textContent='好きなかたちに残してね';setupBirds(performance.now());showShaveTutorial();}
$('reset').onclick=reset;$('undo').onclick=()=>{if(!history.length)return;hideResult();const old=history.pop();points.forEach((p,i)=>{p.on=old[i];p.cut=0;});particles=[];update();};$('guide').onchange=()=>{autoDone=false;soundEffect('click');$('guideHint').hidden=true;updateSheepGuide();sceneDirty=true;syncGuidePicker();};$('assist').onclick=()=>{const id=$('guide').value;if(!id){$('guideHint').hidden=false;return;}hideShaveTutorial();hideResult();snapshot();points.forEach(p=>{p.on=keep(id,p);p.cut=0;});particles=[];edited=true;autoDone=true;update();};
function revealResult(){drawing=false;$('clipper').hidden=true;document.body.dataset.screen='result';result=classify(points);$('resultName').textContent=result[1];const fortune=$('fortune');fortune.textContent=result[2];
 if(result[0]==='stripe'){
   const ending='一年になりそう。';
   if(result[2].endsWith(ending)){
     const tail=document.createElement('span');tail.style.whiteSpace='nowrap';tail.textContent=ending;
     fortune.replaceChildren(result[2].slice(0,-ending.length),tail);
   }
 }$('action').textContent=result[3];$('status').textContent='あなたのひつじ、できあがり！';$('hint').textContent=result[1];$('saveNote').textContent='';if(!found.includes(result[0])){found.push(result[0]);try{localStorage.setItem('fukugari-collection',JSON.stringify(found));}catch{}}$('result').hidden=false;document.querySelector('.game').hidden=true;document.querySelector('.intro').hidden=true;render(ctx,false);const rc=$('resultSheep').getContext('2d');rc.clearRect(0,0,600,450);render(rc,false);const idleC=resultIdleFleece.getContext('2d');idleC.clearRect(0,0,600,450);render(idleC,false,false,true);resultIdleStart=performance.now();$('count').textContent=found.length+'/'+styles.length;if(found.length===styles.length&&!completionSeen){showCompletion();}else{$('result').scrollIntoView({behavior:'instant',block:'start'});$('resultName').focus({preventScroll:true});}}
$('finish').onclick=()=>{if(celebrationStart!==null||document.body.dataset.screen!=='play')return;hideShaveTutorial();if(shockStart!==null&&performance.now()-shockStart<1700){finishPending=true;drawing=false;dragRect=null;target=null;$('clipper').hidden=true;document.querySelector('.game').inert=true;return;}finishPending=false;drawing=false;dragRect=null;target=null;$('clipper').hidden=true;particles=[];celebrationStart=performance.now();beginWoolTransition(celebrationStart);document.querySelector('.game').inert=true;$('finish').disabled=true;$('status').textContent='すっきり！ありがとう！';$('hint').textContent='あなたのひつじ、できあがり！';fc.clearRect(0,0,600,450);render(fc,false,true);sceneDirty=false;};$('again').onclick=()=>{$('guide').value='';syncGuidePicker();reset();render();};
$('book').onclick=()=>{const grid=$('grid');grid.replaceChildren();for(const s of styles){const el=document.createElement('div');const yes=found.includes(s[0]);el.className='entry'+(yes?'':' locked');const icon=document.createElement('span');icon.className='icon';icon.textContent=yes?s[4]:'?';const name=document.createElement('span');name.textContent=yes?s[1]:'まだ見ぬひつじ';el.append(icon,name);grid.append(el);}$('collection').showModal();};$('close').onclick=()=>$('collection').close();
function showCompletion(){completionSeen=true;try{localStorage.setItem('fukugari-complete-seen','1');}catch{}document.body.dataset.screen='complete';$('result').hidden=true;$('complete').hidden=false;$('completeTitle').focus({preventScroll:true});playChime();}
$('completeResult').onclick=()=>{$('complete').hidden=true;$('result').hidden=false;document.body.dataset.screen='result';$('resultName').focus({preventScroll:true});};
$('completeAgain').onclick=()=>{$('again').onclick();};
function wrap(c,text,x,y,max,line){let row='';for(const ch of text){if(c.measureText(row+ch).width>max){c.fillText(row,x,y);row=ch;y+=line;}else row+=ch;}c.fillText(row,x,y);return y;}
async function resultBlob(){if(!result)return null;await document.fonts.ready;const out=document.createElement('canvas');out.width=900;out.height=1100;const c=out.getContext('2d');c.fillStyle='#fff8eb';c.fillRect(0,0,900,1100);c.textAlign='center';c.fillStyle='#805c35';c.font='18px sans-serif';c.fillText('HAPPY NEW YEAR  ·  2027',450,73);c.fillStyle='#7c2b25';c.font='bold 42px sans-serif';c.fillText('ひつじの毛刈り占い',450,142);c.save();c.translate(30,130);c.scale(1.4,1.4);render(c,false);c.restore();c.font='20px sans-serif';c.fillStyle='#805c35';c.fillText('今年のあなたは',450,705);c.fillStyle='#7c2b25';c.font='bold 44px serif';c.fillText(result[1],450,773);c.font='25px sans-serif';let y=wrap(c,result[2],450,835,710,42);c.font='18px sans-serif';c.fillStyle='#a63329';c.fillText('ラッキー現場道具：'+result[3],450,Math.max(1000,y+65));return new Promise(resolve=>out.toBlob(resolve,'image/png'));}
function download(blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='2027-'+result[1]+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);}
$('save').onclick=async()=>{try{const b=await resultBlob();if(!b)throw Error();download(b);$('saveNote').textContent='画像を保存しました。iPhoneではダウンロード先から写真に保存できます。';}catch{$('saveNote').textContent='画像を保存できませんでした。画面のスクリーンショットでも残せます。';}};
$('share').onclick=async()=>{try{const b=await resultBlob();if(!b)throw Error();const file=new File([b],'2027-hitsuji.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'今年は'+result[1],text:'ラッキー現場道具：'+result[3]+'。'+result[2]});}else{download(b);$('saveNote').textContent='結果画像を保存して、LINEなどで送ってね。';}}catch(e){if(e.name!=='AbortError')$('saveNote').textContent='共有できませんでした。「結果画像を保存」から試してね。';}};
let woolWipeStart=null,woolWipeSwapped=false,woolPuffs=[],wipeWidth=600,wipeHeight=450;
let introBegan = 0;
let handoffBegan = 0;
const welcome = $('welcome');
const welcomeNext = $('welcomeNext');

function showTitleIntro() {
  document.body.dataset.intro = 'opening';
  welcome.hidden = false;
  welcomeNext.hidden = true;
  $('start').disabled = true;
  introBegan = performance.now();
}

function updateTitleIntro(now) {
  const stage = document.body.dataset.intro;
  if (stage === 'opening' && now - introBegan >= 5000) {
    welcomeNext.hidden = false;
  }
  if (stage === 'handoff' && now - handoffBegan >= 1400) {
    document.body.dataset.intro = 'ready';
    welcome.hidden = true;
    $('start').disabled = false;
  }
}

welcome.addEventListener('click', () => {
  if (document.body.dataset.intro !== 'opening') return;
  unlockSound();soundEffect('page');
  handoffBegan = performance.now();
  document.body.dataset.intro = 'handoff';
});

update();
$('start').onclick=()=>{if(soundEnabled)unlockSound();reset();$('start').blur();};
$('home').onclick=()=>{$('complete').hidden=true;cancelWoolTransition();resetPose();finishPending=false;shockStart=null;shockSeen=false;document.querySelector('.game').classList.remove('is-finishing');celebrationStart=null;document.querySelector('.game').inert=false;$('finish').disabled=false;drawing=false;$('clipper').hidden=true;$('result').hidden=true;document.querySelector('.game').hidden=true;document.querySelector('.intro').hidden=false;document.body.dataset.screen='title';showTitleIntro();const old=points.map(p=>p.on);points.forEach(p=>p.on=true);const c=$('titleSheep').getContext('2d');titleFC.clearRect(0,0,600,450);render(titleFC,false,false,true);c.clearRect(0,0,600,450);drawLegs(c);c.drawImage(titleFleece,0,0,600,450);drawHead(c,{bare:false});points.forEach((p,i)=>p.on=old[i]);};
$('home').onclick();

const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let previous=0;
const finishHint = $('finishHint');
const guideDialog = $('guideDialog');
const collectionDialog = $('collection');
let lastPlayActivity = 0;
function resetFinishHint() {
  lastPlayActivity = performance.now();
  finishHint.hidden = true;
}
for (const event of ['pointerdown', 'pointerup', 'pointercancel', 'keydown', 'input', 'click']) {
  document.addEventListener(event, () => {
    if (document.body.dataset.screen === 'play') resetFinishHint();
  }, true);
}
function updateFinishHint(now) {
  const show = document.body.dataset.screen === 'play' && !drawing && !$('finish').disabled
    && !finishPending && !guideDialog.open && !collectionDialog.open && now - lastPlayActivity >= 3000;
  if (finishHint.hidden === show) finishHint.hidden = !show;
}
function tick(now){updateFinishHint(now);updateTitleIntro(now);updateWoolTransition(now);updateSound();const dt=Math.min((now-(previous||now))/1000,.04);previous=now;
 if(document.body.dataset.screen==='title'&&!document.hidden){animateIdle(now,dt);const c=$('titleSheep').getContext('2d');c.clearRect(0,0,600,450);c.save();c.translate(pose.x,pose.y);c.translate(300,0);c.scale(pose.facing,1);c.translate(-300,0);drawLegs(c,pose.step);c.drawImage(titleFleece,0,0,600,450);drawHead(c,{tilt:pose.tilt,ear:pose.ear,blink:!reduced&&now%5100>4930,graze:0,bare:false});c.restore();}
 if(document.body.dataset.screen==='play'&&!document.hidden){
  if(finishPending&&shockStart!==null&&now-shockStart>=1700)$('finish').onclick();

  if(celebrationStart!==null){const t=(now-celebrationStart)/1000,jump=reduced?0:Math.max(0,Math.sin(Math.min(t/.6,1)*Math.PI))*18;ctx.clearRect(0,0,600,450);ctx.save();ctx.translate(0,-jump);ctx.drawImage(fleece,0,0,600,450);ctx.restore();requestAnimationFrame(tick);return;}


  if(drawing&&target){const dx=target.x-blade.x,dy=target.y-blade.y,d=Math.hypot(dx,dy),step=Math.min(d*(1-Math.exp(-dt/.050)),Math.min(570,brushRadius()*21)*dt);if(d){blade.x+=dx/d*step;blade.y+=dy/d*step;}shaveAt(Math.max(0,Math.min(dt,(now-startedAt)/1000)));const el=$('clipper'),scale=(rotated()?dragRect.height:dragRect.width)/600;
  el.style.translate=(blade.x*scale)+'px '+(blade.y*scale)+'px';}
  if(shaveTutorial.hidden)animateIdle(now,dt);updateHeadReaction(now);const tickled=headReactStart!==null&&now-headReactStart<1250;const shocked=shockStart!==null&&now-shockStart<1900;idleBlink=!reduced&&!shocked&&now%4700>4520;
  if(sceneDirty){lastFleecePaint=now;
   const area=drawing?patch:null;
   fc.save();
   if(area){fc.beginPath();fc.rect(area.left,area.top,area.right-area.left,area.bottom-area.top);fc.clip();}
   fc.clearRect(0,0,600,450);render(fc,false,false,true,area);fc.restore();
   patch=null;sceneDirty=false;}
  ctx.clearRect(0,0,600,450);ctx.save();ctx.translate(pose.x,pose.y);ctx.translate(300,0);ctx.scale(pose.facing,1);ctx.translate(-300,0);drawContactShadow(ctx);if(shocked&&!reduced)ctx.translate(0,-Math.sin(Math.min(1,(now-shockStart)/500)*Math.PI)*9);if(!reduced&&!drawing){ctx.translate(300,375);ctx.scale(1+Math.sin(now/900)*.003,1+Math.sin(now/900)*.009);ctx.translate(-300,-375);}drawLegs(ctx,pose.step);ctx.drawImage(fleece,0,0,600,450);if($('guide').value)silhouette(ctx,$('guide').value);drawHead(ctx,{guideId:$('guide').value,tilt:shocked?-.06:pose.tilt,ear:pose.ear+(tickled&&!reduced?Math.sin((now-headReactStart)/80)*.3:0),happy:tickled&&!shocked,blink:idleBlink,shock:shocked,graze:pose.graze});if(shocked){ctx.fillStyle='#b8553e';ctx.font='bold 25px sans-serif';ctx.fillText('！',516,83);}ctx.restore();
  updateBirds(now,dt);drawBirds(now);drawNibble(ctx,now);animalSounds(now);
  for(const p of particles){p.life+=dt;p.x+=p.vx*dt+Math.sin(now/450+p.spin)*dt*9;p.y+=p.vy*dt;p.vy+=16*dt;cParticle(p,now);}particles=particles.filter(p=>p.life<p.duration);
 }if(document.body.dataset.screen==='result'&&!document.hidden)drawResultIdle(now);requestAnimationFrame(tick);
}

function beginWoolTransition(now){woolWipeStart=now;woolWipeSwapped=false;const main=document.querySelector('main');wipeWidth=main.clientWidth||600;wipeHeight=main.clientHeight||450;const c=$('woolTransition');c.width=Math.ceil(wipeWidth*2);c.height=Math.ceil(wipeHeight*2);c.getContext('2d').setTransform(2,0,0,2,0,0);c.hidden=false;document.querySelector('header').inert=true;woolPuffs=[];const step=Math.max(60,Math.min(105,wipeWidth/12));for(let y=-step;y<=wipeHeight+step;y+=step*.8)for(let x=-step;x<=wipeWidth+step;x+=step){const index=woolPuffs.length;woolPuffs.push({x:x+Math.sin(index*7.3)*step*.16,y:y+Math.sin(index*3.27)*step*.3,r:step*(.8+(Math.sin(index*4.7)+1)*.15),delay:(1-y/(wipeHeight+step))*.4+(Math.sin(index*2.1)+1)*.1});}}
function cancelWoolTransition(){woolWipeStart=null;$('woolTransition').hidden=true;$('result').inert=false;$('complete').inert=false;document.querySelector('header').inert=false;}
function updateWoolTransition(now){if(woolWipeStart===null)return;const elapsed=(now-woolWipeStart)/1000,coverAt=reduced?.2:1.45,openAt=reduced?.32:1.7,endAt=reduced?.65:2.8,c=$('woolTransition').getContext('2d');c.clearRect(0,0,wipeWidth,wipeHeight);const covered=elapsed>=coverAt,uncover=Math.max(0,Math.min(1,(elapsed-openAt)/(endAt-openAt)));if(covered){c.fillStyle=WOOL;c.globalAlpha=1-uncover;c.fillRect(0,0,wipeWidth,wipeHeight);c.globalAlpha=1;}for(const p of woolPuffs){const progress=covered?1:Math.max(0,Math.min(1,(elapsed/coverAt-p.delay)/.4)),scale=1-Math.pow(1-progress,3);if(!scale)continue;const radius=p.r*scale;c.save();c.globalAlpha=1-uncover;const y=p.y-uncover*uncover*wipeHeight*.24;ellipse(c,p.x,y,radius+2,radius*.85+2,'#e9e0cd');puff(c,p.x,y,radius,.85,Math.sin(p.x)*.22);c.restore();}if(covered&&!woolWipeSwapped){woolWipeSwapped=true;celebrationStart=null;revealResult();$('result').inert=true;$('complete').inert=true;}if(elapsed>=endAt){cancelWoolTransition();document.querySelector('.game').inert=false;$('finish').disabled=false;}}
function drawResultIdle(now){const c=$('resultSheep').getContext('2d'),t=(now-resultIdleStart)/1000;c.clearRect(0,0,600,450);c.save();if(!reduced){c.translate(300,375);c.scale(1+Math.sin(t*1.8)*.003,1+Math.sin(t*1.8)*.007);c.translate(-300,-375);}drawLegs(c);c.drawImage(resultIdleFleece,0,0,600,450);drawHead(c,{blink:!reduced&&t%4.7>4.52,tilt:!reduced&&t%12>7?Math.sin((t%12-7)/5*Math.PI)*.07:0,ear:!reduced&&t%9>7?Math.sin((t%9-7)*Math.PI*2)*.12:0});c.restore();}
const flyingWool=makeCanvas(56,56);puff(flyingWool.getContext('2d'),28,28,20,.8);
function cParticle(p,now){const remaining=Math.max(0,Math.min(1,(p.duration-p.life)/.85));if(remaining===0)return;const opacity=remaining*remaining*(3-2*remaining);ctx.save();ctx.globalAlpha=opacity;ctx.translate(p.x,p.y);ctx.rotate(p.spin+now/1600);ctx.drawImage(flyingWool,-p.r*1.4,-p.r*1.4,p.r*2.8,p.r*2.8);ctx.restore();}

function updateHeadReaction(now){const x=300+154*pose.facing+pose.x,y=148+pose.y,near=drawing&&blade&&Math.hypot(blade.x-x,blade.y-y)<85;if(!near)headReactReady=true;else if(headReactReady&&now>=headReactCooldown){headReactStart=now;headReactCooldown=now+4000;headReactReady=false;soundEffect('tickle');}}
// Small meadow visitors, independent of the fleece and its hit tests.
const birds=[{homeX:43,homeY:365,color:'#bc5844',delay:7000},{homeX:555,homeY:352,color:'#a47836',delay:12500}].map((b,i)=>({...b,x:b.homeX,y:b.homeY,state:'ground',since:0,wait:b.delay,slot:205+i*100}));
// Small, independent sprites can fly beyond the sheep canvas to the meadow edges.
const birdStage=document.querySelector('.stage'),birdWrap=document.querySelector('.canvas-wrap');
for(const b of birds){
 const sprite=makeCanvas(64,64,2);
 sprite.setAttribute('aria-hidden','true');
 sprite.style.cssText='position:absolute;left:0;top:0;width:10.666667%;height:auto;pointer-events:none;will-change:transform';
 birdWrap.appendChild(sprite);
 b.sprite=sprite;
}
function edgeOfMeadow(side){
 const half=300*birdStage.clientWidth/Math.max(1,birdWrap.clientWidth);
 return 300+side*(half+40);
}
let firstPlay=true;
function setupBirds(now){
 lastStep=-1;nextBite=0;
 for(const [i,b] of birds.entries()){
  b.state='away';b.since=now;b.wait=250+i*750;
  b.arrival=firstPlay||Math.random()<.45?'landing':'return';
  b.side=i?1:-1;
  b.sprite.hidden=true;
 }
 firstPlay=false;
}
function arrivalPoint(b){
 return {x:edgeOfMeadow(b.side),y:b.side<0?117:145};
}
const backContacts=new Map();
function tuftTopAt(p,x){const cos=Math.cos(p.tilt),sin=Math.sin(p.tilt);let top=Infinity;for(const [ox,oy,rx,ry] of [[0,0,p.r,p.r*p.stretch],[-p.r*.48,-p.r*.23,p.r*.6,p.r*.51],[p.r*.4,p.r*.16,p.r*.59,p.r*.48]]){const cx=p.x+ox*cos-oy*sin,cy=p.y+ox*sin+oy*cos,dx=x-cx,A=cos*cos/(rx*rx)+sin*sin/(ry*ry),B=cos*sin*(1/(rx*rx)-1/(ry*ry)),C=sin*sin/(rx*rx)+cos*cos/(ry*ry),disc=C-(A*C-B*B)*dx*dx;if(disc>=0)top=Math.min(top,cy+(-B*dx-Math.sqrt(disc))/C-2.5);}return top;}
function backSurface(x){const cached=backContacts.get(x);if(cached&&cached.revision===fleeceRevision)return cached.y;let contact=0;for(const dx of [-4,0,4]){let top=131;for(const p of points)if(p.on&&!(p.x>410&&p.y<139)&&Math.abs(p.x-x-dx)<p.r*1.5)top=Math.min(top,tuftTopAt(p,x+dx));contact=Math.max(contact,top);}backContacts.set(x,{revision:fleeceRevision,y:contact});return contact;}

function perchSpot(b,now=performance.now()){let x=b.slot,y=backSurface(x),jump=0;if(!reduced&&!drawing){x=300+(x-300)*(1+Math.sin(now/900)*.003);y=375+(y-375)*(1+Math.sin(now/900)*.009);}if(shockStart!==null&&now-shockStart<1900&&!reduced)jump=Math.sin(Math.min(1,(now-shockStart)/500)*Math.PI)*9;return {x:300+(x-300)*pose.facing+pose.x,y:y+pose.y-jump-3};}

function flyBird(b,state,to,now){soundEffect('flutter');b.flapAt=now+580;if(state!=='flee')soundEffect('chirp');b.from={x:b.x,y:b.y};b.to=to;b.state=state;b.since=now;b.duration=state==='flee'?1450:2600;if(state==='flee')b.wait=20000+Math.random()*15000;}
function updateBirds(now,dt){for(const b of birds){
 if(drawing&&blade&&b.state!=='flee'&&b.state!=='away'&&Math.hypot(blade.x-b.x,blade.y-b.y)<72){b.side=b.x<300?-1:1;b.arrival='return';flyBird(b,'flee',arrivalPoint(b),now);continue;}
 if(b.state==='ground'){if(!b.since)b.since=now;if(!reduced&&now-b.since>b.wait)flyBird(b,'landing',perchSpot(b,now),now);}
 else if(b.state==='perched'){const q=perchSpot(b,now);
 if(Math.abs(b.x-q.x)>45){flyBird(b,'landing',q,now);b.duration=600;continue;}
 b.x=q.x;b.y=q.y;if(!reduced&&now-b.since>b.wait)flyBird(b,'return',{x:b.homeX,y:b.homeY},now);}
 else if(b.state==='away'){
   if(now-b.since>b.wait){
    const start=arrivalPoint(b);b.x=start.x;b.y=start.y;
    flyBird(b,b.arrival,b.arrival==='landing'?perchSpot(b,now):{x:b.homeX,y:b.homeY},now);
   }
  }
 else{if(now>=b.flapAt&&now-b.since<b.duration-200){soundEffect('flutter');b.flapAt=now+610;}if(b.state==='landing'){
 const dest=perchSpot(b,now);
 if(Math.abs(dest.x-b.to.x)>45){b.from={x:b.x,y:b.y};b.since=now;b.duration=850;}
 b.to=dest;
 }const t=Math.min(1,(now-b.since)/b.duration),u=b.state==='flee'?t*(2-t):t*t*(3-2*t);b.x=b.from.x+(b.to.x-b.from.x)*u;b.y=b.from.y+(b.to.y-b.from.y)*u-Math.sin(t*Math.PI)*(b.state==='flee'?24:45);
 if(t===1){b.state=b.state==='flee'?'away':b.state==='landing'?'perched':'ground';b.since=now;b.wait=b.state==='away'?20000+Math.random()*15000:b.state==='perched'?22000+Math.random()*16000:25000+Math.random()*20000;}}
 }}
function drawBirds(now){for(const b of birds){
 const sprite=b.sprite;
 if(b.state==='away'){sprite.hidden=true;continue;}
 sprite.hidden=false;
 sprite.style.transform='translate('+((b.x-32)*100/64)+'%,'+((b.y-42)*100/64)+'%)';
 const c=sprite.getContext('2d');c.clearRect(0,0,64,64);
 const flying=['landing','return','flee'].includes(b.state),phase=now+b.homeX*19,breath=reduced||flying?0:Math.sin(phase/650),look=!reduced&&!flying&&phase%7400>5400?Math.sin((phase%7400-5400)/2000*Math.PI)*.17:0,blink=!reduced&&!flying&&phase%4600>4430;c.save();c.translate(32,42);c.scale((flying?b.to.x>b.x:b.homeX<300)?1:-1,1);
 // Feet stay planted while the body breathes and the head looks around.
 c.strokeStyle='#745d40';c.lineWidth=1.6;c.beginPath();c.moveTo(-3,-2);c.lineTo(-3,3);c.moveTo(3,-2);c.lineTo(3,3);c.stroke();c.save();c.translate(0,-2);c.scale(1+breath*.035,1-breath*.035);c.translate(0,2);ellipse(c,0,-10,12,9,b.color);c.save();c.translate(8,-17);c.rotate(look);ellipse(c,0,0,8,8,b.color);if(blink){c.strokeStyle='#293b32';c.lineWidth=1.5;c.beginPath();c.moveTo(0,-1);c.lineTo(4,-1);c.stroke();}else ellipse(c,2,-1,1.5,1.5,'#293b32');c.fillStyle='#e1af51';c.beginPath();c.moveTo(6,-1);c.lineTo(14,2);c.lineTo(6,4);c.fill();c.restore();c.save();c.translate(-8,-10);c.rotate(!reduced&&!flying?Math.sin(phase/450)*.10:0);c.fillStyle=b.color;c.beginPath();c.moveTo(0,0);c.lineTo(-11,-8);c.lineTo(-7,4);c.fill();c.restore();c.save();c.translate(-1,-11);const stretch=!reduced&&!flying&&phase%11000>9500?Math.sin((phase%11000-9500)/1500*Math.PI)*.35:0;c.rotate(flying?-.38+Math.sin(now/105)*.75:.48+stretch);ellipse(c,-3,flying?-7:0,5,flying?13:6+stretch*8,'#f3e6bd');c.restore();c.restore();c.restore();}}
// Transform the mouth through exactly the same head/body pose as the drawing.
function mouthPosition(now){const turn=(p,cx,cy,a)=>({x:cx+(p.x-cx)*Math.cos(a)-(p.y-cy)*Math.sin(a),y:cy+(p.x-cx)*Math.sin(a)+(p.y-cy)*Math.cos(a)});let q={x:452+(454-452)*1.38,y:176+(223-176)*1.30};q=turn(q,420,208,pose.tilt);q=turn(q,420,208,.72*pose.graze);q.x-=28*pose.graze;q.y+=110*pose.graze;if(!reduced&&!drawing){q.x=300+(q.x-300)*(1+Math.sin(now/900)*.003);q.y=375+(q.y-375)*(1+Math.sin(now/900)*.009);}return {x:300+(q.x-300)*pose.facing+pose.x,y:q.y+pose.y};}
let lastStep=-1,nextBite=0;
function animalSounds(now){
 // Alternate hoof contacts halfway through each stride.
 const step=pose.step>0?Math.floor(pose.step/Math.PI+.5):0;
 if(step>0&&step!==lastStep)soundEffect(step%2?'hoof':'hoofSoft');
 lastStep=step;
 if(pose.graze<.85){nextBite=0;return;}
 if(now>=nextBite){
  soundEffect('munch');
  nextBite=now+Math.PI*140;
 }
}
function drawNibble(c,now){if(pose.graze<.85)return;const mouth=mouthPosition(now);c.save();c.translate(mouth.x,mouth.y+5);c.strokeStyle='#d49b23';c.lineWidth=2;c.beginPath();for(let i=-2;i<=2;i++){c.moveTo(i*3,8);c.lineTo(i*3.3+Math.sin(now/160+i)*1.5,-5);}c.stroke();c.restore();}

// Original music rendered offline, plus short synthesised effects.
let soundEnabled=true,audioCtx=null,buzzGain=null,noiseBuffer=null;
const soundLast={},music=new Audio('hatsuharu.mp3');
music.loop=true;
music.preload='auto';
function unlockSound(){
 if(!soundEnabled||document.hidden)return;
 if(music.paused)music.play().catch(()=>{});
 try{
  if(!audioCtx){
   const Engine=globalThis.AudioContext||globalThis.webkitAudioContext;
   if(!Engine)return;
   audioCtx=new Engine();
   noiseBuffer=audioCtx.createBuffer(1,Math.ceil(audioCtx.sampleRate*.25),audioCtx.sampleRate);
   const data=noiseBuffer.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  if(audioCtx.state!=='running')audioCtx.resume().catch(()=>{});
 }catch{audioCtx=null;}
}
function rustle(t,length,freq,level){
 const src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),vol=audioCtx.createGain();
 src.buffer=noiseBuffer;filter.type='bandpass';filter.Q.value=.85;
 filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(freq*.4,t+length);
 vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(level,t+length*.24);
 vol.gain.exponentialRampToValueAtTime(.0001,t+length);
 src.connect(filter);filter.connect(vol);vol.connect(audioCtx.destination);
 src.start(t);src.stop(t+length);
}
function tone(freq,t,duration,level,type='sine'){
 const o=audioCtx.createOscillator(),g=audioCtx.createGain();
 o.type=type;o.frequency.value=freq;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.006);
 g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+duration+.01);
}
function playChime(){soundEffect('page');}
function updateSound(){
 if(!audioCtx)return;
 const active=soundEnabled&&!document.hidden&&drawing&&document.body.dataset.screen==='play';
 if(active&&!buzzGain){
  buzzGain=audioCtx.createGain();buzzGain.gain.value=0;buzzGain.connect(audioCtx.destination);
  for(const hz of [142,286]){
   const motor=audioCtx.createOscillator();motor.type='triangle';motor.frequency.value=hz;
   motor.connect(buzzGain);motor.start();
  }
 }
 if(buzzGain&&buzzGain.audible!==active){
  buzzGain.audible=active;
  buzzGain.gain.setTargetAtTime(active ? .034 : 0,audioCtx.currentTime,.022);
 }
}
function soundEffect(kind){
 if(!soundEnabled||!audioCtx||document.hidden)return;
 const now=performance.now(),cooldown={cut:110,chirp:1600,flutter:380,click:65,tickle:2500,bare:1500}[kind]||100;
 if(now-(soundLast[kind]??-Infinity)<cooldown)return;
 soundLast[kind]=now;
 const t=audioCtx.currentTime;
 switch(kind){
  case 'finish':{
   // One quick rising run with a longer ringing final note.
   [587.33,739.99,880,1174.66,1479.98,1760].forEach((f,i)=>{
    const at=t+[0,.075,.15,.225,.30,.405][i];
    tone(f,at,i===5 ? .86:.24,i===5 ? .145:.115);
    tone(f*2.005,at,i===5 ? .52:.14,.032);
   });
   break;
  }
  case 'page':tone(880,t,.26,.096);tone(1320,t,.16,.035);break;
  case 'hoof':case 'hoofSoft':{
   const low=kind==='hoofSoft';
   tone(low?186:224,t,.095,.11,'triangle');
   tone(low?364:435,t+.014,.063,.046);
   rustle(t,.076,1050,.11);break;
  }
  case 'munch':
   rustle(t,.125,3600,.24);rustle(t+.085,.15,1870,.20);
   tone(285,t+.078,.074,.052,'triangle');break;
  case 'cut':rustle(t,.095,3400,.25);tone(490+Math.random()*95,t,.07,.06,'triangle');break;
  case 'click':tone(740,t,.115,.09);tone(988,t+.045,.16,.065);break;
  case 'flutter':rustle(t,.16,1280,.32);rustle(t+.175,.12,1620,.21);break;
  case 'chirp':tone(1900,t,.09,.046);tone(2460,t+.095,.12,.033);break;
  case 'tickle':tone(740,t,.12,.075);tone(988,t+.1,.18,.068);break;
  case 'bare':[440,587.33,880].forEach((f,i)=>tone(f,t+i*.08,.22,.075));break;
 }
}
for(const id of ['start','finish','reset','undo','again','book','close','assist','home','save','share','guidePicker','guideClose','completeResult','completeAgain']){
 $(id).addEventListener('click',()=>soundEffect(id==='finish'?'finish':['start','again','home','completeAgain','completeResult'].includes(id)?'page':'click'));
}
function pauseSound(){
 music.pause();updateSound();
 if(audioCtx)audioCtx.suspend().catch(()=>{});
}
$('sound').onclick=()=>{
 soundEnabled=!soundEnabled;
 $('sound').textContent=soundEnabled?'音 ON':'音 OFF';
 $('sound').setAttribute('aria-pressed',String(soundEnabled));
 if(soundEnabled){unlockSound();soundEffect('click');}else pauseSound();
};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)pauseSound();
 else if(soundEnabled&&document.body.dataset.intro!=='opening')unlockSound();
});
requestAnimationFrame(tick);
