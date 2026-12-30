import * as T from './three.module.min.js';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const stage=$('.stage'),links=all('.portals a'),sections=all('section'),stops=all('.stops button');
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x),mix=(a,b,x)=>a+(b-a)*x;
const progress=()=>clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))*4;
const jump=(n,smooth=true)=>scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*n/4,behavior:smooth&&!low.matches?'smooth':'instant'});
const ids=['','today','legion','odyssey','about'];
const returnIndex=ids.indexOf(location.hash.slice(1));
if(returnIndex>0)jump(returnIndex,false);
$('#menu a[href="#about"]').addEventListener('click',e=>{
 e.preventDefault();
 jump(4);
});
addEventListener('hashchange',()=>jump(Math.max(0,ids.indexOf(location.hash.slice(1)))));
stops.forEach((b,i)=>b.onclick=()=>jump(i));
$('.down').onclick=()=>jump((Math.round(progress())+1)%5)
if(fixed&&params.has('plate'))document.body.classList.add('plate');
if(fixed)document.body.classList.add('frozen');
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.05,120);
const economy={value:0},detail=[],menu=$('#menu');
let visible=true,lastInput=0;
let renderer,mobile,w,h,dirty=true,active=-1,zoom=0,target=-1;
if(!fixed||!params.has('still'))try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 $('#scene').append(renderer.domElement)
}catch{}
let flying=false,ready=false,fromHouse=false,flight=0;
const market=$('.market'),cities=all('.market-view img');
let selected=fixed?(time%14>=7?'us':'kr'):lastMarket();
let marketStart=null;
function prepareMarket(){
 if(!cities[0].hasAttribute('src'))cities[0].src='media/td-seoul.webp';
 if(!cities[1].hasAttribute('src'))cities[1].src='media/td-ny.webp';
}
function setCity(us){
 market.style.setProperty('--night',us);
 document.body.dataset.market=us>=.5?'us':'kr';
}
function openMarket(){
 selected=document.body.dataset.market;
 rememberMarket(selected);
 try{sessionStorage.setItem('fromWindow',selected)}catch{}
}
setCity(+(selected==='us'));
if(returnIndex===1)prepareMarket();

function loadArt(j){
 if(j===0)return prepareMarket();
 const uniforms=panes[j].material.uniforms;
 if(uniforms.art.value)return;
 uniforms.art.value=tex([null,'lg-key','od-key'][j]);
}
links.forEach((link,j)=>{
 const prepare=()=>{if(renderer)loadArt(j);refresh()};
 link.onblur=refresh;
 link.onfocus=link.onpointerenter=prepare;
});
document.addEventListener('click',ev=>{
 const a=ev.target.closest('.room a,.portals a,.hit,.market-frame,#menu a[href="today/"]');
 if(!a||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||ev.button!==0)return;
 const j=links.findIndex(b=>b.href===a.href);
 if(flying&&fromHouse){ev.preventDefault();return}
 if(j===0)openMarket();
 if(!renderer||!ready||low.matches||fixed||flying||a.closest('#menu'))return;
 ev.preventDefault();
 flying=true;target=j;fromHouse=j===0&&progress()<.5;
 loadArt(j);
 const start=performance.now();
 let decoded=!fromHouse;
 if(fromHouse){
  // Hold on the fully occupied room until the destination is decoded.
  cities[+(selected==='us')].decode().catch(()=>{}).then(()=>{decoded=true});
 }
 let hold=0;
 function fly(ms){
  const elapsed=ms-start;
  if(fromHouse&&!decoded)hold=Math.max(0,elapsed-600);
  flight=elapsed-hold;
  zoom=ease(clamp(flight/(fromHouse?600:510)));
  if(!low.matches&&flight<(fromHouse?1220:510)){requestAnimationFrame(fly);return}
  zoom=1;flight=1220;
  draw(ms/1000);
  location.href=a.href
 }
 requestAnimationFrame(fly)
});
function pullBack(index){
 fromHouse=false;
 if(index===0&&!fixed){
  selected=lastMarket();marketStart=null;
  setCity(+(selected==='us'));
  document.body.dataset.arrival='';
 }
 if(index<0||index>2||!renderer||low.matches||fixed){zoom=0;target=-1;flying=false;return}
 target=index;zoom=1;flying=true;
 const start=performance.now();
 function step(ms){
  zoom=1-ease(clamp((ms-start)/680));
  if(zoom>0&&!low.matches)requestAnimationFrame(step);
  else{zoom=0;target=-1;flying=false}
 }
 requestAnimationFrame(step)
}
addEventListener('pageshow',e=>{
 if(e.persisted){
  selected=lastMarket();marketStart=null;
  setCity(+(selected==='us'));
  if(target===0)jump(1,false);
  pullBack(target);
 }
 else if(returnIndex>0&&scrollY===0)jump(returnIndex,false)
})
const clock={value:0},dusk={value:0},lit={value:1},rise={value:1};
let firstVisit=!!document.querySelector('#still img[data-welcome]')&&scrollY===0;
try{sessionStorage.setItem('houseSeen','1')}catch{}
let startTime=null;
const catButton=$('.cats'),gaze={value:new T.Vector2()},stretch={value:0};
let petTime=-10,mouseX=-999,mouseY=-999;
addEventListener('pointermove',e=>{mouseX=e.clientX;mouseY=e.clientY},{passive:true});
document.addEventListener('pointerleave',()=>mouseX=-999);
catButton.onclick=()=>{petTime=clock.value;refresh()};
const copy=$('.copy'),address=$('.contact a'),status=$('.contact [role=status]');
let copiedTimer;
copy.onclick=async()=>{
 let ok=false;
 try{await navigator.clipboard.writeText(address.textContent);ok=true}
 catch{
  const range=document.createRange();range.selectNodeContents(address);
  const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
  try{ok=document.execCommand('copy')}catch{}
  if(ok)selection.removeAllRanges()
 }
 copy.classList.toggle('done',ok);
 status.textContent=ok?'메일 주소를 복사했어요.':'선택한 메일 주소를 복사해 주세요.';
 clearTimeout(copiedTimer);copiedTimer=setTimeout(()=>{copy.classList.remove('done');status.textContent=''},2000)
};
const initial=new T.LoadingManager(),loader=new T.TextureLoader(initial),late=new T.TextureLoader(),cache=new Map();
function tex(name){
 if(!renderer)return null;
 if(!cache.has(name)){
  const map=(ready?late:loader).load('media/'+name+'.webp',()=>{if(ready)refresh()});
  map.colorSpace=T.NoColorSpace; // keep sRGB bytes for the display-space shader
  cache.set(name,map);
 }
 return cache.get(name)
}
// Local shader materials use world coordinates for continuous grain, light and shadow.
const shader=(fragmentShader,extra={},opt={})=>new T.ShaderMaterial({
 uniforms:{t:clock,economy,dusk,lit,rise,...extra},side:T.DoubleSide,
 vertexShader:`varying vec3 p,n;varying vec2 v;
 void main(){v=uv;p=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p,n;varying vec2 v;uniform float t,economy,dusk,lit,rise;
 float hash(vec2 q){vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 `+fragmentShader,...opt});
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry();
function mesh(geo,material,x,y,z,sx=1,sy=1,sz=1){
 let m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);scene.add(m);return m
}
const rooms=[[-.92,5.91,.79,8.46,2.58,.66],[-3.38,2.2,.16,4.2,2.49,.48],[3.38,2.2,.16,4.2,2.49,.48]];
const entrance=[0,1.97,.16,1.27,2.71,.625,.046];
const panes=[],posts=[];
// Custom shaders are authored directly in display sRGB. Sample the matching
// encoded texels without an extra decode/encode or a filmic curve.
if(renderer){

 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.NoToneMapping;
}
const surface=tex('surface');
if(surface)surface.anisotropy=4;
const finish=(kind,tint=[1,1,1])=>shader(`
 uniform sampler2D materialMap;
 uniform float kind;uniform vec3 tint;
 float arch(vec2 pos,vec2 halfSize,float r){
  vec2 d=abs(pos)-halfSize+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
 }
 void main(){
  vec3 N=normalize(n);
  vec3 sun=normalize(vec3(.81,.48,.61));
  float x=abs(p.x);
  float top=arch(p.xy-vec2(-.92,5.91),vec2(4.23,1.29),.66);
  float low=arch(vec2(x-3.38,p.y-2.2),vec2(2.1,1.245),.48);
  float door=arch(vec2(x,p.y-1.97),vec2(.635,1.355),p.y<1.97?.045:.625);
  float dist=min(top,min(low,door));
  float depth=mix(.6,1.25,step(3.96,p.y))-p.z;
  float light=dot(N,sun);
  float sky=.5+.5*N.y;
  float eave=exp(-abs(p.y-3.97)*4.6)*(1.-smoothstep(4.1,5.4,p.x))*(1.-smoothstep(.64,1.26,p.z));
  float recess=(1.-smoothstep(.09,.21,dist))*smoothstep(-.02,.17,depth);
  float direct=smoothstep(-.41,.99,light);
  vec3 c=mix(vec3(.933,.75,.698),vec3(1.,.882,.745),sky);
  c+=direct*vec3(.035,.154,.141);
  c+=.012*smoothstep(4.,8.,p.y)*max(0.,N.z);
  c+=vec3(.016,.062,.058)*pow(max(0.,light),7.);
  c+=vec3(.023,.032,.021)*exp(-abs(dist)*3.);
  c-=vec3(.149,.281,.219)*eave+vec3(.06,.194,.17)*recess;
  c-=vec3(.024,.115,.106)*(1.-smoothstep(.51,1.3,p.y));
  c+=vec3(.17,.18,.075)*exp(-length(vec2(x-.95,p.y-2.46))*6.);
  if(kind==1.||kind==2.){
   vec2 a=kind==2.?p.yx:vec2(p.x+.26*p.z,p.y+.7*p.z);
   vec2 wood=1.-abs(mod(a*vec2(.32,1.1),2.)-1.);
   float g=texture2D(materialMap,vec2(.015+.97*wood.x,.015+.47*wood.y)).g;
   c=mix(vec3(.684,.335,.19),vec3(1.,.791,.485),direct*.75+sky*.25);
   c+=(g-.56)*.235;
   c*=1.-.12*recess;
   if(kind==2.&&door<=.01&&x<.64){
    float f=fract(p.x*5.5+.5);
    c=vec3(.94,.352,.216)+.028*(p.y-2.)+.08*(g-.5);
    c*=.79+.21*smoothstep(0.,.045,min(f,1.-f));
    c-=vec3(.20,.11,.062)*exp(door*8.);
    c+=vec3(.058,.035,.024)*smoothstep(.92,.98,f);
   }
   c+=.13*pow(max(0.,dot(normalize(cameraPosition-p),reflect(-sun,N))),18.);
  }
  if(kind==3.){
   c=mix(vec3(.844,.629,.496),vec3(1.,.921,.766),smoothstep(-.35,1.,N.y));
   c+=.045*light;
   if(p.z>1.5)c-=vec3(.07,.117,.078)*(1.-smoothstep(.0,.13,mod(.621-p.y+.008,.145)))*(1.-N.y)*.5;
   if(p.z<1.5){
    float feet=length(vec2(abs(p.x+2.1)-.965,abs(p.z-1.06)-.27));
    c-=vec3(.31,.28,.216)*exp(-max(0.,feet-.07)*12.);
    c-=vec3(.166,.162,.126)*exp(-length(vec2(max(abs(p.x+2.1)-.92,0.),p.z-1.1))*3.);
   }
   if(p.y<.3&&p.z<1.6)c-=vec3(.24,.22,.135)*(.3-p.y)*4.;
   c-=vec3(.095,.156,.115)*(1.-smoothstep(.45,1.35,p.z));
   float edge=p.z-2.07-((.621-p.y)/.145-1.)*.48;
   if(p.z<4.58)c-=vec3(.085,.12,.092)*(1.-smoothstep(-.05,.44,edge));
  }
  if(kind==4.)c=vec3(.825,.76,.703)+direct*.25+.10*N.y;
  float halo=exp(-abs(dist)*3.6)*step(.5,p.z);
  c*=mix(vec3(1.),vec3(.94,.72,.71)+vec3(.14,.085,.012)*direct,dusk);
  c+=dusk*vec3(.24,.17,.035)*(halo+exp(-length(vec2(x-.95,p.y-2.46))*3.));
  gl_FragColor=vec4(c*tint,1.);
 }`,{kind:{value:kind},materialMap:{value:surface},tint:{value:new T.Vector3(...tint)}})
const plaster=finish(0),oak=finish(1),upright=finish(2),stone=finish(3);
const dark=finish(4,[.27,.156,.093]),warm=new T.MeshBasicMaterial({color:0xffedb9});
const box=(x,y,z,a,b,c,mat)=>mesh(cube,mat,x,y,z,a,b,c);
// Rounded courses in the front elevation. Preserve vertex correspondence across all rings.
function outline([x,y,z,w,h,r,base=r],dx=0,dy=dx,roof=0){
 const pts=[];
 for(let k=0;k<4;k++){
  const sx=k===0||k===3?1:-1,sy=k<2?1:-1,R=sy>0?r:base;
  for(let j=0;j<=24;j++){
   const a=(k+j/24)*Math.PI/2;
   let X=x+sx*(w/2-R)+(R+dx)*Math.cos(a),Y=y+sy*(h/2-R)+(R+dy)*Math.sin(a);
   if(roof&&sy===1)Y+=roof*Math.sin(a)**2*Math.cos((X+3)*.5);
   pts.push(new T.Vector2(X,Y));
  }
 }
 return pts;
}
function cap(contour,z,mat,holes=[]){
 const shape=new T.Shape(contour);
 shape.holes=holes.map(path=>new T.Path(path));
 return mesh(new T.ShapeGeometry(shape),mat,0,0,z);
}
// Loft the sections with shared analytic normals through the roof and reveals.
function band(rings,mat,inward=false){
 const pos=[],idx=[],norm=[],count=rings[0][0].length;
 rings.forEach(([pts,z,angle],j)=>pts.forEach(({x,y},k)=>{
  const a=(Math.floor(k/25)+(k%25)/24)*Math.PI/2;
  pos.push(x,y,z);
  const s=(inward?-1:1)*Math.sin(angle);
  norm.push(Math.cos(a)*s,Math.sin(a)*s,Math.cos(angle));
  if(!j)return;
  const b=count*j+k,c=count*j+(k+1)%count;
  idx.push(b-count,b,c,c,c-count,b-count);
 }));
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setIndex(idx);
 return mesh(g,mat,0,0,0);
}
function arc(fn,n=16){return Array.from({length:n+1},(_,j)=>fn(j/n*Math.PI*.5))}
function shell(spec,bx,by,holes,roof=0){
 const z=spec[2];
 const section=a=>outline(spec,bx*Math.sin(a),by*Math.sin(a),roof);
 const rings=arc(a=>[section(a),z-bx*(1-Math.cos(a)),a],28);
 cap(rings[0][0],z,plaster,holes.map(win=>outline(win,.215)));
 rings.push(...arc(u=>[section(u),-5.4-bx*Math.cos(u),Math.PI-u],28).reverse());
 band(rings,plaster);
 cap(section(0),-5.4-bx,plaster);
 for(const win of holes)revealFrame(win,z);
}
function revealFrame(win,z,study){
  const front=win[2],edge=.118;
  const reveal=arc(a=>[outline(win,.215-.097*Math.sin(a)),z-.097*(1-Math.cos(a)),a]);
  reveal.push([outline(win,edge),front+.12,Math.PI/2]);
  const lip=band(reveal,plaster,true);
  const frame=arc(a=>[outline(win,.031-.031*Math.sin(a)),front+.119+.031*Math.cos(a),a]);
  frame.unshift([outline(win,edge),front+.15,0]);
  frame.push([outline(win),front-.01,Math.PI/2]);
  const rim=band(frame,oak,true);
  if(study)study.add(lip,rim);
}
function softBlock(x,y,z,w,h,d,r,b,mat,floor=false){
 const shape=[0,0,0,w-2*b,h-2*b,r-b];
 const geo=new T.ExtrudeGeometry(new T.Shape(outline(shape)),{depth:d-2*b,bevelEnabled:true,bevelSegments:7,bevelSize:b,bevelThickness:b});
 geo.translate(0,0,-d/2+b);
 if(floor)geo.rotateX(-Math.PI/2);
 return mesh(geo,mat,x,y,z);
}
const battle=document.createElement('video');
battle.muted=true;battle.loop=true;battle.playsInline=true;
let film,screen=0;
function showBattle(near){
 if(!near||low.matches||fixed||!visible||document.hidden||renderer.domElement.width*.51>960){
   if(!battle.paused)battle.pause();
   screen=0;return
 }
 if(!film){
  battle.src='media/lg-legion.mp4';
  film=new T.VideoTexture(battle);panes[1].material.uniforms.film.value=film;
 }
 if(battle.paused&&!battle.dataset.blocked)battle.play().catch(err=>{if(err.name==='NotAllowedError')battle.dataset.blocked='true'});
 screen=battle.readyState>=2?ease(clamp((battle.currentTime-1.1)*1.4))*ease(clamp((battle.duration-battle.currentTime)*1.7)):0
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)battle.pause()});
// Each tread has a bullnose edge and a shallow sweeping curve across its width.
function tread(x,y,z,width,depth,k){
 const curve=a=>outline([0,0,0,width-.094,depth-.094,.821],.047*Math.sin(a));
 const levels=arc(a=>[curve(a),.047*(Math.cos(a)-1),a],10);
 levels.push([curve(Math.PI/2),-.39,Math.PI/2]);
 const shell=band(levels,stone);
 const top=cap(levels[0][0],0,stone);
 for(const m of [shell,top]){
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.rotation.y=.045*Math.sin(k*.96);
 }
}
function furnishings(){
 const terracotta=finish(4,[.98,.42,.235]),bronze=finish(4,[.57,.39,.23]);
 const cylinder=(x,y,z,r,h,mat,r2=r)=>mesh(new T.CylinderGeometry(r,r2,h,48),mat,x,y,z);
 // Glazed tile flue and gently flared plaster stack.
 softBlock(-4.14,8.23,-2.54,.94,1.4,.94,.21,.119,plaster);
 cylinder(-4.14,9.02,-2.54,.29,.23,dark);
 cylinder(-4.14,9.18,-2.54,.39,.11,terracotta,.43);
 cylinder(-4.14,8.9,-2.54,.35,.085,terracotta);
 const steam=shader(`void main(){
   vec2 q=v;
   float drift=.14*q.y+.046*sin(5.*q.y-t*1.45);
   float density=0.;
   for(int k=0;k<4;k++){
    float age=fract(float(k)*.25+t*.196);
    float r=.066+age*.21;
    vec2 d=(q-vec2(.37+drift,age))/vec2(r,r*.84);
    density+=exp(-dot(d,d)*1.6)*sin(age*3.14)*(1.-age);
   }
   gl_FragColor=vec4(1.,.97,.88,density*.45);
 }`,{},{transparent:true,depthWrite:false});
 detail.push(mesh(plane,steam,-3.93,10.15,-2.54,2.45,1.84));
 // Paired sconces, door pull and arched pet flap.
 for(const s of [-1,1]){
  const x=s*.962;
  cylinder(x,2.48,.729,.078,.264,warm);
  for(const y of [2.324,2.636])cylinder(x,y,.729,.089,.055,bronze);
  box(x,2.48,.647,.076,.35,.11,dark);
 }
 cylinder(.439,1.914,.296,.024,.562,bronze);
 for(const y of [1.695,2.138])cylinder(.439,y,.231,.027,.132,bronze).rotateX(Math.PI/2);
 const flap=[-.118,.927,0,.36,.45,.179,.027];
 cap(outline(flap,.04),.186,dark);
 cap(outline(flap,.026),.191,oak);
 cap(outline(flap),.197,dark);
 cap(outline(flap,-.014),.199,bronze);
 // Window bench, sunk into the porch just beside the door.
 const cushion=finish(4,[.965,.389,.245]),piping=finish(4,[1,.756,.53]);
 const x=-2.10;
 for(const side of [-1,1])for(const z of [.79,1.33])
  cylinder(x+side*.965,.797,z,.069,.36,oak,.087);
 softBlock(x,.994,1.085,2.55,.164,.897,.082,.048,oak);
 softBlock(x,1.18,1.085,2.34,.82,.221,.276,.103,cushion,true);
 softBlock(x,1.167,1.085,2.349,.831,.018,.276,.008,piping,true);
 // The pair share a cushion. Round each torso and muzzle independently,
 // keeping paws planted while the head and ear tips follow the neck.
 const cats=shader(`
 uniform sampler2D pair;
 uniform vec2 gaze;
 uniform float stretch;
 vec2 eyelid(vec2 uv,vec2 center,float blink){
  vec2 d=uv-center;
  float mask=1.-smoothstep(.016,.035,length(d*vec2(1.,.69)));
  d.y-=.27*d.x;
  uv.y+=mask*d.y*blink*2.6;
  return uv-mask*gaze*vec2(.004,.006);
 }
 void main(){
  float ginger=smoothstep(.52,.56,v.x);
  float phase=mod(t+2.2*ginger,5.86+ginger*.9);
  float blink=max(1.-smoothstep(0.,.14,abs(phase-.37)),max(stretch,1.-smoothstep(.0,.23,rise)));
  vec2 st=eyelid(v,vec2(.373,.756),blink);
  st=eyelid(st,vec2(.455,.777),blink);
  st=eyelid(st,vec2(.587,.761),blink);
  st=eyelid(st,vec2(.667,.792),blink);
  vec4 c=texture2D(pair,st);
  if(c.a<.28)discard;
  c.rgb+=vec3(.025,.032,.04);
  c.rgb*=.77+.23*smoothstep(.02,.23,v.y);
  gl_FragColor=vec4(c.rgb,1.);}`,{pair:{value:tex('friends')},gaze,stretch},{vertexShader:`
  varying vec2 v;
  uniform vec2 gaze;
  uniform float t,rise,stretch;
  float dome(vec2 d){return exp(-dot(d,d));}
  void main(){
   v=uv;
   vec3 q=position;
   float honey=smoothstep(.49,.56,v.x);
   float center=mix(.408,.63,honey);
   float phase=t+honey*1.94;
   float dx=v.x-center;
   float head=smoothstep(.48,.72,v.y);
   float ear=smoothstep(.81,.98,v.y);
   float tail=smoothstep(.105,.27,abs(v.x-.51))*(1.-smoothstep(.25,.44,v.y));
   float tip=smoothstep(.27,.42,abs(v.x-.51));
   float twitch=sin(phase*13.)*pow(max(0.,sin(phase*.93)),18.);
   float breathe=sin(phase*2.08)*.005;
   float body=smoothstep(.04,.55,v.y);
   float look=gaze.x*.015+sin(phase*.61)*.004;
   q.z+=.115*dome(vec2(dx*8.,(v.y-.39)*2.8));
   q.z+=.132*dome(vec2((dx-look)*9.,(v.y-.72)*7.));
   q.z+=.066*tail*tip;
   q.x+=head*look+dx*breathe*body+ear*twitch*dx*.19;
   q.y+=breathe*body+head*(gaze.y*.021-.075*(1.-rise)+.05*stretch-look*dx*4.);
   q.y+=stretch*body*.062+ear*twitch*.014;
   q.y+=tail*tip*(.043*(.5+.5*sin(phase*1.78))+stretch*.057);
   q.x-=tail*tip*.014*cos(phase*1.78);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
 }`});
 mesh(new T.PlaneGeometry(1,1,104,78),cats,x,2.108,1.12,2.68,1.82,1.32).rotateY(-.08);
 const contact=shader(`void main(){vec2 uv=v*2.-1.;gl_FragColor=vec4(.52,.16,.066,.62*(1.-smoothstep(.18,1.,dot(uv,uv))));}`,{},{transparent:true,depthWrite:false});
 mesh(plane,contact,x,1.293,1.14,2.42,.65).rotateX(-Math.PI/2);

}

function architecture(){
 furnishings();
 shell([0,2.16,.60,12.16,3.57,.82,.34],.71,.255,[...rooms.slice(1),entrance]);
 shell([-.97,6.,1.25,9.74,3.65,1.02,.42],.87,.295,[rooms[0]],.135);
 cap(outline(entrance),.17,upright);
 softBlock(0,.355,-1.98,13.54,6.82,.53,1.34,.095,stone,true);
 for(let k=0;k<6;k++){
  const z=1.14+k*.48;
  tread(.066*k-.047*k*k,.621-.145*k,z,3.18+.151*k,1.86,k);
 }
 for(let i=0;i<3;i++){
 const [x,y,z,a,b]=rooms[i];
 const mat=shader(`uniform sampler2D room,art,film;uniform float amount;
 uniform float show,index,hover;
 void main(){
 vec2 uv=v;
 if(index>0.)uv.x=.5+(v.x-.5)*.654;
 if(index==1.)uv.x+=.123;
 uv.y=index==0.?.672+.324*v.y:index==1.?.332+.331*v.y:.005+.318*v.y;
 if(index==2.){
  float fabric=smoothstep(.56,.6,uv.x)*(1.-smoothstep(.715,.725,uv.x))*smoothstep(.16,.21,uv.y);
  uv.x+=.006*fabric*sin(t*1.65+uv.y*12.+uv.x*27.);
 }
 vec3 color=texture2D(room,uv).rgb;
 color=pow(color,vec3(.91,.83,.765));
 color+=vec3(.024,.036,.04);
 float lamp=length((v-(index==0.?vec2(.4,.66):index==1.?vec2(.6,.8):vec2(.5,.65)))*vec2(index==0.?2.:1.,1.));
 float light=exp(-lamp*3.7);
 color*=mix(vec3(.89,.78,.74),vec3(1.),lit);
 color+=vec3(1.,.79,.29)*light*lit*(.07+dusk*.37+hover*.45);
 color+=vec3(.138,.084,.022)*(dusk+hover);
 color*=1.+hover*.08;
 vec2 pic=v;
 if(index==1.)pic.y=(pic.y-.5)*.72+.5;

 if(index>0.)pic=(pic-.5)*(.964+.035*sin(t*.58))+.5;
 vec3 image=texture2D(art,pic).rgb;
 if(index>0.){
 float twinkle=hash(floor(v*vec2(75.,44.)));
 image+=vec3(1.,.8,.3)*smoothstep(.98,1.,twinkle)*pow(max(0.,sin(t*2.+twinkle*1266.)),3.)*(1.-smoothstep(.02,.38,length(fract(v*vec2(75.,44.))-.5)));
 }
 if(index==1.&&amount>0.)image=mix(image,texture2D(film,vec2(v.x,v.y*.77+.11)).rgb,amount);
 if(index==2.)image+=vec3(.14,.065,.028)*smoothstep(.62,.95,image.r)*noise(vec2(v.x*11.,v.y*6.-t*1.9));
 // Lift the deepest shadows inside the product art, leaving highlights intact.
 float peak=max(image.r,max(image.g,image.b));
 vec3 bounce=index==2.?vec3(.27,.083,.05):vec3(.099,.263,.224);
 image+=bounce*pow(max(0.,1.-peak),4.);
 image*=max(1.,.255/max(image.r,max(image.g,image.b)));
 float glass=.035*smoothstep(.3,1.,v.y)+.022*smoothstep(.11,.15,v.x-.18*v.y)*(1.-smoothstep(.22,.31,v.x-.18*v.y));
 vec2 key=vec2(index==0.?4.23:2.10,index==0.?1.29:1.245);
 float r=index==0.?.66:.48;
 vec2 edge=(abs(v-.5)*2.-1.)*key+r;
 float sdf=length(max(edge,0.))+min(max(edge.x,edge.y),0.)-r;
 if(sdf>.001)discard;
 color*=1.-.26*exp(11.*sdf);
 gl_FragColor=vec4(mix(color+glass*vec3(1.,.86,.61),image,show),1.);
 }`,{room:{value:tex('h-inside')},art:{value:null},film:{value:null},amount:{value:0},index:{value:i},show:{value:0},hover:{value:0}})
 panes.push(mesh(plane,mat,x,y,z,a,b))
 for(let side of [-1,1]){
  posts.push(mesh(cube,upright,x+side*a*(i?.31:.332),y,z+.048,.042,b,.097))
 }
 }
}
function track(z){return -.85-.68*Math.sin((z-4)*.668)+.011*(z-4)**2-.018*Math.max(0,z-8.65)**2}
function ground(x,z){
 const rolling= -.07-.159*clamp(1.55-Math.abs(x)/3.1)*clamp(1.9-Math.abs(z-3.55)*.69)-.48*Math.max(0,-z-6)-.041*Math.min(6,Math.max(0,z-1))**1.57-.044*Math.min(14,Math.max(0,Math.abs(x)-8))**1.47+.059*Math.sin(x*.7+z*.57)*Math.cos(z*.43);
 // Blend the path into the slope. Keep a level bed beneath the lowest tread.
 const bed=clamp(1.64-Math.abs(x+.69)*.33)*clamp(1.7-Math.abs(z-3.89)*1.35);
 const trail=clamp(2.56-Math.abs(x-track(z)))*clamp(z-3.3)*ease(clamp((12-z)/2.4));
 return mix(mix(rolling,-.268-.069*(z-4),bed),-.21-.111*(Math.min(14,z)-4),trail)
}
function landscape(){
 const geo=new T.PlaneGeometry(90,68,204,160);geo.rotateX(-Math.PI/2);
 const p=geo.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,ground(p.getX(i),p.getZ(i)));
 geo.computeVertexNormals();
 for(let k=0;k<12;k++){
  const z=4.94+k*.765,x=track(z),y=ground(x,z)-.45*ease(clamp((z-11.7)/2));
  const paving=softBlock(x,y-.024,z,1.47+.24*Math.sin(k+1),.546,.238,.268,.046,stone,true);
  paving.rotation.y=.074*Math.sin(k*2.6)-.22*Math.cos((z-4)*.668);
  paving.rotation.x=Math.atan((ground(x,z-.26)-ground(x,z+.26))/.52);
  paving.rotation.z=Math.atan((ground(x+.68,z)-ground(x-.68,z))/1.36);
 }
 mesh(geo,shader(`void main(){
  float light=dot(normalize(n),normalize(vec3(.8,.42,.24)));
  float near=smoothstep(2.,11.,p.z);
  vec3 col=mix(vec3(.49,.66,.49),vec3(.781,.85,.536),smoothstep(.05,.91,light));
  col+=.032*(noise(p.xz*.7)-.5);
  col+=vec3(.12,.079,.036)*(1.-smoothstep(-6.,1.,p.z));
  float house=length(vec2(max(abs(p.x+1.)-6.,0.),max(0.,p.z-1.)));
  vec2 foot=abs(p.xz-vec2(-.855,3.54))-vec2(1.22,.21);
  float stairs=max(0.,length(max(foot,0.))-.765);
  col-=vec3(.15,.101,.054)*(exp(-house*.85)+.78*exp(-stairs*2.));
  col=mix(col,vec3(.653,.767,.563),.86*near);
  if(economy<.5){
  col-=vec3(.12,.085,.068)*exp(-house*3.);
  col-=vec3(.226,.19,.128)*exp(-stairs*5.);
  float path=-.85-.68*sin((p.z-4.)*.668)+.011*pow(abs(p.z-4.),2.)-.018*pow(max(0.,p.z-8.65),2.);
  vec2 tile=vec2(max(abs(p.x-path+.12)-.45,0.),abs(mod(p.z-4.94+.3825,.765)-.3825));
  col-=vec3(.311,.256,.166)*(1.-smoothstep(11.7,13.,p.z))*smoothstep(4.39,4.94,p.z)*exp(-length(tile)*4.35);
  float garden=length(vec2(max(abs(abs(p.x)-5.6)-1.67,0.),(p.z-2.)*.66));
  col-=vec3(.214,.147,.092)*exp(-garden*1.25);
  col-=vec3(.13,.15,.068)*exp(-length(vec2((abs(p.x)-11.)*.44,(p.z+3.)*.84)));
  }
  col=mix(col,vec3(.69,.81,.59),.31*smoothstep(3.,7.,p.z));
  col=mix(col,col*vec3(.69,.81,.89)+vec3(.04,.025,.046),dusk*(1.-smoothstep(1.,6.,p.z)));
  gl_FragColor=vec4(col,1.);
 }`),0,0,0)
 const hedge=shader(`uniform sampler2D shrub;void main(){
  vec2 uv=v;
  if(economy<.5)uv+=vec2(.004*v.y*sin(p.x*2.+t*1.4),.004*v.y*cos(t*1.5+p.x*3.));
  vec4 c=texture2D(shrub,uv);if(c.a<.08)discard;
  c.rgb+=vec3(-.045,.025,.113);
  c.rgb=mix(vec3(.255,.462,.367),c.rgb,.42+.58*smoothstep(.0,.48,v.y));
  gl_FragColor=vec4(c.rgb,c.a*smoothstep(.05,.24,v.y));
 }`,{shrub:{value:tex('hedge')}},{transparent:true,depthWrite:false});
 const beds=[[-11.32,-4.2,6.24,.22],[-6.89,-1.62,-5.32,.345],[-5.08,1.75,5.94,.241],[-3.61,2.41,-3.43,.206],[4.33,1.92,-6.27,.225],[7.72,-.53,6.76,.323],[14.52,-2.12,-5.7,.187],[3.12,2.67,3.42,.18]];
 for(const [x,z,size,rise] of beds){
  const height=Math.abs(size)*rise;
  const spray=new T.PlaneGeometry(size,height,26,2);
  const pos=spray.attributes.position;
  for(let i=0;i<pos.count;i++){
   const dx=pos.getX(i),bow=.59-3.66*(dx/size)**2;
   pos.setZ(i,bow);
   pos.setY(i,pos.getY(i)+ground(x+dx,z+bow)+.44*height);
  }
  mesh(spray,hedge,x,0,z);
 }
 // A handful of soft blades at the foot of each hedge.
 let seed=237;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const verts=[],tones=[];
 for(const [x,z,width] of beds){
  for(let i=0;i<Math.abs(width)*5;i++){
   const u=rand()-.5;
   const X=x+u*width,Z=z+(.2+rand()*.6)*(1-3*u*u)+.16;
   const height=.066+.17*rand();
   const shade=.15+rand()*.68;
   for(let j=-1;j<=1;j++){
    const dx=X+.045*j, y=ground(dx,Z)-.025, end=dx+.08*j+.035*rand();
    const top=y+height*(.73+rand()*.4);
    verts.push(dx-.033,y,Z,dx+.032,y,Z,end,top,Z);
    tones.push(shade*.18,shade*.18,shade);
   }
  }
 }
 const tuft=new T.BufferGeometry();
 tuft.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 tuft.setAttribute('lift',new T.Float32BufferAttribute(tones,1));
 detail.push(mesh(tuft,shader(`varying float blade;void main(){
  gl_FragColor=vec4(mix(vec3(.34,.563,.397),vec3(.926,.916,.52),blade),1.);
 }`,{},{vertexShader:`attribute float lift;varying float blade;uniform float t;
 void main(){vec3 q=position;blade=lift;
 q.x+=.062*lift*sin(q.x+t*1.5+q.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`}),0,0,0));
 const tree=shader(`uniform sampler2D leaves;void main(){
  vec2 st=v;
  if(economy<.5){
  st.x+=v.y*v.y*(.009*sin(t*1.15+p.z)+.003*sin(t*2.+p.y*5.+p.x));
  st.y+=.004*v.y*sin(t*1.66+p.x*2.+p.y*3.);
  }
  vec4 c=texture2D(leaves,st);if(c.a<.35)discard;
  float leaf=smoothstep(-.09,.025,c.g-c.r);
  c.rgb+=leaf*vec3(-.04,.025,.087);
  gl_FragColor=vec4(c.rgb,1.);
 }`,{leaves:{value:tex('sage')}});
 for(const [x,z,s] of [[-11.03,-4.33,7.93],[14.94,-3.14,3.35]]){
  mesh(plane,tree,x,-.42+s*.449,z,s,s).rotation.y=-.34;
 }
}
// The same recessed opening continues into a full-bleed plaster wall on
// approach. Keep both views on the same projection throughout the dissolve.
const studies=rooms.map(()=>new T.Scene());
let transition,quad;
// Miniature objects share one scale relative to the width of the sill.
function decorate(room,win,index){
 const [x,y,z,a,b]=win,scale=a/4.2;
 const shelf=softBlock(x,y-b/2-.176*scale,z+.55,a+.32*scale,.53*scale,.124*scale,.16*scale,.038*scale,oak,true);
 room.add(shelf);
 const group=new T.Group();
 group.scale.setScalar(scale);
 group.position.set(x+(index===1?-1:1)*1.71*scale,y-b/2-.114*scale,z+.58);
 room.add(group);
 const clay=(base,shine=0)=>shader(`
  uniform vec3 pigment;
  uniform float shine;
  void main(){
   vec3 normal=normalize(n),sun=normalize(vec3(.72,.8,.43));
   float diffuse=dot(normal,sun)*.5+.5;
   vec3 c=pigment*(vec3(.79,.64,.64)+vec3(.33,.43,.35)*diffuse);
   c+=vec3(1.,.78,.49)*(.15*pow(diffuse,4.)+shine);
   c+=.24*vec3(1.,.65,.52)*pow(1.-abs(dot(normal,normalize(cameraPosition-p))),3.);
   gl_FragColor=vec4(c,1.);
  }`,{pigment:{value:new T.Vector3(...base)},shine:{value:shine}});
 const cream=clay([1,.925,.724]),red=clay([.98,.33,.18]),gold=clay([.79,.445,.193]);
 const sphere=new T.SphereGeometry(1,36,24);
 function piece(geo,mat,u,v,w,rx=1,ry=1,rz=1){
  const model=mesh(geo,mat,u,v,w,rx,ry,rz);group.add(model);return model;
 }
 function lathe(profile,mat){
  return piece(new T.LatheGeometry(profile.map(point=>new T.Vector2(...point)),48),mat,0,0,0)
 }
 const shadow=shader(`void main(){
  vec2 q=v*2.-1.;gl_FragColor=vec4(.41,.16,.04,.6*(1.-smoothstep(.1,1.,dot(q,q))));
 }`,{},{transparent:true,depthWrite:false});
 piece(plane,shadow,-.04,.003,0,.64,.4,1).rotation.x=-Math.PI/2;
 if(index===1){  for(const [u,k] of [[-.11,1],[.13,.63]]){
   piece(sphere,cream,u,.117*k,0,.083*k,.13*k,.083*k);
   piece(sphere,red,u,.252*k,0,.169*k,.128*k,.169*k);
   for(const [dx,dy] of [[-.085,.053],[.016,.081],[.108,.012],[-.031,-.019]]){
    const dz=Math.sqrt(.169**2-dx**2-(dy*1.32)**2);
    piece(sphere,cream,u+dx*k,(.252+dy)*k,dz*k,.027*k,.024*k,.019*k)
   }
  }
 }else{
  const light=clay([1,.9,.56],.29);
  lathe([[0,0],[.114,0],[.134,.02],[.134,.047],[.1,.069],[0,.069]],gold);
  piece(sphere,light,0,.18,0,.123,.161,.123);
  lathe([[0,.298],[.147,.298],[.15,.32],[.061,.391],[.049,.422],[0,.422]],gold);
  piece(new T.TorusGeometry(.061,.013,12,40),gold,0,.47,0);
  for(const side of [-1,1])piece(new T.CylinderGeometry(.012,.012,.264,12),gold,side*.117,.179,0)
 }
}
function makeStudies(){
 rooms.forEach((spec,j)=>{
  if(j===0)return;
  const win=spec;
  const [x,y,z,a,b]=win;
  const wall=shader(`uniform vec4 opening;
   void main(){
    vec2 q=(p.xy-opening.xy)*2.1/opening.z;
    float halfH=opening.w*2.1/opening.z;
    vec2 d=abs(q)-vec2(2.1,halfH)+.48;
    float edge=length(max(d,0.))+min(max(d.x,d.y),0.)-.48;
    float beam=q.x-.84*q.y+.055*sin(t*.47);
    float day=smoothstep(-5.,3.,beam);
    vec3 c=mix(vec3(1.,.831,.699),vec3(1.,.966,.839),day);
    c+=vec3(.0,.053,.058)*smoothstep(-4.,5.,q.y);
    float streak=.72*exp(-pow(abs(beam+3.7)*1.07,2.))+.43*exp(-pow(abs(beam+2.57)*3.6,2.));
    c+=vec3(.013,.083,.093)*streak;
    if(economy<.5)c+=.015*(hash(gl_FragCoord.xy)-.5)+.011*(noise(q*96.)-.5);
    c-=vec3(.058,.149,.125)*exp(-max(edge-.12,0.)*4.);
    vec2 sill=vec2(max(abs(q.x+.1)-2.,0.),q.y+halfH+.263);
    if(economy<.5)c-=vec3(.121,.199,.155)*exp(-length(sill*vec2(6.,10.)));
    gl_FragColor=vec4(c,1.);
   }`,{opening:{value:new T.Vector4(x,y,a*.5,b*.5)}});
  const depth=.6;
  const backing=cap(outline([x,y,0,140,140,2]),depth,wall,[outline(win,.215)]);
  const art=panes[j].clone();
  art.scale.y=b;
  studies[j].add(backing,art);
  revealFrame(win,depth,studies[j]);
  decorate(studies[j],win,j);
 });
 transition=new T.WebGLRenderTarget(1,1);
 quad=new T.Mesh(plane,new T.ShaderMaterial({
  depthTest:false,depthWrite:false,transparent:true,
  uniforms:{viewMap:{value:transition.texture},amount:{value:0}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy*2.,0.,1.);}',
  fragmentShader:'varying vec2 v;uniform sampler2D viewMap;uniform float amount;void main(){gl_FragColor=vec4(texture2D(viewMap,v).rgb,amount);}'
 }));
 quad.frustumCulled=false;
}
function renderView(j,amount){
 if(amount===0)return renderer.render(scene,cam);
 if(amount===1)return renderer.render(studies[j],cam);
 const {width,height}=renderer.domElement;
 transition.setSize(width,height);
 renderer.setRenderTarget(transition);
 renderer.render(studies[j],cam);
 renderer.setRenderTarget(null);
 renderer.render(scene,cam);
 quad.material.uniforms.amount.value=amount;
 renderer.autoClear=false;
 renderer.render(quad,cam);
 renderer.autoClear=true;
}
const still=$('#still');
const posterRatio={m:780/1688,p:2200/1414,w:2540/1300,t:768/1024};
let poster,frames=[];
// In the static viewer, preload only the current aspect ratio. Keep the
// previous frame painted while its replacement decodes on slow connections.
function prepareFrames(){
 document.body.classList.add('static-view');
 const key=mobile?(w/h<.61?'m':'t'):(w/h>1.76?'w':'p');
 if(key===poster)return;
 poster=key;
 frames=ids.map((_,i)=>{
  if(i===1){prepareMarket();return null}
  const img=new Image();
  img.alt='';
  img.fetchPriority=i===Math.round(progress())?'high':'low';
  img.onload=refresh;
  img.src='media/'+poster+i+'.webp';
  return img;
 });
}
function resize(){
 w=innerWidth;h=innerHeight;mobile=w<=h;cam.aspect=w/h
 // Supersample small displays so whiskers and the thin window rims survive.
 if(!renderer)prepareFrames();
 const ratio=economy.value?1:w<=500?1.5:Math.min(devicePixelRatio,1.5);
 renderer?.setPixelRatio(Math.min(ratio,Math.sqrt(3600000/(w*h))));
 renderer?.setSize(w,h);dirty=true;layoutRooms()
}
let homeShift=0,frameCenterY=0,frameHeight=0;
resize();addEventListener('resize',resize);
if(renderer){
 architecture();landscape();makeStudies();
 if(returnIndex>0&&returnIndex<4)loadArt(returnIndex-1);
 if(fixed)rooms.forEach((_,j)=>loadArt(j));
 renderer.domElement.addEventListener('webglcontextlost',()=>{renderer=null;$('#scene').replaceChildren();still.classList.remove('ready');document.body.classList.add('interactive');battle.pause();prepareFrames();refresh()})
}
const windows=links.map((link,j)=>{
 const a=link.cloneNode(false);a.className='hit';a.tabIndex=-1;a.setAttribute('aria-hidden','true');stage.insertBefore(a,$('.portals'));
 a.onpointerenter=()=>{link.classList.add('over');if(renderer)loadArt(j);refresh()};
 a.onpointerleave=()=>{link.classList.remove('over');refresh()};
 return a;
});
// Camera position, look-at point and off-axis projection shift.
function pose(i){
 const a=cam.aspect,dist=1/(2*Math.tan(19*Math.PI/180));
 if(i===0||i===4){
  const width=(mobile?(i?14.39:12.35+4.9*clamp((a-.53)/.4)):Math.max(25.65,a*14.46))*(i?(mobile?1.06:1.1):1);
  const d=dist*width/a;
  const offset=mobile?-.036-(i?.018+.05*clamp((a-.46)/.1):0)-.054*clamp((a-.55)/.3):-.04;
  return [i?d*(mobile?.53:.22):-d*.411,i?6.5:mobile?9.4-3.86*clamp((a-.49)/.24):5.54,d*(i?(mobile?.877:.97):.912),0,3.91,-1.7,i?0:mobile?.012:-.017,offset]
 }
 const [x,y,z,b]=rooms[i-1],rightPhone=mobile&&i===3;
 const width=mobile?b*(i===1?Math.max(1.19,1.75*a):Math.max(1.19,1.86*a)):Math.max(b*(i===1?1.84:1.97),(i===1?9.24:4.55)*a),d=dist*width/a;
 return [x+(rightPhone ? .68 : i===3 ? -.4 : .4),y+(rightPhone ? -.94 : .24),z+d,x,y,z,mobile?0:-.168,mobile?-.15-.032*clamp((a-.52)/.22):-.018]
}
// The mobile destination is centered in today's padded column above the
// heading, paragraph and buttons. Keep the home copy close to the sill.
function layoutRooms(){
 const column=mobile||w<=760;
 if(column){
  const small=h<=710&&w<=700,rem=Math.max(16,Math.min(20,.021*w));
  const frameH=(Math.min(.94*w,.68*h)-.118*w)/1.5+.118*w;
  const heading=1.16*Math.max(32,Math.min(.094*w,58));
  const smallType=Math.max(15,.91*rem);
  const words=heading+2.6*smallType+1.7*rem+Math.max(48,smallType*3.2);
  const top=Math.max((small?8.5:9)*rem,((small?.96:.95)*h+(small?3.5:3)*rem-words-frameH)/2);
  const homeTop=Math.min(.205*h,Math.max(78,h*.66-frameH-84));
  market.style.setProperty('--market-top',top+'px');
  homeShift=homeTop-top;frameCenterY=top+frameH/2;frameHeight=frameH;
  sections[1].style.setProperty('--copy-top',(homeTop+frameH+Math.min(.038*h,32))+'px');
 }else{
  homeShift=0;frameCenterY=h/2;
  market.style.removeProperty('--market-top');
 }
 for(const i of [2,3])positionCopy(i);
}
function positionCopy(i){
 const center=(.35-.032*clamp((w/h-.52)/.22))*h;
 const sill=center+.38*w/Math.max(1.19,1.86*w/h);
 sections[i].style.setProperty('--copy-top',Math.round(sill+Math.min(.038*h,32))+'px');
}
function drawMarket(travel,s,project,descent){
 const reveal=ease(clamp((travel-600)/115));
 if(reveal<=0||descent===1){
  if(!market.hidden){
   market.hidden=true;
   if(!flying)selected=document.body.dataset.market;
  }
  marketStart=null;
  return false;
 }
 prepareMarket();
 market.hidden=false;
 if(!flying){
  if(marketStart===null)marketStart=s;
  const phase=fixed||low.matches?0:(s-marketStart)%16;
  const blend=ease(clamp((phase-7)/1))-ease(clamp((phase-15)/1));
  setCity(selected==='us'?1-blend:blend);
 }else setCity(+(selected==='us'));
 const column=mobile||w<=760;
 const settle=ease(clamp((travel-715)/505));
 const grow=fromHouse?1:zoom;
 const scale=column?mix(.98,1,grow):mix(.965,1,grow);
 const tx=column?0:-.1875*w*(1-settle);
 const ty=homeShift*(1-grow)*settle+(h/2-frameCenterY)*(1-settle)-descent*h*(mobile?.62:.87);
 const fullScale=column?Math.max(2.25,1.28*h/frameHeight):Math.max(2.45,h/w*3.45);
 market.style.maskImage=descent>0?'linear-gradient(#000 '+(100-descent*120)+'%, transparent '+(120-descent*120)+'%)':'none';
 market.style.setProperty('--scale',mix(fullScale,scale,settle));
 market.style.setProperty('--center-x',tx+'px');
 market.style.setProperty('--center-y',ty+'px');
 // The desk monitor opens out into the landscape. A solid clipping edge
 // prevents any double exposure, including when rendering drops frames.
 if(reveal<1){
  const [x,y,z]=rooms[0];
  const [cx,cy]=project(x+.36,y+.19,z);
  const [right,bottom]=project(x+.96,y-.14,z);
  const expand=1-reveal;
  const insets=[2*cy-bottom,w-right,h-bottom,2*cx-right].map(n=>n*expand+'px');
  const radius=(bottom-cy)*(.07+.6*reveal)*expand;
  market.style.clipPath='inset('+insets.join(' ')+' round '+radius+'px)';
 }else market.style.clipPath='none';
 return reveal===1&&descent===0;
}
// Travel as far as the frame, then let the page transition finish the move.
function draw(s){
 let prog=progress();
 if(renderer&&!ready)return;
 if(prog>.1)firstVisit=false;
 if(renderer&&prog>.03&&prog<3.9){
  for(let j=0;j<rooms.length;j++)if(Math.abs(prog-j-1)<.98)loadArt(j);
 }
 // Use the projection of the closest static frame for the window hit targets.
 let sx=1,sy=1;
 if(!renderer){
  prog=Math.round(prog);s=2.4;
  cam.aspect=posterRatio[poster];
  sx=Math.min(mobile?1.025:1.14,Math.max(1,cam.aspect*h/w));
  sy=Math.min(mobile?1.26:1.14,Math.max(1,w/h/cam.aspect));
  still.style.width=(sx*100)+'%';
  still.style.height=(sy*100)+'%';
 }
 if(low.matches)prog=Math.round(prog);
 if(target===0)prog=fromHouse?0:1;
 if(target>0&&prog>.5)prog=target+1;
 const i=Math.min(3,Math.floor(prog)),f=ease(clamp((prog-i-.19)/.62)),a=pose(i),b=pose(i+1);
 let state=a.map((v,k)=>mix(v,b[k],f));
 const cur=Math.round(prog),u=Math.abs(cur-prog),opacity=ease(clamp((.305-u)/.099)),inside=ease(clamp(Math.min(prog,4-prog)*1.45));
 // Follow the same camera path with native scroll and direct navigation.
 const travel=fromHouse?flight:1220*clamp((prog-.21)/.55);
 // Pan from the upper floor to the game without retracing the entry zoom.
 const descent=ease(clamp((prog-1.22)/.56));
 const between=descent>0&&prog<1.81&&target<0;
 const approach=descent===1?0:ease(clamp(travel/600));
 if(between){
 state=pose(2);state[7]+=(1-descent)*(mobile?.75:.87);
 }else if(approach>0&&descent===0){
 const [x,y,z,width,height]=rooms[0];
 // Fit both dimensions *inside* the opening, even on a tall phone.
 const d=1.17*Math.min(height,width/cam.aspect);
 const goal=[x+.36,y+.19,z+d,x+.36,y+.19,z,0,0];
 // Ease in projected size instead of spending most of the move far away.
 const dolly=1-(1-approach)/(1+2.25*approach);
 state=state.map((v,k)=>mix(v,goal[k],dolly));
 }else if(target>0){
 const dest=rooms[target],goal=[dest[0],dest[1],dest[2]+(mobile?.81:1.34)*dest[3]/cam.aspect,...dest.slice(0,3),0,0];
 state=state.map((v,k)=>mix(v,goal[k],zoom));
 }
 if((!low.matches&&!economy.value)||!renderer){
 state[0]+=Math.sin(s*.31)*.27*(1-inside)*(1-zoom)*(1-approach);
 state[1]+=Math.sin(s*.54)*.065*(1-inside)*(1-zoom)*(1-approach)
 }
 cam.position.set(...state.slice(0,3));cam.lookAt(...state.slice(3,6));cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]=state[6]*2;cam.projectionMatrix.elements[9]=state[7]*2;cam.updateMatrixWorld();
 const project=(x,y,z)=>{
  const v=new T.Vector3(x,y,z).project(cam);
  return [(1+v.x*sx)*w*.5,(1-v.y*sy)*h*.5];
 };
 clock.value=s;
 if(startTime===null)startTime=s;
 const elapsed=low.matches||prog>.08?3:fixed?s:firstVisit?s-startTime:3;
 const dawn=ease(clamp(elapsed/2.25));
 rise.value=ease(clamp((elapsed-.55)/1.48));
 lit.value=ease(clamp((elapsed-.2)/1.32));
 dusk.value=ease(clamp((prog-3.32)/.64));
 stage.style.setProperty('--dusk',dusk.value);
 stage.style.setProperty('--drop',h*((1-dawn)*.067+dusk.value*(mobile?.141:.234))+'px');
 stage.style.setProperty('--sunlight',.62+.38*dawn);
 if(!economy.value)stage.style.setProperty('--wind',Math.sin(s*.14)*17+'%');
 const upstairs=drawMarket(travel,s,project,descent);

 const controls=1-ease(clamp(zoom*2));
 stage.style.setProperty('--controls',controls);
 stage.classList.toggle('travelling',opacity<1);
 stage.classList.toggle('in-market',upstairs);
 document.body.classList.toggle('close-up',!flying&&((travel>350&&travel<1180)||(descent>0&&descent<.79)));
 document.querySelector('header').style.opacity=1-ease(clamp((zoom-.4)*2.2));
 if(active!==cur){
 active=cur;
 stage.setAttribute('data-scene',ids[cur]||'home');
 stops.forEach((e,j)=>j===cur?e.setAttribute('aria-current','step'):e.removeAttribute('aria-current'));
 $('.down').classList.toggle('up',cur===4);$('.down').setAttribute('aria-label',cur===4?'처음으로':'다음 장면');
 }
 sections.forEach((e,j)=>{e.style.visibility=j===cur&&opacity>0?'visible':'hidden';e.style.opacity=opacity*(1-ease(clamp(zoom*1.8)))});
 $('.portals').style.visibility=cur===0&&opacity>0?'visible':'hidden';$('.portals').style.opacity=opacity*(1-ease(clamp(zoom*1.8)));
 links.forEach((e,j)=>{
  const hit=windows[j];
  hit.hidden=!(cur===0&&opacity>0||j>0&&cur===j+1&&u<.27);
  if(hit.hidden)return;
  const [x,y,z,width,height]=rooms[j];
  const [cx,cy]=project(x+(j===0?-1.04:j===1?-.38:0),y,z);
  e.style.setProperty('--shift',(mobile?Math.max(144-cx,Math.min(0,w-144-cx)):0)+'px');
  e.style.left=cx+'px';e.style.top=cy+'px';
  {
   const [l,top]=project(x-width*.5,y+height*.5,z);
   const [right,bottom]=project(x+width*.5,y-height*.5,z);
   hit.style.setProperty('--left',l+'px');hit.style.setProperty('--top',top+'px');
   hit.style.setProperty('--width',(right-l)+'px');hit.style.setProperty('--height',(bottom-top)+'px');
  }
 });
 const [catX,catY]=project(-2.1,2.11,1.185);
 const [rightPaw,feet]=project(-.98,1.29,1.185);
 const width=Math.abs(rightPaw-catX),height=Math.abs(feet-catY);
 catButton.hidden=!renderer||low.matches||!(cur===0||cur===4)||opacity===0||flying;
 if(!catButton.hidden){
  Object.assign(catButton.style,{left:catX+'px',top:catY+'px',width:2*width+'px',height:2*height+'px'});
  const dx=mouseX-catX,dy=catY-height*.52-mouseY;
  const proximity=clamp(2-Math.hypot(dx,dy)/(width*1.85));
  gaze.value.lerp(new T.Vector2(Math.tanh(dx/width)*proximity,Math.tanh(dy/height)*proximity),.115);
  stretch.value=Math.sin(Math.PI*clamp((s-petTime)/.94))**2;
 }
 if(upstairs){if(!battle.paused)battle.pause();return}
 if(renderer){
 showBattle(Math.abs(prog-2)<.26&&!flying&&!menu.open);
 panes[1].material.uniforms.amount.value=screen*(1-zoom);
 panes.forEach((pane,j)=>{
 const glow=links[j].matches(':hover,:focus-visible,.over')&&cur===0?1:0;
 const hover=pane.material.uniforms.hover;
 hover.value=low.matches||fixed?glow:mix(hover.value,glow,.13);
 const show=between&&j===1?1:ease(clamp((.40-Math.abs(prog-j-1))/.135));
 const uniforms=pane.material.uniforms;
 const available=uniforms.art.value?.image?.width;
 uniforms.show.value=available?mix(show,target===j?1:0,ease(clamp((zoom-.23)/.38))):0;
 posts[j*2].visible=posts[j*2+1].visible=pane.material.uniforms.show.value<.94;posts[j*2].scale.x=posts[j*2+1].scale.x=.054*(1-pane.material.uniforms.show.value)+.00001;
 });
 const room=target>0?target:cur-1;
 const amount=cur>1&&cur<4?ease(clamp((.417-u)/.087)):0;
 if(between)renderView(1,1);
 else renderView(room,Math.max(amount,target>0?ease(clamp((zoom-.29)/.2)):0));
 }else{
  const img=frames[cur];
  if(still.firstChild!==img&&(!still.firstChild||img.naturalWidth))still.replaceChildren(img);
 }
}
// Measure uncapped frames. Exclude time spent hidden or looking at the menu.
let sample=0,count=0,previous=null,measured=false,lastDraw=-Infinity;
function measure(ms){
 if(previous!==null){sample+=ms-previous;count++}
 previous=ms;
 if(sample<2000)return;
 measured=true;
 if(count*1000>=40*sample)return;
 economy.value=1;
 document.body.classList.add('economy');
 for(const part of detail)part.visible=false;
 resize();
}
const matchPhone=matchMedia('(pointer:coarse) and (max-height: 600px)');
const paused=()=>document.hidden||!visible||menu.open;
let pausedAt=null,skippedTime=0;
function tick(ms){
 if(document.hidden||!visible)return;
 const running=!fixed&&!low.matches&&renderer&&ready&&!menu.open;
 if(running&&!measured)measure(ms);
 const idle=measured&&(mobile||matchPhone.matches)&&!flying&&ms-lastInput>650;
 if(dirty||(running&&(!idle||ms-lastDraw>=1000/30-.8))){
  dirty=false;lastDraw=ms;
  draw(fixed?time:low.matches?2:(ms-skippedTime)/1000)
 }
 if(running)schedule()
}
let queued=false;
function schedule(){
 if(queued||document.hidden||!visible)return;
 queued=true;
 requestAnimationFrame(ms=>{queued=false;tick(ms)})
}
function refresh(){dirty=true;schedule()}
function activity(){lastInput=performance.now();refresh()}
function checkVisibility(){
 previous=null;
 document.body.classList.toggle('paused',paused());
 if(paused()){
  if(pausedAt===null)pausedAt=performance.now();
  battle.pause();
 }else{
  if(pausedAt!==null)skippedTime+=performance.now()-pausedAt;
  pausedAt=null;
  refresh();
 }
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;checkVisibility()}).observe(stage);
document.addEventListener('visibilitychange',checkVisibility);
new MutationObserver(checkVisibility).observe(menu,{attributes:true,attributeFilter:['open']});
addEventListener('scroll',activity,{passive:true});
addEventListener('pointerdown',activity,{passive:true});
addEventListener('resize',activity);
addEventListener('pageshow',refresh);
initial.onError=()=>{
 if(!renderer)return;
 renderer.dispose();renderer=null;$('#scene').replaceChildren();
 document.body.classList.add('interactive');prepareFrames();refresh()
};
initial.onLoad=()=>{
 if(!renderer)return;
 ready=true;
 if(returnIndex>0&&Math.abs(progress()-returnIndex)<.05)pullBack(returnIndex-1);
 draw(fixed?time:low.matches?2:performance.now()/1000);
 still.classList.add('ready');
 document.body.classList.add('interactive');
 refresh()
};
if(!renderer)document.body.classList.add('interactive');
low.addEventListener('change',refresh);
schedule();
