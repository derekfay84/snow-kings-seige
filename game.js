'use strict';
const $ = id => document.getElementById(id);
const arena = $('arena'), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(53, 2, .1, 190);
const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
arena.prepend(renderer.domElement);
const vec = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const materials=new Map(), geometries=new Map();
function mesh(parent,geo,color,x,y,z,glow=false){
 const key=color+'_'+glow;
 if(!materials.has(key)) materials.set(key,glow?new THREE.MeshBasicMaterial({color}):new THREE.MeshStandardMaterial({color,flatShading:true,roughness:1}));
 const m=new THREE.Mesh(geo,materials.get(key));m.position.set(x,y,z);m.castShadow=!glow;m.receiveShadow=true;parent.add(m);return m;
}
function geom(key,create){if(!geometries.has(key))geometries.set(key,create());return geometries.get(key)}
function box(p,x,y,z,w,h,d,c,lit=false){const m=mesh(p,geom('box',()=>new THREE.BoxGeometry(1,1,1)),c,x,y,z,lit);m.scale.set(w,h,d);return m}
function oval(p,x,y,z,w,h,d,c,lit=false){
 const m=mesh(p,geom('sphere',()=>new THREE.SphereGeometry(1,12,8)),c,x,y,z,lit);m.scale.set(w,h,d);return m;
}
function glowBall(p,x,y,z,r,c){return oval(p,x,y,z,r,r,r,c,true)}
function cylinder(p,x,y,z,top,base,h,n,c,lit=false){
 return mesh(p,geom([top,base,h,n].join(),()=>new THREE.CylinderGeometry(top,base,h,n)),c,x,y,z,lit);
}
function group(p,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g}
let seed=1427;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const snow='#edf6ff',world=group(scene),extras=group(scene),obstacles=[];
scene.fog=new THREE.FogExp2(0xc3cfe3,.013);
const hemi=new THREE.HemisphereLight(0xfff2ed,0x9cb4d7,2.0);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffdeba,2.05);sun.position.set(-23,36,19);scene.add(sun);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-35,right:35,top:35,bottom:-35,near:.5,far:120});sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias=.035;sun.shadow.bias=-.00025;sun.target.position.set(0,0,-8);scene.add(sun.target);
const skyCanvas=document.createElement('canvas');skyCanvas.width=4;skyCanvas.height=512;const ctx=skyCanvas.getContext('2d');
scene.background=new THREE.CanvasTexture(skyCanvas);scene.background.colorSpace=THREE.SRGBColorSpace;
function paintSky(stops){const g=ctx.createLinearGradient(0,0,0,512);for(const [at,c] of stops)g.addColorStop(at,c);ctx.fillStyle=g;ctx.fillRect(0,0,4,512);scene.background.needsUpdate=true}

/* ---------- Shared scenery pieces ---------- */
function shadow(p,x,z,w,d,color='#abc1d8'){const s=cylinder(p,x,.012,z,1,1,.012,16,color);s.scale.set(w,1,d);s.castShadow=false;return s}
function ground(c){box(world,0,-.21,-15,240,.4,240,c)}
function mountain(x,z,w,h,c,cap='#dde9fa',sides=5){
 const m=cylinder(world,x,h/2-.4,z,0,w,h,sides,c);m.rotation.y=x;
 const top=cylinder(world,x,h*.82-.4,z,0,w*.36,h*.36,sides,cap);top.rotation.y=x;
}
function ring(n,radius,c,cap,wMin,wVar,hMin,hVar,sides=5){for(let i=0;i<n;i++){const a=i*2*Math.PI/n;mountain(Math.sin(a)*radius,Math.cos(a)*radius-12,wMin+rand()*wVar,hMin+rand()*hVar,c,cap,sides)}}
function pine(x,z,h,dark='#2e5e64',light='#386865'){
 const t=group(world,x,0,z);shadow(t,.3,.2,h*.21,h*.13);
 cylinder(t,0,h*.14,0,h*.038,h*.05,h*.28,6,'#60493f');
 for(let i=0;i<4;i++){
  const b=(.12+i*.2)*h,r=h*(.255-i*.049),high=h*(.47-i*.042);
  const green=cylinder(t,0,b+high/2,0,0,r,high,7,i%2?dark:light);green.rotation.y=i*.45;
  const cap=cylinder(t,0,b+high*.58,0,0,r*.95,high*.84,7,i%2?'#e8f3ff':'#dbeaf2');cap.rotation.y=i*.45;
 }
 return t;
}
function forest(n,keepOut,h0,hv,dark,light){for(let i=0;i<n;i++){const x=(rand()-.5)*136,z=rand()*105-72;if(!keepOut(x,z))pine(x,z,h0+rand()*hv,dark,light)}}
function solid(x,z,w,d,h){obstacles.push({x,z,w,d,h})}
function windowPane(p,x,y,z,w,h){
 box(p,x,y,z,w+.2,h+.2,.11,'#352e33');box(p,x,y,z+.07,w,h,.08,'#ffd081',true);
 box(p,x,y,z+.14,.085,h,.07,'#5d4036');box(p,x,y,z+.14,w,.085,.07,'#5d4036');box(p,x,y-h*.5,z+.12,w+.24,.12,.28,snow)
}
function cabin(x,z,w,h,d,col,angle){
 const g=group(world,x,0,z);g.rotation.y=angle;box(g,0,h/2,0,w,h,d,col);
 for(let i=.35;i<h;i+=.4)box(g,0,i,d/2+.007,w,.033,.025,'#58454a');
 for(const sx of [-1,1])box(g,sx*(w/2-.13),h/2,d/2+.04,.22,h,.14,'#503f41');
 const roofRise=w*.48,shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,roofRise);shape.closePath();
 mesh(g,new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}),col,0,h,-d/2);
 const sl=Math.atan2(roofRise,w/2);
 for(const side of [-1,1]){const roof=box(g,side*w*.26,h+roofRise*.48,0,w*.57/Math.cos(sl),.32,d+.9,'#443d45');roof.rotation.z=-sl*side;
 const frost=box(g,side*w*.26,h+roofRise*.48+.2,0,w*.58/Math.cos(sl),.24,d+.99,snow);frost.rotation.z=-sl*side}
 box(g,w*.25,h+roofRise*.86,-.6,.68,1.8,.72,'#8e625b');box(g,w*.25,h+roofRise*.86+.94,-.6,.85,.17,.86,snow);
 const front=d/2+.08;
 box(g,0,1.15,front,.98,2.3,.14,'#483c3e');windowPane(g,0,1.63,front+.12,.56,.62);box(g,.31,.91,front+.18,.09,.09,.09,'#ffc673',true);
 for(const side of [-1,1])windowPane(g,side*w*.32,1.75,front,1.05,1.27);
 windowPane(g,0,h+.48,front,.64,.66);
 const bulbs=['#ffd476','#ff7883','#77dfcd','#ffe1a1'];
 for(let i=0;i<16;i++){const xx=(i/15-.5)*(w+.52);const yy=h+roofRise-Math.abs(xx)*Math.tan(sl)-.05;oval(g,xx,yy,d/2+.48,.085,.12,.085,bulbs[i%4],true)}
 solid(x,z,w*.53,d*.54,h+roofRise);
}
function fence(x,z,n,ang){const g=group(world,x,0,z);g.rotation.y=ang;for(let i=0;i<n;i++){box(g,i*.48,.65,0,.23,1.26,.14,'#936e59');box(g,i*.48,1.28,0,.24,.09,.18,snow)}for(const y of [.4,.94])box(g,(n-1)*.24,y,.02,n*.48,.13,.12,'#795c4d');solid(x+Math.cos(ang)*(n-1)*.24,z-Math.sin(ang)*(n-1)*.24,Math.abs(Math.cos(ang))*n*.24+.14,Math.abs(Math.sin(ang))*n*.24+.14,1.3)}
function fort(x,z,n,angle,lo='#cbdde9',hi='#e6f1fa'){const g=group(world,x,0,z);g.rotation.y=angle;
 for(let row=0;row<2;row++)for(let i=0;i<n;i++){const b=box(g,(i-(n-1)/2)*1.02+(row?.17:0),.33+row*.59,0,.99,.58+rand()*.04,.86,row?hi:lo);b.rotation.y=rand()*.03;}
 for(let i=0;i<n;i+=2)box(g,(i-(n-1)/2)*1.02+.16,1.35,0,1,.27,.85,snow);
 solid(x,z,Math.abs(Math.cos(angle))*n*.51+.3,Math.abs(Math.sin(angle))*n*.51+.4,1.52);
}
function lamp(x,z,glass='#ffce75'){
 const g=group(world,x,0,z);cylinder(g,0,1.45,0,.07,.10,2.9,8,'#344552');cylinder(g,0,.19,0,.17,.25,.38,8,'#30414c');box(g,0,3,0,.48,.12,.48,'#35414a');box(g,0,3.36,0,.38,.59,.38,glass,true);
 for(const a of [-.2,.2])for(const b of [-.2,.2])box(g,a,3.35,b,.045,.64,.045,'#384550');
 cylinder(g,0,3.8,0,.07,.44,.35,4,'#394953').rotation.y=Math.PI/4;cylinder(g,0,3.91,0,0,.31,.24,4,snow).rotation.y=Math.PI/4;
 solid(x,z,.15,.15,3.4);
}
function ballPile(x,z){for(const [dx,dy,dz] of [[0,.2,0],[.35,.2,.06],[.16,.44,0],[-.25,.15,.24]])oval(world,x+dx,dy,z+dz,.23,.22,.225,snow)}
function mounds(n,spanX,spanZ,offZ,c,skip=()=>false){for(let i=0;i<n;i++){const x=(rand()-.5)*spanX,z=(rand()-.5)*spanZ+offZ;if(skip(x,z))continue;const m=oval(world,x,-.08,z,.25+rand()*.74,.14+rand()*.16,.23+rand()*.45,c);m.rotation.y=rand()*6}}
function bench(x,z,ang){const g=group(world,x,0,z);g.rotation.y=ang;box(g,0,.48,0,1.8,.09,.5,'#7a5236');box(g,0,.86,-.24,1.8,.36,.07,'#7a5236');for(const s of [-.75,.75])box(g,s,.24,0,.08,.48,.44,'#2d3540');box(g,0,.56,0,1.82,.07,.52,snow);solid(x,z,.9,.9,.95)}
function hedge(x,z,len,ang){const g=group(world,x,0,z);g.rotation.y=ang;box(g,0,.55,0,len,1.1,.9,'#365f4c');box(g,0,1.16,0,len+.08,.2,.98,snow);const c=Math.abs(Math.cos(ang)),s=Math.abs(Math.sin(ang));solid(x,z,c*len/2+s*.45,s*len/2+c*.45,1.25)}
function birch(x,z,h){const t=group(world,x,0,z);shadow(t,.2,.1,h*.1,h*.07);cylinder(t,0,h/2,0,.08,.13,h,6,'#ece8df');
 for(let i=0;i<6;i++)box(t,i%2?.08:-.08,h*(.1+i*.14),0,.04,.1,.15,'#3a3533');
 for(let i=0;i<5;i++){const b=group(t,0,h*(.5+i*.09),0);b.rotation.y=i*1.7;const br=box(b,.33,0,0,.7,.045,.045,'#d9d4ca');br.rotation.z=.6;oval(b,.61,.24,0,.15,.06,.1,snow)}
 oval(t,0,h+.04,0,.16,.09,.16,snow);solid(x,z,.17,.17,h)}
function rock(x,z,s,h=s,cover=true,c='#6f7683'){const r=mesh(world,geom('rock',()=>new THREE.DodecahedronGeometry(1,0)),c,x,h*.42,z);r.scale.set(s,h,s*.9);r.rotation.set(rand()*.4,rand()*6,rand()*.3);
 const top=mesh(world,geom('rock',()=>new THREE.DodecahedronGeometry(1,0)),snow,x,h*.88,z);top.scale.set(s*.78,h*.32,s*.72);top.rotation.y=r.rotation.y;if(cover)solid(x,z,s*.8,s*.75,h*1.15)}

/* ---------- Level 1: Frostwood Lane (sunset neighborhood) ---------- */
function buildLane(){
 ground('#ddebf8');ring(25,83,'#9eaec7','#dde9fa',11,16,10,14);
 forest(105,(x,z)=>!(Math.abs(x)>22||z< -40||z>22),3,7);
 cabin(-8.9,-5.6,5.7,3.25,5.2,'#9b534e',.16);cabin(10.7,-10,6,3.7,5,'#7c6251',-.20);cabin(-2.4,-22,5.5,3.5,5,'#527475',-.09);cabin(-14,-22,6.4,3.8,5,'#866a51',.28);cabin(9,-30,5.6,3.4,4.8,'#985958',-.15);cabin(21,4,6,3.6,5,'#8a705c',-.5);cabin(-18,12,5.6,3.9,5,'#686d79',.3);
 fence(-17,-1,17,.06);fence(9,-5,21,-.1);fence(-10,-17,10,0);fence(3,-23,10,0);fence(-18,6,12,1.57);
 for(const [x,z,h] of [[-11,.6,7],[7.8,-6.8,6.2],[16,-5,9],[-5,-13,6.4],[4,-21,8],[-18,-10,9],[15,-21,8],[-15,7,6.5],[16,8,7]])pine(x,z,h);
 fort(-4.2,1.3,4,.09);fort(5.1,-4,4,-.24);fort(-3.3,-12,3,-.13);fort(12,1.4,3,.77);fort(-10,-15,4,.4);
 lamp(-5.7,-2.6);lamp(6.6,-12);lamp(-6,-21);
 for(const [x,z] of [[-2.5,2],[4,-3.2],[-5,-11]])ballPile(x,z);
 mounds(72,47,53,-8,'#dceaf5',(x,z)=>Math.abs(x)<4&&z>1);
 for(let i=0;i<23;i++){const z=6-i*.73,x=Math.sin(z*.31)*.65+(i%2?.22:-.22);shadow(world,x,z,.12,.23,'#becfdf')}
}

/* ---------- Level 2: Glassbrook Pond (bright, open park) ---------- */
function gazebo(x,z){const g=group(world,x,0,z);cylinder(g,0,.15,0,3,3.1,.3,8,'#c9c2b8');
 for(let i=0;i<8;i++){const a=i*Math.PI/4,px=Math.sin(a)*2.65,pz=Math.cos(a)*2.65;cylinder(g,px,1.65,pz,.1,.13,2.7,6,'#f3eee6');solid(x+px,z+pz,.16,.16,3);
  if(i!==0){const b=Math.PI/4,mx=(Math.sin(a)+Math.sin(a-b))*1.3,mz=(Math.cos(a)+Math.cos(a-b))*1.3,rail=box(g,mx,.85,mz,2.0,.1,.1,'#f3eee6');rail.rotation.y=a-b/2+Math.PI/2}}
 const roof=cylinder(g,0,3.75,0,0,3.5,1.7,8,'#b84a4f');roof.rotation.y=0;const cap=cylinder(g,0,4.05,0,0,3,1.25,8,snow);cap.rotation.y=0;
 glowBall(g,0,4.75,0,.2,'#ffd98a');
}
function kiosk(x,z,ang,col,stripe){const g=group(world,x,0,z);g.rotation.y=ang;box(g,0,1.2,0,3,2.4,2.2,col);box(g,0,1.05,1.22,2.6,.12,.5,'#e9dccb');box(g,0,1.75,1.12,2.3,.9,.05,'#ffcf7a',true);
 for(let i=0;i<6;i++){const s=box(g,-1.25+i*.5,2.55,1.4,.5,.08,1.1,i%2?stripe:'#f6f1e6');s.rotation.x=.38}
 box(g,0,2.5,0,3.2,.2,2.4,'#4a3c3a');box(g,0,2.68,0,3.25,.16,2.45,snow);
 for(const s of [-.6,0,.6])cylinder(g,s,1.2,1.3,.09,.08,.22,8,'#f2efe8');
 solid(x,z,1.6,1.4,2.6)}
const POND={x:0,z:-12,rx:10.5,rz:7.2,island:{x:3.5,z:-13.5,r:1.6}};
function buildPond(){
 ground('#e7f1fa');ring(16,88,'#86a9bd','#e9f3fb',18,14,7,8,7);
 forest(70,(x,z)=>!(Math.abs(x)>24||z< -42||z>20),4,8,'#2d5a4c','#386b58');
 for(let i=0;i<30;i++){const x=(rand()-.5)*60,z=rand()*70-50;if(Math.abs(x)>15&&Math.abs(x)<26)birch(x,z,4+rand()*3)}
 // the frozen pond
 const ice=cylinder(world,POND.x,.025,POND.z,1,1,.05,40,'#a9dbec');ice.scale.set(POND.rx,1,POND.rz);ice.castShadow=false;
 const inner=cylinder(world,POND.x,.03,POND.z,1,1,.05,40,'#c3e8f4');inner.scale.set(POND.rx*.72,1,POND.rz*.62);inner.castShadow=false;
 for(let i=0;i<16;i++){const c=box(world,POND.x+(rand()-.5)*14,.06,POND.z+(rand()-.5)*8,1+rand()*2.4,.01,.04,'#7fbfd6');c.rotation.y=rand()*6;c.castShadow=false}
 for(let i=0;i<9;i++){const a=rand()*6,r=.4+rand()*.5;const sk=box(world,POND.x+Math.sin(a)*r*7,.065,POND.z+Math.cos(a)*r*5,2.2,.01,.03,'#e8f6fb');sk.rotation.y=a+1.2;sk.castShadow=false}
 for(let i=0;i<46;i++){const a=i/46*Math.PI*2;if(Math.abs(Math.sin(a*2.5))<.18)continue;oval(world,POND.x+Math.sin(a)*(POND.rx+.7),.02,POND.z+Math.cos(a)*(POND.rz+.7),.9+rand()*.5,.3,.7,'#f2f8fd').rotation.y=a}
 const isl=POND.island;oval(world,isl.x,-.05,isl.z,isl.r,.45,isl.r*.85,'#f0f6fc');birch(isl.x-.7,isl.z-.3,3.2);
 gazebo(-13,-27);kiosk(14,-3,-.9,'#3f7d8c','#e0584f');kiosk(-15,2,.85,'#7b4f86','#f0b24b');
 for(const [x,z,a] of [[-6,-3.4,0],[6,-3.4,0],[-12.5,-12,Math.PI/2],[12.5,-14,-Math.PI/2],[0,-21.5,Math.PI]])bench(x,z,a);
 hedge(-7,4,6,0);hedge(7,4,6,0);hedge(-17,-15,7,Math.PI/2);hedge(17,-20,7,Math.PI/2);hedge(-6,-31,8,0);hedge(8,-33,6,0);hedge(18,-30,5,.3);
 for(const [x,z] of [[-10,-2],[10,-2],[-11,-21],[11,-23],[0,-26]])lamp(x,z,'#fff1c2');
 fort(0,-35,4,0,'#cfe2ee','#e9f3fb');
 // shovelled paths
 for(let i=0;i<16;i++){const p=box(world,0,.005,9-i*.75,1.8,.01,.6,'#d2e2ef');p.castShadow=false}
 mounds(40,50,56,-12,'#e1edf7',(x,z)=>((x-POND.x)/(POND.rx+1.5))**2+((z-POND.z)/(POND.rz+1.5))**2<1);
}
function onIce(p){const isl=POND.island;if(Math.hypot(p.x-isl.x,p.z-isl.z)<isl.r)return false;return ((p.x-POND.x)/POND.rx)**2+((p.z-POND.z)/POND.rz)**2<1}

/* ---------- Level 3: Whiteout Ridge (windy mountain pass) ---------- */
function lodge(x,z,ang){const g=group(world,x,0,z);g.rotation.y=ang;const w=7.4,h=6.6,d=7;
 const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,h);shape.closePath();
 mesh(g,new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}),'#7a4a34',0,0,-d/2);
 const win=new THREE.Shape();win.moveTo(-w*.27,1.2);win.lineTo(w*.27,1.2);win.lineTo(0,h*.74);win.closePath();
 mesh(g,new THREE.ExtrudeGeometry(win,{depth:.05,bevelEnabled:false}),'#ffc978',0,0,d/2+.02,true);
 for(const yy of [2.4,3.6])box(g,0,yy,d/2+.1,w*.5,.09,.06,'#3b2620');box(g,0,2.6,d/2+.1,.09,3.4,.06,'#3b2620');
 const sl=Math.atan2(h,w/2),len=Math.hypot(w/2,h)+.5;
 for(const s of [-1,1]){const r=box(g,s*w*.26,h*.5,0,len,.3,d+.8,'#3c3436');r.rotation.z=-s*sl;const sn=box(g,s*w*.26+s*Math.sin(sl)*.22,h*.5+Math.cos(sl)*.22,0,len*.98,.22,d+.9,snow);sn.rotation.z=-s*sl}
 box(g,0,.4,d/2+1.2,w+1,.18,2.2,'#6b4a38');for(const s of [-1,1])box(g,s*(w/2+.4),.85,d/2+1.2,.12,.9,2.2,'#6b4a38');
 box(g,1.6,h*.62,-1.2,.8,3,.8,'#6e6a6a');box(g,1.6,h*.62+1.55,-1.2,.95,.18,.95,snow);
 solid(x,z,w*.5,d*.55,h)}
function pylon(x,z){const g=group(world,x,0,z);cylinder(g,0,4,0,.14,.22,8,6,'#5b6470');box(g,0,7.85,0,3.2,.18,.25,'#3e4652');for(const s of [-1.4,1.4])cylinder(g,s,7.65,0,.16,.16,.3,8,'#2a2f38');solid(x,z,.24,.24,8)}
function chair(x,y,z,c){const g=group(world,x,y,z);box(g,0,-.9,0,.06,1.8,.06,'#2a2f38');box(g,0,-1.85,0,1.2,.1,.6,c);box(g,0,-1.55,-.28,1.2,.55,.08,c);box(g,0,-1.78,0,1.22,.06,.62,snow)}
function logs(x,z,ang){const g=group(world,x,0,z);g.rotation.y=ang;[[3,.22],[2,.6],[1,.98]].forEach(([n,y])=>{for(let i=0;i<n;i++){const l=cylinder(g,(i-(n-1)/2)*.44,y,0,.22,.22,2.4,8,'#7b5639');l.rotation.x=Math.PI/2;
 for(const e of [-1.21,1.21]){const end=cylinder(g,(i-(n-1)/2)*.44,y,e,.19,.19,.02,8,'#caa47c');end.rotation.x=Math.PI/2}}});
 box(g,0,1.22,0,.5,.12,2.3,snow);const c=Math.abs(Math.cos(ang)),s=Math.abs(Math.sin(ang));solid(x,z,c*.72+s*1.2,s*.72+c*1.2,1.2)}
function trailSign(x,z,c){const g=group(world,x,0,z);cylinder(g,0,.9,0,.05,.05,1.8,6,'#5a4334');const d=box(g,0,1.75,.06,.42,.42,.05,c);d.rotation.z=Math.PI/4;box(g,0,2.08,0,.3,.06,.12,snow)}
function buildRidge(){
 ground('#e6ebf1');ring(30,62,'#58606e','#e8eef5',10,10,22,20,4);
 forest(160,(x,z)=>!(Math.abs(x)>13.5||z< -42||z>18),5,8,'#26443f','#2f5249');
 for(let z=14;z>-44;z-=3.2){for(const s of [-1,1]){const x=s*(12.6+rand()*3);rock(x,z,1.6+rand()*1.6,2+rand()*2.5,false,'#5f6672')}}
 for(const [x,z,s,h] of [[-3.5,-1,1.1,1.4],[5.5,-7,1.3,1.6],[-7,-13,1.2,1.3],[1,-15,1,1.2],[7,-21,1.4,1.7],[-5,-25,1.3,1.5],[2,-30,1.1,1.3],[-9,-33,1.2,1.4]])rock(x,z,s,h);
 for(const [x,z,a] of [[2,-3.5,.2],[-1,-9,-.3],[-9.5,-6,1.3],[4.5,-16,.1],[-2.5,-20.5,-.2],[9,-25,1.5],[-1,-28,.4]])logs(x,z,a);
 lodge(-4.5,-38,0);
 for(let z=12;z>-44;z-=11)pylon(9,z);
 for(const s of [-1.4,1.4]){const c=box(world,9+s,7.6,-15,.05,.05,58,'#222831');c.castShadow=false}
 for(let z=8,i=0;z>-40;z-=5.5,i++)chair(9+(i%2?1.4:-1.4),7.6,z,i%3?'#c9433f':'#3f6fc9');
 trailSign(-2,6,'#1d1f24');trailSign(3,-12,'#2f7d4a');trailSign(-8,-22,'#2a59b8');
 for(let i=0;i<24;i++){const x=(rand()-.5)*22,z=rand()*52-40;const d=oval(world,x,-.1,z,1.2+rand()*1.8,.35+rand()*.35,.8+rand()*1.2,'#eef3f8');d.rotation.y=rand()*6}
 for(let i=0;i<28;i++){const z=8-i*1.6,x=Math.sin(z*.2)*2.4;const t=box(world,x,.006,z,.35,.01,1.2,'#d5dde7');t.rotation.y=Math.cos(z*.2)*.5;t.castShadow=false}
}

/* ---------- Level 4: Lanternfall Market (night) ---------- */
function townhouse(x,z,w,h,d,col,ang){const g=group(world,x,0,z);g.rotation.y=ang;box(g,0,h/2,0,w,h,d,col);box(g,0,h+.15,0,w+.3,.3,d+.3,'#2c2a33');box(g,0,h+.38,0,w+.2,.2,d+.2,snow);
 for(let fy=1.6;fy<h-.7;fy+=2.2)for(let fx=-w/2+1.1;fx<w/2-.6;fx+=1.7){if(fy<2&&Math.abs(fx)<.9)continue;const lit=rand()<.68;box(g,fx,fy,d/2+.03,.8,1.1,.06,lit?(rand()<.5?'#ffcc78':'#ffb36b'):'#1b2335',lit);box(g,fx,fy-.6,d/2+.12,1,.1,.22,snow)}
 box(g,0,1.1,d/2+.05,1,2.2,.1,'#3b2a2a');glowBall(g,.6,2.5,d/2+.25,.12,'#ffe2a0');solid(x,z,w*.55,d*.55,h)}
function stall(x,z,ang,a,b,goods){const g=group(world,x,0,z);g.rotation.y=ang;box(g,0,.5,.1,2.6,1,1.1,'#5a3b2e');box(g,0,1.03,.1,2.7,.08,1.25,'#7d5a42');
 for(const sx of [-1.25,1.25])for(const sz of [-.55,.65])box(g,sx,1.35,sz,.1,2.7,.1,'#4a3328');
 for(let i=0;i<6;i++){const s=box(g,-1.25+i*.5,2.75,.2,.5,.08,1.8,i%2?a:b);s.rotation.x=.25}box(g,0,2.98,-.05,2.8,.12,1.6,snow);
 for(let i=0;i<5;i++)glowBall(g,-1+i*.5,1.2,.35,.13,goods[i%goods.length]);
 for(const sx of [-1,0,1])glowBall(g,sx,2.35,.95,.1,'#ffd27a');solid(x,z,1.45,1.45,2.8)}
function crate(x,z,s=1){box(world,x,s/2,z,s,s,s,'#8a6a48').rotation.y=rand();box(world,x,s+.06,z,s*.9,.12,s*.9,snow);solid(x,z,s*.6,s*.6,s)}
function stringLights(a,b,h=3.4){for(const [x,z] of [a,b]){cylinder(world,x,h/2,z,.06,.08,h,6,'#2a2f38');glowBall(world,x,h+.05,z,.1,'#ffe1a1')}
 const cols=['#ffd476','#ff7883','#77dfcd','#a9b8ff'];for(let i=1;i<16;i++){const t=i/16;glowBall(world,a[0]+(b[0]-a[0])*t,h-.1-Math.sin(t*Math.PI)*.7,a[1]+(b[1]-a[1])*t,.09,cols[i%4])}}
function bigTree(x,z){const h=12;pine(x,z,h,'#1f4a3f','#285a4c');const cols=['#ff5b6e','#ffd166','#7ee0ff','#c39bff','#ffffff'];
 for(let i=0;i<60;i++){const y=h*(.18+rand()*.7),r=h*.27*(1-(y/h))+.25,a=rand()*Math.PI*2;glowBall(world,x+Math.sin(a)*r,y,z+Math.cos(a)*r,.13,cols[i%5])}
 const star=box(world,x,h+.35,z,.55,.55,.12,'#fff1a8',true);star.rotation.z=Math.PI/4;box(world,x,h+.35,z,.4,.4,.13,'#fff6c9',true);
 solid(x,z,1.5,1.5,h)}
const STAR_COUNT=500,starPos=new Float32Array(STAR_COUNT*3);
for(let i=0;i<STAR_COUNT;i++){const a=Math.random()*Math.PI*2,e=.08+Math.random()*1.3,r=165;starPos.set([Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r-12],i*3)}
function buildMarket(){
 ground('#dfe8f5');ring(22,80,'#2b3550','#9fb2d4',12,12,9,10);
 forest(60,(x,z)=>!(Math.abs(x)>26||z< -46||z>20),4,7,'#1f3c3c','#264845');
 const stars=new THREE.BufferGeometry();stars.setAttribute('position',new THREE.BufferAttribute(starPos,3));
 extras.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,fog:false})));
 const moon=new THREE.Mesh(new THREE.SphereGeometry(5,24,16),new THREE.MeshBasicMaterial({color:0xf4f1dc,fog:false}));moon.position.set(-70,62,-110);extras.add(moon);
 townhouse(-19,-6,6,7,5,'#5b3d4f',Math.PI/2);townhouse(-19,-14,6,8.5,5,'#3c4f6b',Math.PI/2);townhouse(-19,-23,7,6.5,5,'#6a4b3a',Math.PI/2);townhouse(-19,-32,6,7.5,5,'#3f5d55',Math.PI/2);
 townhouse(19,-5,6,8,5,'#47506e',-Math.PI/2);townhouse(19,-13,7,6.5,5,'#734446',-Math.PI/2);townhouse(19,-22,6,9,5,'#4b5f4a',-Math.PI/2);townhouse(19,-31,7,7,5,'#5c4a6e',-Math.PI/2);
 townhouse(-8,-43,9,8,5,'#3f4560',0);townhouse(5,-43,8,9.5,5,'#5e3f48',0);
 bigTree(0,-20);
 stall(-7,-4,Math.PI/2,'#d9434f','#f4efe6',['#ffcf7a','#ff8f6b']);stall(7,-4,-Math.PI/2,'#2f8f7a','#f4efe6',['#a8f0ff','#ffe39a']);
 stall(-7,-12,Math.PI/2,'#e0a43c','#4a2f2a',['#ff8f6b','#ffe39a']);stall(7,-12,-Math.PI/2,'#7a4fb0','#f4efe6',['#ffb3e0','#a8f0ff']);
 stall(-9,-29,.5,'#2f6fb3','#f4efe6',['#ffe39a']);stall(9,-29,-.5,'#d9434f','#2f2a33',['#a8f0ff','#ffcf7a']);
 stringLights([-4.5,-1],[4.5,-1]);stringLights([-4.5,-9],[4.5,-9]);stringLights([-4.5,-16],[4.5,-16]);stringLights([-13,-25],[13,-25],3.8);
 for(const [x,z,s] of [[-2.5,-6,1],[3,-10.5,.9],[-11,-19,1.1],[11.5,-17,1],[-3.5,-26,.9],[4.5,-33,1],[-12,-36,1]])crate(x,z,s);
 fort(-5,3,4,.15,'#c9d6e8','#e2eaf6');fort(-6,-35,3,.3,'#c9d6e8','#e2eaf6');
 for(const [x,z] of [[-14,1],[14,1],[-14,-18],[14,-27]])lamp(x,z,'#ffbf6b');
 for(const [x,z] of [[-6,-8],[6,-8],[0,-30],[-12,-14]]){const l=new THREE.PointLight(0xffb66b,28,15,1.6);l.position.set(x,3,z);extras.add(l)}
 mounds(36,34,50,-14,'#e3ebf6',(x,z)=>Math.abs(x)<5&&z>-18);
}

/* ---------- Level definitions ---------- */
const LEVELS=[
 {name:'Frostwood Lane',tag:'Clear the neighborhood of evil snowmen.',build:buildLane,
  intro:'Knock out the guards first, then the snowmen.',
  sky:[[0,'#6899cf'],[.22,'#adc9e3'],[.39,'#e6cbd5'],[.52,'#ffdecb']],fog:[0xc3cfe3,.013],
  hemi:[0xfff2ed,0x9cb4d7,2.0],sun:[0xffdeba,2.05,[-23,36,19]],exposure:1,
  flakes:{n:620,fall:.82,drift:.17,size:.043,opacity:.82},
  bounds:{x:20,z0:-37,z1:18},start:[0,7.5,0],shotSpeed:11,snowCd:5,guardCd:3.5,
  vision:{cos:.4,range:14,duck:7,hear:4,noise:14},
  snowmen:[[1.1,-3.1],[7,-16],[-8,-11.8],[2,-28],[-12,5]],
  guards:[{x:-4.6,z:-3.8,coat:'#477b9e',hat:'#497d98'},{x:4,z:-9.4,coat:'#60885e',hat:'#835a84'}]},
 {name:'Glassbrook Pond',ice:true,tag:'Wide open ice. Nowhere to hide.',build:buildPond,
  intro:'The pond is slippery, and you cannot pack snow on ice.',
  sky:[[0,'#2f6fc4'],[.28,'#7fb6ea'],[.5,'#d6ebfb']],fog:[0xd3e6f6,.008],
  hemi:[0xf4fbff,0xa6c6e6,2.3],sun:[0xfffaf0,2.7,[12,48,24]],exposure:1,
  flakes:{n:150,fall:.35,drift:.1,size:.05,opacity:.9},
  bounds:{x:21,z0:-38,z1:16},start:[0,10,0],shotSpeed:12,snowCd:4.5,guardCd:3,
  vision:{cos:.35,range:16,duck:8,hear:4.5,noise:15},
  snowmen:[[3.5,-13.5],[-13,-27],[14,-7.5],[-15.5,-4],[9,-30],[-1,-37.5]],
  guards:[{x:0,z:-1,coat:'#c65d7b',hat:'#5f3c6e',patrol:{circle:[0,-12,13,.16,0]}},
   {x:0,z:-25,coat:'#e0a43c',hat:'#3c5e8a',patrol:{circle:[0,-12,13,.16,Math.PI]}},
   {x:-13,z:-12,coat:'#4b9a8a',hat:'#a8423f',patrol:{circle:[0,-12,15.5,-.12,1.6]}}]},
 {name:'Whiteout Ridge',tag:'A blizzard on the pass. Mind the wind.',build:buildRidge,
  intro:'Wind pushes your throws sideways. Guards here will rush you.',
  sky:[[0,'#9aa6b5'],[.4,'#c9d1db'],[.6,'#e4e9ef']],fog:[0xdde3ea,.04],
  hemi:[0xf2f5fa,0xaab5c4,2.1],sun:[0xe9eef6,1.2,[-10,40,30]],exposure:1,
  flakes:{n:1700,fall:3.4,drift:0,size:.06,opacity:.9},wind:3.4,
  bounds:{x:11.5,z0:-36,z1:13},start:[0,10,0],shotSpeed:13,snowCd:4,guardCd:2.8,
  vision:{cos:.4,range:10,duck:5,hear:3.5,noise:11},
  snowmen:[[-4,-5],[6,-11],[-9,-17],[3,-22.5],[-1.5,-32.5],[8.5,-30]],snowStyle:{hat:'#2a59b8',band:'#f0b24b',scarf:'#2f7d4a',goggles:true},
  guards:[{x:-2,z:-11,coat:'#e45a2e',hat:'#222831',chase:true},{x:5,z:-18,coat:'#3a9ad9',hat:'#f2c14e',chase:true},{x:-6,z:-27,coat:'#7c5cc4',hat:'#e45a2e',chase:true}]},
 {name:'Lanternfall Market',tag:'Night market. Stay out of the flashlights.',build:buildMarket,
  intro:'Guards carry flashlights. Big Frosty by the tree takes 3 hits.',
  sky:[[0,'#04081a'],[.35,'#101a3a'],[.55,'#28305a']],fog:[0x141c36,.022],
  hemi:[0x7086c8,0x1b2340,.75],sun:[0xa8bcff,1.15,[-30,40,-20]],exposure:1,
  flakes:{n:380,fall:.6,drift:.12,size:.045,opacity:.8},
  bounds:{x:15,z0:-38,z1:12},start:[0,9,0],shotSpeed:13,snowCd:4,guardCd:2.6,
  vision:{cos:.8,range:15,duck:10,hear:2.6,noise:9},flashlights:true,
  snowmen:[[-3.2,-5],[4,-13.5],[-11,-21],[11,-20],[-5,-31.5],[6,-33]],boss:[0,-27.5],
  snowStyle:{hat:'#1e1b2b',band:'#ffcf5a',scarf:'#7a4fb0'},
  guards:[{x:-3,z:-2,coat:'#3a4a7a',hat:'#b8434f',patrol:{path:[[-3,-2],[-3,-15]]}},{x:3,z:-15,coat:'#2f6a5a',hat:'#e0a43c',patrol:{path:[[3,-15],[3,-2]]}},
   {x:-12,z:-23,coat:'#6a3f6b',hat:'#5fb0c9',patrol:{path:[[-12,-23],[12,-23]]}},{x:9,z:-36,coat:'#7a4a3a',hat:'#4f7bd0',patrol:{path:[[9,-36],[-9,-36]]}}]}
];

/* ---------- Level 5: Sledhill Run (sledders race across the lanes) ---------- */
const SLED_LANES=[0,-11,-22];
function buildSled(){
 ground('#eef2f7');ring(20,80,'#a3a9c9','#f6efe8',16,14,12,12);
 forest(90,(x,z)=>!(Math.abs(x)>23||z< -42||z>18),3,7,'#2f5a52','#3b6b5e');
 for(const z of SLED_LANES){const t=box(world,0,.006,z,48,.012,2.4,'#cbd8e6');t.castShadow=false;
  for(const s of [-1,1]){cylinder(world,s*21,1.3,z-1.4,.05,.05,2.6,6,'#3a3f48');const fl=box(world,s*21+s*.35,2.3,z-1.4,.7,.45,.04,'#e64a3c');fl.rotation.y=0;cylinder(world,s*21,1.3,z+1.4,.05,.05,2.6,6,'#3a3f48');box(world,s*21+s*.35,2.3,z+1.4,.7,.45,.04,'#f2c14e')}
  for(let x=-18;x<=18;x+=6)for(const dz of [-1.5,1.5]){const m=oval(world,x+(dz>0?3:0),.08,z+dz,.5,.18,.25,'#f6f9fc');m.castShadow=false}}
 cabin(-14,-33,5.6,3.4,4.8,'#b8603e',.2);cabin(13,8,5,3.2,4.6,'#4f6f8f',-.4);
 for(let z=12;z>-40;z-=8)pylon(-19.5,z);
 for(const [x,z,n,a] of [[-6,-5.5,3,0],[7,-5,4,.1],[-10,-16,3,-.2],[4,-16.5,3,0],[12,-27,3,.3],[-2,-28,4,0],[-4,5,3,0]])fort(x,z,n,a,'#d5e0ec','#eef4fa');
 for(const [x,z] of [[16,-6],[-16,-17],[17,-15],[-17,-5],[9,-34]])pine(x,z,5+rand()*3);
 for(const [x,z] of [[2,-8],[-14,-26],[15,-30]])ballPile(x,z);
 mounds(40,44,52,-12,'#e6edf5',(x,z)=>SLED_LANES.some(l=>Math.abs(z-l)<2));
}
function setupSled(){SLED_LANES.forEach((z,i)=>{for(const dir of i%2?[-1,1]:[1]){
 const k=kid(hz,['#3a7bd5','#e45a2e','#2f8f7a','#7c5cc4'][(i+dir+2)%4],'#f2c14e','#ecbc70');k.body.position.set(0,-.35,0);k.legs.forEach(l=>l.rotation.x=-1.3);
 box(k.g,0,.16,0,.95,.16,2.1,'#d9434f');const lip=box(k.g,0,.36,-1.05,.95,.16,.36,'#d9434f');lip.rotation.x=.7;k.g.rotation.y=-dir*Math.PI/2;
 const h={k,z:z+(dir>0?-.55:.55),dir,t:-(2+i*2.2+(dir<0?4:0)),warned:false,update(dt,p){this.t+=dt;const x=-this.dir*27+this.dir*this.t*12;
  k.g.visible=this.t>0;k.g.position.set(this.t>0?x:-this.dir*27,0,this.z);
  if(this.t>-1.4&&!this.warned){this.warned=true;if(Math.abs(p.z-this.z)<6)notify(this.dir>0?'Sled coming from the left!':'Sled coming from the right!',1.4);if(Math.abs(p.z-this.z)<14)sfx('throw',.8)}
  if(this.t>0&&Math.abs(x-p.x)<1.1&&Math.abs(this.z-p.z)<1.1&&damage('Run over by a sled!')){walk(player.g,0,p.z>this.z?1.6:-1.6);burst(p.clone().add(vec(0,.5,0)),14)}
  if(this.t*12>54){this.t=-(4+rand()*3);this.warned=false}}};hazards.push(h)}})}
LEVELS.push(
 {name:'Sledhill Run',tag:'Mind the sled lanes. They do not stop.',build:buildSled,setup:setupSled,par:130,
  intro:'Sledders race across the red-flag lanes. Cross when it is clear.',
  sky:[[0,'#4f86d0'],[.3,'#a7c9ee'],[.52,'#fde0b4']],fog:[0xe7e4e6,.011],
  hemi:[0xfff3e4,0xa9bcd6,2.1],sun:[0xffd7a8,2.3,[30,30,10]],
  flakes:{n:200,fall:.5,drift:.25,size:.045,opacity:.85},
  bounds:{x:20,z0:-37,z1:13},start:[0,10,0],shotSpeed:13,snowCd:4,guardCd:2.8,
  vision:{cos:.45,range:15,duck:8,hear:4,noise:14},
  snowmen:[[-8,-7.5],[9,-7.5],[-3,-18],[12,-18.5],[-12,-29.5],[4,-31]],snowStyle:{hat:'#d9434f',band:'#f2c14e',scarf:'#3a7bd5'},
  guards:[{x:-6,z:-8,coat:'#2f8f7a',hat:'#e45a2e',patrol:{path:[[-15,-8],[3,-8]]}},{x:6,z:-19,coat:'#7c5cc4',hat:'#f2c14e',patrol:{path:[[15,-19.5],[-6,-19.5]]}},{x:0,z:-30,coat:'#e45a2e',hat:'#222831',chase:true}]});

/* ---------- Level 6: Harbor Ice (thin ice + lighthouse sweep) ---------- */
const THIN=[[-5,-6,1.7],[4,-9,1.5],[-9,-15,1.8],[7,-17,1.6],[0,-21,2],[-6,-27,1.6],[9,-27,1.5],[2,-32,1.7]],LIGHTHOUSE=[16,-38];
function dock(x,z,len){box(world,x,.35,z-len/2,2.6,.18,len,'#6b4e3a');for(let i=0;i<len;i+=1.1)box(world,x,.46,z-i-.4,2.62,.02,.08,'#4a3426');for(let i=0;i<=len;i+=3)for(const s of [-1.35,1.35]){cylinder(world,x+s,.45,z-i,.13,.13,1.1,6,'#4a3426');oval(world,x+s,1.03,z-i,.16,.08,.16,snow)}}
function boat(x,z,ang,c){const g=group(world,x,0,z);g.rotation.y=ang;const h=box(g,0,.55,0,2.2,1.1,5,c);box(g,0,1.12,0,2.3,.1,5.1,'#efe9de');const bow=box(g,0,.55,-2.7,1.55,1.08,1.55,c);bow.rotation.y=Math.PI/4;box(g,0,1.6,.8,1.5,1,1.7,'#e9e4da');box(g,0,1.62,1.66,1.1,.45,.04,'#ffd081',true);box(g,0,2.15,.8,1.7,.12,1.9,snow);cylinder(g,0,3,-.6,.06,.06,4,6,'#5a4334');const c2=Math.abs(Math.cos(ang)),s2=Math.abs(Math.sin(ang));solid(x,z,c2*1.2+s2*2.8,s2*1.2+c2*2.8,2.1)}
function fishHut(x,z,c){box(world,x,.9,z,1.8,1.8,1.8,c);const r=box(world,x,1.95,z,2.1,.25,2.1,snow);box(world,x,.9,z+.92,.5,1,.04,'#ffcf7a',true);cylinder(world,x+.6,2.3,z-.5,.08,.08,.6,6,'#555');solid(x,z,1,1,1.9)}
function buildHarbor(){
 ground('#e4ebf3');ring(22,82,'#3f3a5c','#d9c7d9',12,14,8,10);
 const ice=box(world,0,.006,-24,60,.012,52,'#b4d3e3');ice.castShadow=false;
 for(let i=0;i<40;i++){const c=box(world,(rand()-.5)*44,.014,-2-rand()*44,1+rand()*3,.01,.04,'#98bfd4');c.rotation.y=rand()*6;c.castShadow=false}
 for(let i=0;i<30;i++){const x=-24+i*1.65;oval(world,x,.02,2.4+Math.sin(i)*.4,1.1,.4,.8,'#f2f6fa')}
 forest(50,(x,z)=>!(z>8&&Math.abs(x)<40),4,6,'#2a4a4a','#335656');
 for(const [x,c] of [[-16,'#8a4a3e'],[-9,'#3f5f7a'],[9,'#6e5a3e'],[16,'#4a6a5a']])cabin(x,12,5,3.2,4.4,c,Math.PI);
 dock(-14,2,22);dock(12,2,16);
 boat(-10,-20,.3,'#b8433b');boat(14,-22,-.5,'#2f5f8a');boat(-16,-33,1.2,'#e0a43c');
 fishHut(-3,-13,'#d9434f');fishHut(5,-24,'#2f8f7a');fishHut(-11,-9,'#f0b24b');fishHut(10,-11,'#7a4fb0');fishHut(-2,-35,'#3a7bd5');
 for(const [x,z,s] of [[-4,-3,1],[4,-3.5,.9],[-13,-25,1],[1,-28,1.1],[12,-33,1]])crate(x,z,s);
 const [lx,lz]=LIGHTHOUSE;for(let i=0;i<6;i++)cylinder(world,lx,.75+i*1.5,lz,1.3-i*.12-.12,1.3-i*.12,1.5,10,i%2?'#f2efe8':'#c9433f');
 cylinder(world,lx,9.6,lz,.75,.75,1.2,10,'#2a2f38');cylinder(world,lx,9.6,lz,.6,.6,1,10,'#fff3c4',true);cylinder(world,lx,10.6,lz,0,1,.9,10,'#c9433f');solid(lx,lz,1.3,1.3,10);
 for(const [x,z] of [[-14,-20],[12,-12]])lamp(x,z,'#ffbf6b');
}
const thinMat=new THREE.MeshBasicMaterial({color:0x4f86ab,transparent:true,opacity:.85,depthWrite:false}),waterMat=new THREE.MeshBasicMaterial({color:0x183a55}),crackMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false});
const lastSafe=vec();
function setupHarbor(){
 lastSafe.copy(player.g.position);
 for(const [x,z,r] of THIN){const disc=new THREE.Mesh(new THREE.CircleGeometry(r,24),thinMat);disc.rotation.x=-Math.PI/2;disc.position.set(x,.02,z);hz.add(disc);
  const cm=crackMat.clone(),cr=group(hz,x,.03,z);for(let i=0;i<7;i++){const l=new THREE.Mesh(geom('box',()=>new THREE.BoxGeometry(1,1,1)),cm);l.scale.set(r*.9,.01,.05);l.rotation.y=i*.9+rand();l.position.set(Math.cos(i*.9)*r*.3,0,-Math.sin(i*.9)*r*.3);cr.add(l)}
  hazards.push({x,z,r,t:0,open:0,update(dt,p){const on=Math.hypot(p.x-x,p.z-z)<r-.2;
   if(this.open>0){this.open-=dt;disc.material=waterMat;cm.opacity=0;if(on)this.fall(p);if(this.open<=0){disc.material=thinMat;this.t=0}return}
   if(on){if(this.t===0)sfx('crack');this.t+=dt;cm.opacity=Math.min(1,this.t*1.4);if(this.t>.85){this.open=8;sfx('splash');burst(vec(x,.2,z),18);this.fall(p)}}
   else{this.t=Math.max(0,this.t-dt*.5);cm.opacity=Math.min(1,this.t*1.4)}},
   fall(p){if(damage('Splash! The ice broke.')||true){const d=vec(lastSafe.x-x,0,lastSafe.z-z);if(d.length()<r+.6)d.normalize().multiplyScalar(r+.8);player.g.position.set(x+d.x,0,z+d.z);pvel.set(0,0,0)}}})}
 const [lx,lz]=LIGHTHOUSE,beam=group(hz,lx,9.6,lz),cone=new THREE.Mesh(new THREE.CylinderGeometry(3.2,.3,44,16,1,true),beamMat);cone.rotation.x=Math.PI/2+.12;cone.position.z=22;beam.add(cone);
 hazards.push({cool:0,update(dt,p){beam.rotation.y=clock*.45;this.cool-=dt;
  if(!THIN.some(([x,z,r])=>Math.hypot(p.x-x,p.z-z)<r))lastSafe.copy(p);
  const a=Math.atan2(p.x-lx,p.z-lz),T=Math.PI*2,diff=Math.abs(((a-beam.rotation.y)%T+T*1.5)%T-Math.PI);
  if(diff<.1&&!duck&&this.cool<=0&&clearSight(vec(lx,1.6,lz).lerp(p,.08),p.clone().add(vec(0,1.3,0)))){this.cool=4;notify('The lighthouse lit you up!');sfx('sus');for(const e of enemies)if(e.alive&&!e.snow&&!e.kind)e.sus=Math.max(e.sus,.9)}}});
}
LEVELS.push(
 {name:'Harbor Ice',tag:'Dusk on the frozen harbor. Watch your step.',build:buildHarbor,setup:setupHarbor,par:140,
  intro:'Dark patches are thin ice and break if you linger. Duck when the lighthouse beam sweeps by.',
  sky:[[0,'#2b2550'],[.3,'#6b4a7a'],[.46,'#e0846a'],[.56,'#ffc58a']],fog:[0x8f7a95,.017],
  hemi:[0xffd9c4,0x5a5a8a,1.5],sun:[0xff9e6b,1.7,[-35,14,-30]],
  flakes:{n:260,fall:.55,drift:-.2,size:.045,opacity:.8},
  bounds:{x:20,z0:-40,z1:9},start:[0,7,0],shotSpeed:14,snowCd:3.8,guardCd:2.6,
  vision:{cos:.5,range:15,duck:8,hear:3.5,noise:12},
  snowmen:[[-14,-17.5],[12,-12.5],[-3,-15.5],[5,-26.5],[-16,-29],[14,-27],[-2,-37.5]],snowStyle:{hat:'#183a55',band:'#ff9e6b',scarf:'#c9433f'},
  guards:[{x:-14,z:-2,coat:'#3f5f7a',hat:'#ff9e6b',patrol:{path:[[-14,-2],[-14,-18]]}},{x:12,z:-2,coat:'#8a4a3e',hat:'#3a7bd5',patrol:{path:[[12,-2],[12,-13]]}},{x:-8,z:-31,coat:'#2f8f7a',hat:'#f2c14e',patrol:{path:[[-8,-31],[8,-31]]}},{x:3,z:-14,coat:'#7a4fb0',hat:'#e0a43c',chase:true}]});

/* ---------- Level 7: Bastion Hill (snow catapults) ---------- */
function tower(x,z){for(let i=0;i<4;i++)cylinder(world,x,.45+i*.9,z,1.5,1.55,.88,10,i%2?'#e3edf6':'#cfdeeb');for(let i=0;i<8;i++){const a=i*Math.PI/4;box(world,x+Math.sin(a)*1.25,3.95,z+Math.cos(a)*1.25,.55,.5,.55,snow)}const f=box(world,x,5,z,.06,2,.06,'#3a3f48');box(world,x+.4,5.6,z,.8,.5,.04,'#2a59b8');solid(x,z,1.5,1.5,4)}
function buildBastion(){
 ground('#e6ecf2');ring(24,80,'#7d8ba0','#eef3f8',12,14,10,12);
 forest(90,(x,z)=>!(Math.abs(x)>22||z< -44||z>18),4,7,'#2c4f4f','#365d5a');
 fort(-9.3,-14,13,0);fort(9.3,-14,13,0);fort(-16,-24,19,Math.PI/2);fort(16,-24,19,Math.PI/2);fort(0,-34,30,0);
 fort(-5,-26,5,0);fort(6,-27,4,.2);
 tower(-16,-14);tower(16,-14);tower(-16,-34);tower(16,-34);
 for(const s of [-1,1]){box(world,s*2.6,1.6,-14,.7,3.2,1.2,'#cfdeeb');box(world,s*2.6,3.3,-14,.9,.25,1.4,snow)}
 box(world,0,3.1,-14,5.9,.5,1.2,'#d8e4ef');
 for(const [x,z,n,a] of [[-7,-4,3,.15],[6,-6,4,-.1],[-12,0,3,0],[12,-1,3,.3],[0,2,3,0]])fort(x,z,n,a);
 for(const [x,z] of [[-3,-5],[9,-9],[-10,-8]])ballPile(x,z);
 mounds(40,46,50,-10,'#dfe8f1');
}
const shellMat=new THREE.MeshStandardMaterial({color:0xf4f8ff,roughness:1,flatShading:true}),warnMat=new THREE.MeshBasicMaterial({color:0xff4d5e,transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide});
function catapult(x,z){
 const g=group(scene,x,0,z);box(g,0,.35,0,1.4,.3,2,'#6b4a38');for(const s of [-.6,.6]){box(g,s,.9,.2,.15,1.2,.15,'#5a3b2e')}box(g,0,1.45,.2,1.4,.14,.14,'#5a3b2e');
 const arm=group(g,0,1.45,.2);const beam=box(arm,0,0,-1,.16,.16,2.2,'#7b5639');const cup=cylinder(arm,0,.15,-2,.32,.22,.3,8,'#4a3328');oval(arm,0,.35,-2,.28,.25,.28,snow);
 for(const s of [-.75,.75])for(const zz of [-.8,.8])cylinder(g,s,.25,zz,.25,.25,.15,8,'#3a2a20').rotation.z=Math.PI/2;
 const shell=new THREE.Mesh(geom('sphere',()=>new THREE.SphereGeometry(1,12,8)),shellMat);shell.scale.setScalar(.38);shell.castShadow=true;shell.visible=false;hz.add(shell);
 const ring=new THREE.Mesh(new THREE.RingGeometry(1.45,1.75,28),warnMat);ring.rotation.x=-Math.PI/2;ring.visible=false;hz.add(ring);
 const fill=new THREE.Mesh(new THREE.CircleGeometry(1.75,28),warnMat);fill.rotation.x=-Math.PI/2;fill.visible=false;hz.add(fill);
 const e={g,x,z,kind:'mortar',label:'Catapult',hp:2,size:1.3,alive:true,cd:3+rand()*3,fly:-1,from:vec(),to:vec(),
  update(e,dt,p,dist){e.g.rotation.y=Math.atan2(p.x-x,p.z-z)+Math.PI;arm.rotation.x=e.fly>=0?Math.min(1,e.fly*5)*-1.1:0;
   if(e.fly<0){if(e.cd<=0&&dist<34){e.fly=0;e.from.set(x,2.6,z);e.to.set(p.x+pvel.x*.6,0,p.z+pvel.z*.6);ring.position.set(e.to.x,.04,e.to.z);fill.position.copy(ring.position);ring.visible=fill.visible=shell.visible=true;sfx('throw',1)}}
   else{e.fly+=dt/1.7;const t=Math.min(1,e.fly);shell.position.lerpVectors(e.from,e.to,t);shell.position.y+=Math.sin(t*Math.PI)*9*(1-t*.15);fill.scale.setScalar(t);
    if(t>=1){shell.visible=ring.visible=fill.visible=false;burst(e.to.clone().add(vec(0,.3,0)),22);sfx('thud');if(Math.hypot(p.x-e.to.x,p.z-e.to.z)<1.75)damage('Catapult hit! Watch for red circles.');e.fly=-1;e.cd=L.mortarCd+rand()*2}}},
  onDown(e){shell.visible=ring.visible=fill.visible=false;burst(vec(x,1,z),20);notify('Catapult wrecked!')}};
 return e;
}
function setupBastion(){for(const [x,z] of L.catapults)enemies.push(catapult(x,z))}
LEVELS.push(
 {name:'Bastion Hill',tag:'Storm the snow fort. Catapults are watching.',build:buildBastion,setup:setupBastion,par:160,
  intro:'Catapults lob giant snowballs at red circles. Keep moving. Two hits wreck a catapult.',
  sky:[[0,'#7c8ea8'],[.35,'#b5c2d3'],[.55,'#dfe5ec']],fog:[0xc9d2de,.016],
  hemi:[0xeef3fa,0x9aa8bc,2.2],sun:[0xf2f4f8,1.4,[-20,40,25]],
  flakes:{n:500,fall:1.1,drift:.3,size:.05,opacity:.85},mortarCd:4.5,catapults:[[-8,-20],[8,-21],[0,-31]],
  bounds:{x:20,z0:-38,z1:13},start:[0,10,0],shotSpeed:14,snowCd:3.6,guardCd:2.4,
  vision:{cos:.45,range:16,duck:8,hear:4,noise:14},
  snowmen:[[-7,-2],[7,-3.5],[-11,-17],[11,-18],[-1,-23],[-6,-30.5],[6,-31]],snowStyle:{hat:'#2a59b8',band:'#e0e6ee',scarf:'#2a59b8'},
  guards:[{x:-6,z:-10,coat:'#2a59b8',hat:'#e0e6ee',patrol:{path:[[-12,-10],[-1,-10]]}},{x:6,z:-10,coat:'#2a59b8',hat:'#e0e6ee',patrol:{path:[[12,-10],[1,-10]]}},{x:0,z:-18,coat:'#3a4a7a',hat:'#ff4d5e',chase:true},{x:-10,z:-25,coat:'#3a4a7a',hat:'#ff4d5e',chase:true}]});

/* ---------- Level 8: Aurora Woods (light/dark cycle) ---------- */
let auroraMeshes=[];
function tent(x,z,a,c){const t=cylinder(world,x,1.1,z,0,1.7,2.2,4,c);t.rotation.y=a+Math.PI/4;const d=box(world,x+Math.sin(a)*1.05,.6,z+Math.cos(a)*1.05,.6,1,.05,'#ffb35c',true);d.rotation.y=a;oval(world,x,2.1,z,.35,.15,.35,snow);solid(x,z,1.2,1.2,2.2)}
function campfire(x,z){for(let i=0;i<5;i++){const l=cylinder(world,x+Math.sin(i*1.26)*.35,.15,z+Math.cos(i*1.26)*.35,.09,.09,.9,6,'#5a3b2e');l.rotation.set(Math.PI/2,0,i*1.26)}cylinder(world,x,.45,z,0,.32,.8,6,'#ff8a3d',true);cylinder(world,x,.4,z,0,.2,.5,6,'#ffd36b',true);for(let i=0;i<8;i++)rock(x+Math.sin(i*.79)*.75,z+Math.cos(i*.79)*.75,.18,.15,false,'#4a4f5a');const l=new THREE.PointLight(0xff9a4d,30,14,1.6);l.position.set(x,1.4,z);extras.add(l)}
function buildAurora(){
 ground('#dbe4f2');ring(22,80,'#1f2a44','#8fa3c8',12,14,10,12);
 forest(90,(x,z)=>!(Math.abs(x)>21||z< -44||z>18),5,8,'#1c3a38','#23463f');
 for(let i=0;i<60;i++){const x=(rand()-.5)*38,z=rand()*46-38;if(Math.abs(x)<2.5&&z>-6||Math.abs(x)<1.5)continue;rand()<.55?birch(x,z,4.5+rand()*3):pine(x,z,4+rand()*4,'#1c3a38','#23463f')}
 for(let i=0;i<30;i++){const z=-16+Math.sin(i*.5)*2.2,x=-22+i*1.5,c=box(world,x,.008,z,1.8,.012,2.6,'#8fb6d4');c.rotation.y=Math.cos(i*.5)*.4;c.castShadow=false}
 tent(-8,-4,.6,'#d9643c');tent(9,-9,-.8,'#3f8f5a');tent(-12,-28,.3,'#e0a43c');campfire(-5,-8);campfire(6,-27);
 for(let i=0;i<7;i++){const a=i/7*Math.PI*2;rock(Math.sin(a)*4,-20+Math.cos(a)*4,.7,2.2,true,'#59606c')}
 for(const [x,z] of [[-14,-12],[14,-18],[-2,-33]])lamp(x,z,'#9ff0d0');
 const stars=new THREE.BufferGeometry();stars.setAttribute('position',new THREE.BufferAttribute(starPos,3));extras.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0xffffff,size:1.5,sizeAttenuation:false,fog:false})));
 const gc=document.createElement('canvas');gc.width=4;gc.height=128;const gx=gc.getContext('2d'),gg=gx.createLinearGradient(0,0,0,128);gg.addColorStop(0,'rgba(255,255,255,0)');gg.addColorStop(.55,'rgba(255,255,255,.9)');gg.addColorStop(.8,'rgba(255,255,255,.35)');gg.addColorStop(1,'rgba(255,255,255,0)');gx.fillStyle=gg;gx.fillRect(0,0,4,128);const ribbon=new THREE.CanvasTexture(gc);
 auroraMeshes=['#3dffb0','#4de0ff','#b06dff','#5dffa0'].map((c,i)=>{const geo=new THREE.PlaneGeometry(150,26,40,1),pos=geo.attributes.position;for(let j=0;j<pos.count;j++)pos.setZ(j,Math.sin(pos.getX(j)*.08+i*1.7)*9);
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:c,map:ribbon,transparent:true,opacity:.3,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,depthWrite:false}));m.position.set(i*8-12,30+i*4,-120+i*10);extras.add(m);return m});
}
function setupAurora(){L.baseVision??={...L.vision};const B=L.baseVision;
 hazards.push({last:null,update(dt){const ph=(levelTime%18)/18,bright=THREE.MathUtils.smoothstep(-Math.sin(ph*Math.PI*2),-.25,.25);
  auroraMeshes.forEach((m,i)=>{m.material.opacity=.05+.4*bright;m.position.x=i*8-12+Math.sin(clock*.2+i)*4});
  hemi.intensity=.3+.7*bright;sun.intensity=.25+.65*bright;
  L.vision={...B,range:6+B.range*bright,duck:3+B.duck*bright,cos:B.cos-.25*bright};
  const state=bright>.5?'BRIGHT':'DARK';if(state!==this.last){this.last=state;$('windDir').textContent=state==='BRIGHT'?'☀ BRIGHT':'● DARK';if(mode==='play'&&levelTime>3)notify(state==='BRIGHT'?'The aurora flares. Guards can see far!':'The sky goes dark. Move now!',2)}}});hazards.at(-1).update(0);
}
LEVELS.push(
 {name:'Aurora Woods',tag:'The northern lights come and go. So does your cover.',build:buildAurora,setup:setupAurora,par:170,aurora:true,
  intro:'When the aurora flares, guards see far. When it goes dark, sneak closer.',
  sky:[[0,'#020814'],[.35,'#0a1a33'],[.55,'#16304a']],fog:[0x0e1a2c,.02],
  hemi:[0xa8d8e0,0x1a2238,1],sun:[0xa8ffe0,1,[-20,40,-30]],
  flakes:{n:250,fall:.4,drift:.08,size:.045,opacity:.75},
  bounds:{x:19,z0:-38,z1:12},start:[0,9,0],shotSpeed:14,snowCd:3.6,guardCd:2.4,
  vision:{cos:.55,range:20,duck:10,hear:3,noise:11},
  snowmen:[[-9,-6.5],[10,-12],[0,-20],[-14,-22],[13,-25],[-6,-34],[7,-35]],snowStyle:{hat:'#0f3d3a',band:'#3dffb0',scarf:'#b06dff'},
  guards:[{x:-3,z:-12,coat:'#2f4f6a',hat:'#3dffb0',patrol:{path:[[-12,-12],[6,-12]]}},{x:8,z:-18,coat:'#4a2f6a',hat:'#4de0ff',patrol:{circle:[0,-20,6.5,.2,0]}},
   {x:-10,z:-30,coat:'#2f6a4f',hat:'#b06dff',patrol:{path:[[-15,-30],[0,-30]]}},{x:12,z:-32,coat:'#6a2f3a',hat:'#3dffb0',chase:true},{x:-14,z:-16,coat:'#3a3f5a',hat:'#ffd84d',chase:true}]});

/* ---------- Level 9: Frostpeak Summit (final showdown) ---------- */
function crystal(x,z,h){const c=cylinder(world,x,h/2,z,0,h*.22,h,6,'#9fe8ff');c.rotation.set(rand()*.3-.15,rand()*3,rand()*.3-.15);cylinder(world,x,h*.85,z,0,h*.07,h*.3,6,'#d8fbff',true);solid(x,z,h*.15,h*.15,h)}
function buildSummit(){
 ground('#dfe6f0');ring(26,58,'#3f4458','#e6ecf6',10,10,24,22,4);
 forest(40,(x,z)=>!(Math.abs(x)>16||z< -44||z>18),4,5,'#24403f','#2c4a48');
 for(let z=12;z>-44;z-=3.4)for(const s of [-1,1])rock(s*(14+rand()*3),z,1.8+rand()*1.6,2.5+rand()*3,false,'#525868');
 for(const [x,z,h] of [[-6,-2,3],[7,-6,3.6],[-9,-14,4],[3,-13,2.8],[10,-18,3.4],[-4,-22,3],[-11,-26,3.8],[9,-27,3.2]])crystal(x,z,h);
 for(const [x,z,n,a] of [[-2,2,3,0],[5,-3,3,-.2],[-6,-10,3,.2],[6,-12,3,0],[-1,-17,4,0],[-8,-20,3,.3],[8,-22,3,-.3]])fort(x,z,n,a,'#cfdcea','#e8f0f8');
 fort(0,-38,24,0,'#c3d3e4','#dce7f2');tower(-11,-37);tower(11,-37);
 for(let i=0;i<3;i++)box(world,0,.3+i*.6,-35.5+i*.5,7-i*1.5,.6,2,'#d0deec');
 for(const s of [-1,1]){cylinder(world,s*4,2.5,-34,.07,.07,5,6,'#2a2f38');const f=box(world,s*4+s*.6,4.4,-34,1.2,.8,.05,'#7a2f8a');}
 for(const [x,z] of [[-5,-7],[6,-16],[-3,-27]])ballPile(x,z);
}
function setupSummit(){setupBastion();hazards.push({called:false,update(){const k=enemies.find(e=>e.boss);if(!k)return;
 if(k.alive){k.g.position.x=k.x+Math.sin(levelTime*.45)*L.bossMove;k.shadow.position.set(k.g.position.x,.015,k.z)}
 if(!this.called&&k.hp<=L.bossHp/2){this.called=true;notify('The Snow King calls for help!',3);sfx('alert');for(const x of [-6,6])spawnGuard({x,z:-31,coat:'#7a2f8a',hat:'#ffd84d',chase:true,alert:4})}}})}
LEVELS.push(
 {name:'Frostpeak Summit',tag:'The Snow King waits at the top.',build:buildSummit,setup:setupSummit,par:200,
  intro:'Wind, catapults and the Snow King. He takes 8 hits and calls for help when hurt.',
  sky:[[0,'#1d1b3a'],[.3,'#4a3a6a'],[.48,'#c2607a'],[.58,'#ffb37a']],fog:[0x6f5f80,.019],
  hemi:[0xffd8e0,0x55507a,1.6],sun:[0xff9a7a,1.8,[30,16,-30]],
  flakes:{n:1000,fall:2.2,drift:0,size:.055,opacity:.85},wind:2.4,mortarCd:5.5,catapults:[[-9,-31],[9,-31]],
  bounds:{x:13,z0:-34,z1:13},start:[0,10,0],shotSpeed:15,snowCd:3.3,guardCd:2.2,
  vision:{cos:.45,range:14,duck:7,hear:3.5,noise:12},
  boss:[0,-30],bossHp:8,bossSize:2.4,bossName:'Snow King',bossVolley:5,bossRange:22,bossMove:5,bossStyle:{hat:'#ffd84d',band:'#7a2f8a',scarf:'#7a2f8a'},
  snowmen:[[-7,-4],[8,-8.5],[-3,-15],[-10,-22],[10,-24],[3,-25]],snowStyle:{hat:'#7a2f8a',band:'#ffd84d',scarf:'#3a2a5a'},
  guards:[{x:-4,z:-8,coat:'#3a2a5a',hat:'#ffd84d',patrol:{path:[[-10,-8],[4,-8]]}},{x:4,z:-19,coat:'#3a2a5a',hat:'#9fe8ff',patrol:{path:[[10,-19],[-4,-19]]}},{x:-6,z:-26,coat:'#7a2f8a',hat:'#222831',chase:true},{x:6,z:-14,coat:'#7a2f8a',hat:'#222831',chase:true}]});

/* ---------- Level 9: Midnight Toyworks (conveyor belts) ---------- */
const BELTS=[{z:-5,dir:1},{z:-13,dir:-1},{z:-21,dir:1},{z:-29,dir:-1}].map(b=>({...b,x:0,len:26,w:2.6,speed:2.6}));
let beltTex;
function present(x,z,s,c,rib){box(world,x,s/2,z,s,s,s,c).rotation.y=rand()*.4;box(world,x,s/2,z,s*1.02,s*1.02,s*.18,rib);box(world,x,s/2,z,s*.18,s*1.02,s*1.02,rib);oval(world,x,s+.08,z,s*.22,s*.12,s*.22,rib);solid(x,z,s*.55,s*.55,s)}
function buildToy(){
 ground('#d9e2ee');ring(20,80,'#2b3550','#9fb2d4',12,12,9,10);
 box(world,0,.01,-17,38,.02,46,'#6b4a3a');for(let z=5;z>-40;z-=1.6){const p=box(world,0,.022,z,38,.004,.05,'#4f3528');p.castShadow=false}
 for(const s of [-1,1]){box(world,s*19.5,2.5,-17,1,5,46,'#7a3b34');for(let z=3;z>-38;z-=5){box(world,s*19,2.8,z,.1,1.6,2.2,'#ffcf7a',true);box(world,s*19.1,2,z,.3,.12,2.5,snow)}box(world,s*19.5,5.1,-17,1.3,.25,46.4,snow);solid(s*19.5,-17,.5,23,5)}
 box(world,0,3,-40.5,40,6,1,'#7a3b34');box(world,0,6.1,-40.5,40.4,.25,1.3,snow);for(let x=-15;x<=15;x+=6)box(world,x,3.2,-39.9,2.2,1.6,.1,'#ffcf7a',true);
 for(const b of BELTS)for(const s of [-1,1]){box(world,b.x,.25,b.z+s*(b.w/2+.12),b.len,.35,.2,'#3a3f48');box(world,b.x+s*b.len/2,.3,b.z,.5,.5,b.w+.4,'#f2c14e')}
 for(const [x,z,s,c,r] of [[-6,-1,1.2,'#d9434f','#f2c14e'],[7,-1.5,1.4,'#2f8f7a','#f4efe6'],[-12,-9,1.3,'#3a7bd5','#ffd84d'],[2,-9,1.1,'#7a4fb0','#f4efe6'],[12,-9,1.5,'#e0a43c','#d9434f'],[-8,-17,1.4,'#2f8f7a','#ff5b6e'],[8,-17,1.2,'#d9434f','#f4efe6'],[-2,-25,1.5,'#f2c14e','#3a7bd5'],[11,-25,1.3,'#3a7bd5','#f4efe6'],[-12,-25,1.2,'#7a4fb0','#ffd84d'],[5,-33,1.4,'#d9434f','#2f8f7a'],[-7,-34,1.3,'#2f8f7a','#f2c14e']])present(x,z,s,c,r);
 for(const [x,z] of [[-16,-1],[16,-17],[-16,-33]]){box(world,x,.9,z,1.6,.12,3,'#8a6a48');for(const sx of [-.7,.7])for(const sz of [-1.3,1.3])box(world,x+sx,.45,z+sz,.1,.9,.1,'#5a3b2e');solid(x,z,.8,1.5,1)}
 for(const [x,z] of [[-6,-8],[6,-24],[0,-36]]){const l=new THREE.PointLight(0xffc27a,30,16,1.6);l.position.set(x,4,z);extras.add(l)}
 const stars=new THREE.BufferGeometry();stars.setAttribute('position',new THREE.BufferAttribute(starPos,3));extras.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0xffffff,size:1.5,sizeAttenuation:false,fog:false})));
}
function setupToy(){
 if(!beltTex){const c=document.createElement('canvas');c.width=64;c.height=32;const x=c.getContext('2d');x.fillStyle='#2a2f38';x.fillRect(0,0,64,32);x.fillStyle='#f2c14e';x.beginPath();x.moveTo(14,4);x.lineTo(34,16);x.lineTo(14,28);x.lineTo(24,16);x.fill();x.moveTo(40,4);x.beginPath();x.moveTo(40,4);x.lineTo(60,16);x.lineTo(40,28);x.lineTo(50,16);x.fill();beltTex=new THREE.CanvasTexture(c);beltTex.colorSpace=THREE.SRGBColorSpace;beltTex.wrapS=THREE.RepeatWrapping}
 for(const b of BELTS){const t=beltTex.clone();t.needsUpdate=true;t.repeat.set(b.len/2.6*b.dir,1);const m=new THREE.Mesh(new THREE.PlaneGeometry(b.len,b.w),new THREE.MeshStandardMaterial({map:t,roughness:.8}));m.rotation.x=-Math.PI/2;m.position.set(b.x,.06,b.z);m.receiveShadow=true;hz.add(m);b.tex=t;
  b.riders=enemies.filter(e=>e.snow&&Math.abs(e.z-b.z)<.6)}
 hazards.push({update(dt,p){for(const b of BELTS){b.tex.offset.x-=dt*b.speed/2.6;
  if(Math.abs(p.z-b.z)<b.w/2&&Math.abs(p.x-b.x)<b.len/2)walk(player.g,b.dir*b.speed*dt,0);
  for(const e of b.riders){if(!e.alive)continue;let x=e.g.position.x+b.dir*b.speed*dt;if(Math.abs(x-b.x)>b.len/2-.6){x=b.x-b.dir*(b.len/2-.7);burst(vec(x,1,b.z),6)}e.g.position.x=x;e.shadow.position.x=x}}}});
}
LEVELS.splice(LEVELS.length-1,0,
 {name:'Midnight Toyworks',tag:'Conveyor belts never stop. Neither do the snowmen.',build:buildToy,setup:setupToy,par:180,
  intro:'Belts carry you sideways, and the snowmen ride them too. Lead your throws.',
  sky:[[0,'#060a1c'],[.35,'#141c3a'],[.55,'#2a2850']],fog:[0x1a1a30,.018],
  hemi:[0xffd6b0,0x2a2440,1],sun:[0xb8c4ff,.9,[-25,40,10]],
  flakes:{n:300,fall:.6,drift:.1,size:.045,opacity:.8},
  bounds:{x:18.4,z0:-39,z1:10},start:[0,8,0],shotSpeed:15,snowCd:3.4,guardCd:2.3,
  vision:{cos:.45,range:15,duck:8,hear:3.5,noise:12},
  snowmen:[[-8,-5],[6,-5],[0,-13],[-10,-21],[8,-21],[-4,-29],[9,-29],[14,-35]],snowStyle:{hat:'#d9434f',band:'#f4efe6',scarf:'#2f8f7a'},
  guards:[{x:-14,z:-9,coat:'#d9434f',hat:'#2f8f7a',patrol:{path:[[-15,-9],[15,-9]]}},{x:14,z:-17,coat:'#2f8f7a',hat:'#d9434f',patrol:{path:[[15,-17],[-15,-17]]}},{x:0,z:-25,coat:'#3a7bd5',hat:'#f2c14e',patrol:{path:[[-15,-25],[15,-25]]}},{x:-6,z:-33,coat:'#7a4fb0',hat:'#ffd84d',chase:true},{x:8,z:-33,coat:'#e0a43c',hat:'#3a7bd5',chase:true}]});
let built=-1,L=LEVELS[0];
function buildLevel(n){
 L=LEVELS[n-1];seed=1427+n*97;
 for(const m of world.children)m.geometry?.dispose();world.clear();
 for(const m of extras.children){m.geometry?.dispose();m.material?.dispose?.()}extras.clear();obstacles.length=0;
 L.build();batchScenery();
 paintSky(L.sky);scene.fog.color.setHex(L.fog[0]);scene.fog.density=L.fog[1];
 hemi.color.setHex(L.hemi[0]);hemi.groundColor.setHex(L.hemi[1]);hemi.intensity=L.hemi[2];
 sun.color.setHex(L.sun[0]);sun.intensity=L.sun[1];sun.position.set(...L.sun[2]);
 const f=L.flakes;snowfall.material.size=f.size;snowfall.material.opacity=f.opacity;particles.setDrawRange(0,f.n);
 $('tagline').textContent=L.tag;$('wind').hidden=!(L.wind||L.aurora);$('wind').querySelector('small').textContent=L.aurora?'SKY':'WIND';built=n;
}
// Combine stationary scenery so each level needs only a few draw calls.
function batchScenery(){
 world.updateMatrixWorld(true);const batches=new Map();
 world.traverse(m=>{if(!m.isMesh)return;const key=m.material;if(!batches.has(key))batches.set(key,{p:[],n:[]});
 const data=batches.get(key),geo=m.geometry,index=geo.index,pos=geo.attributes.position,norm=geo.attributes.normal,nmat=new THREE.Matrix3().getNormalMatrix(m.matrixWorld),v=vec();
 for(let i=0;i<(index?index.count:pos.count);i++){const j=index?index.getX(i):i;v.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld);data.p.push(v.x,v.y,v.z);v.fromBufferAttribute(norm,j).applyMatrix3(nmat).normalize();data.n.push(v.x,v.y,v.z)}
 });world.clear();for(const [mat,b] of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));const combined=new THREE.Mesh(geo,mat);combined.castShadow=!mat.isMeshBasicMaterial;combined.receiveShadow=true;world.add(combined)}
}

/* ---------- Characters ---------- */
function kid(p,coat,hat,scarf){
 const g=group(p),body=group(g);const legs=[];
 for(const side of [-1,1]){const leg=group(body,side*.21,.65,0);oval(leg,0,-.18,0,.21,.39,.22,'#263d59');oval(leg,0,-.50,-.065,.235,.145,.32,'#38414b');legs.push(leg)}
 oval(body,0,1.06,0,.52,.58,.38,coat);
 for(const side of [-1,1]){const arm=group(body,side*.45,1.25,0);arm.rotation.z=side*.24;oval(arm,0,-.05,0,.20,.33,.20,coat);oval(arm,0,-.34,-.025,.17,.19,.175,hat)}
 oval(body,0,1.65,0,.37,.28,.32,scarf);const tail=box(body,.19,1.31,.34,.19,.60,.065,scarf);tail.rotation.z=-.17;
 box(body,.19,1.10,.377,.19,.07,.055,'#ffde9d');
 oval(body,0,1.92,0,.445,.46,.405,'#dba27a');
 oval(body,0,1.96,.1,.444,.34,.34,'#6c4537');
 for(const side of [-1,1])oval(body,side*.16,1.96,-.368,.038,.05,.03,'#382e32');
 cylinder(body,0,2.14,0,.477,.48,.16,12,'#fff2d7');oval(body,0,2.25,0,.47,.36,.44,hat);
 cylinder(body,0,2.17,0,.475,.48,.105,12,hat);cylinder(body,0,2.24,0,.47,.478,.065,12,'#fff1de');
 oval(body,0,2.63,0,.145,.145,.145,'#fff2d7');
 oval(body,-.57,.97,-.18,.16,.16,.16,snow);
 return {g,body,legs};
}
function snowman(style={},scale=1){
 const {hat='#344053',band='#a44750',scarf='#b94c52',goggles=false}=style;
 const g=group(scene),s=group(g);s.scale.setScalar(scale);
 oval(s,0,.55,0,.69,.60,.66,snow);oval(s,0,1.27,0,.5,.52,.48,snow);oval(s,0,1.99,0,.40,.40,.39,snow);
 cylinder(s,0,2.32,0,.51,.51,.09,12,'#293341');cylinder(s,0,2.54,0,.29,.33,.42,10,hat);cylinder(s,0,2.39,0,.34,.34,.09,10,band);
 cylinder(s,0,1.66,0,.37,.41,.15,12,scarf);box(s,.20,1.44,.39,.17,.45,.07,scarf);
 for(const sd of [-1,1]){oval(s,sd*.14,2.03,.35,.048,.051,.045,'#2f3542');const arm=box(s,sd*.67,1.38,0,.075,.57,.07,'#604d44');arm.rotation.z=-sd*.87;const twig=box(s,sd*.83,1.56,0,.045,.19,.05,'#604d44');twig.rotation.z=sd*.12}
 if(goggles){box(s,0,2.06,.36,.52,.15,.06,'#ff9a3c',true);box(s,0,2.06,.3,.82,.06,.5,'#222831')}
 if(scale>1.2)for(const sd of [-1,1])glowBall(s,sd*.14,2.03,.39,.05,'#7fe6ff');
 const nose=cylinder(s,0,1.94,.46,0,.085,.31,7,'#f38c36');nose.rotation.x=Math.PI/2;
 for(const y of [.91,1.16,1.41])oval(s,0,y,.45,.057,.057,.05,'#344052');return g
}
const beamMat=new THREE.MeshBasicMaterial({color:0xffe3a3,transparent:true,opacity:.14,depthWrite:false,side:THREE.DoubleSide});
const poolMat=new THREE.MeshBasicMaterial({color:0xffe3a3,transparent:true,opacity:.28,depthWrite:false});
function flashlight(k){const cone=new THREE.Mesh(new THREE.CylinderGeometry(2.1,.08,7,16,1,true),beamMat);cone.rotation.x=-Math.PI/2+.17;cone.position.set(0,.95,-3.6);k.g.add(cone);
 const pool=new THREE.Mesh(new THREE.CircleGeometry(1.9,20),poolMat);pool.rotation.x=-Math.PI/2;pool.position.set(0,.03,-6.4);pool.scale.set(1,1.5,1);k.g.add(pool);box(k.body,.38,1.05,-.35,.12,.12,.35,'#2a2f38');glowBall(k.body,.38,1.05,-.53,.07,'#fff3c4')}

/* ---------- Guard status icons ("?" suspicious, "!" spotted you) ---------- */
function iconMaterial(ch,color){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
 x.font='900 52px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=9;x.strokeStyle='#101e30';x.strokeText(ch,32,35);x.fillStyle=color;x.fillText(ch,32,35);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.SpriteMaterial({map:t,depthTest:false,fog:false})}
const susMat=iconMaterial('?','#ffd84d'),alertMat=iconMaterial('!','#ff4d5e');
function statusIcon(k){const s=new THREE.Sprite(susMat);s.position.set(0,3.15,0);s.scale.set(.75,.75,1);s.visible=false;s.renderOrder=5;k.g.add(s);return s}

/* ---------- Throw preview ---------- */
const ARC_PTS=90,arcPos=new Float32Array(ARC_PTS*3),arcGeo=new THREE.BufferGeometry();arcGeo.setAttribute('position',new THREE.BufferAttribute(arcPos,3));
const arc=new THREE.Points(arcGeo,new THREE.PointsMaterial({color:0xff6a3d,size:7,sizeAttenuation:false,transparent:true,opacity:.9,depthWrite:false,depthTest:false,fog:false}));arc.renderOrder=4;arc.frustumCulled=false;arc.visible=false;scene.add(arc);
const landing=new THREE.Mesh(new THREE.RingGeometry(.4,.62,24),new THREE.MeshBasicMaterial({color:0xff6a3d,fog:false,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));landing.rotation.x=-Math.PI/2;landing.visible=false;scene.add(landing);
const PLAYER_G=9;

/* ---------- Saved progress and settings ---------- */
const SAVE_KEY='snowfight3d.v1',HIT_OPTIONS=[3,5,8,12];
[95,120,140,170].forEach((p,i)=>LEVELS[i].par??=p);
let save={maxHits:3,unlocked:1,levels:{}};
try{Object.assign(save,JSON.parse(localStorage.getItem(SAVE_KEY))||{})}catch{}
function store(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch{}}
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const starText=n=>'★'.repeat(n)+'☆'.repeat(3-n);

/* ---------- Sound ---------- */
let noiseBuf,windSrc,windGain,windFilter;
function ac(){audioCtx??=new AudioContext();if(audioCtx.state==='suspended')audioCtx.resume();return audioCtx}
function osc(f,f2,d,type='sine',gain=.06,delay=0){const a=ac(),t=a.currentTime+delay,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.02)}
function hiss(d,type,f,f2,gain,delay=0,q=1){const a=ac(),t=a.currentTime+delay;if(!noiseBuf){noiseBuf=a.createBuffer(1,a.sampleRate,a.sampleRate);const ch=noiseBuf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1}
 const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);fl.frequency.exponentialRampToValueAtTime(f2,t+d);
 g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(g);g.connect(a.destination);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
function sfx(kind,vol=1){if(!sound)return;try{switch(kind){
 case 'throw':hiss(.2,'bandpass',500,2400,.22*vol,0,1.4);break;
 case 'crunch':hiss(.07,'lowpass',1400,300,.35);hiss(.06,'bandpass',2200,900,.18,.05,2);break;
 case 'splat':hiss(.14,'lowpass',1600,200,.25*vol);break;
 case 'hitSnowman':hiss(.18,'lowpass',2200,300,.3);osc(620,330,.12,'triangle',.05);break;
 case 'boss':hiss(.2,'lowpass',900,150,.35);osc(300,160,.18,'square',.04);break;
 case 'thud':osc(120,42,.32,'sine',.35);hiss(.22,'lowpass',500,80,.3);break;
 case 'hurt':osc(220,90,.25,'sawtooth',.05);hiss(.15,'lowpass',1800,300,.3);break;
 case 'sus':osc(360,520,.16,'triangle',.06);break;
 case 'alert':osc(660,660,.07,'square',.04);osc(990,990,.1,'square',.04,.08);break;
 case 'getup':osc(200,320,.14,'square',.035);osc(260,420,.14,'square',.035,.12);break;
 case 'pack':osc(190,120,.04,'sine',.04);break;
 case 'clear':[523,659,784,1047].forEach((f,i)=>osc(f,f*.99,.22,'triangle',.07,i*.11));break;
 case 'lose':[392,330,262].forEach((f,i)=>osc(f,f*.97,.3,'triangle',.07,i*.18));break;
 case 'crack':hiss(.25,'highpass',3000,1200,.2);osc(1800,600,.08,'square',.02);break;
 case 'splash':hiss(.5,'lowpass',2500,200,.4);osc(160,60,.3,'sine',.2);break;
 case 'click':osc(700,500,.05,'triangle',.04);break;
}}catch{}}
function updateWindSound(){if(!audioCtx)return;const want=sound&&L.wind&&(mode==='play'||mode==='ready');
 if(want&&!windSrc){const a=audioCtx;hiss(.01,'lowpass',100,100,.001);windSrc=a.createBufferSource();windSrc.buffer=noiseBuf;windSrc.loop=true;windFilter=a.createBiquadFilter();windFilter.type='bandpass';windFilter.Q.value=.8;windGain=a.createGain();windGain.gain.value=0;windSrc.connect(windFilter);windFilter.connect(windGain);windGain.connect(a.destination);windSrc.start()}
 if(windSrc){const k=want?Math.abs(wind)/L.wind:0;windGain.gain.setTargetAtTime(want?.03+.11*k:0,audioCtx.currentTime,.25);windFilter.frequency.setTargetAtTime(280+520*k,audioCtx.currentTime,.3)}}

/* ---------- Game state ---------- */
const player=kid(scene,'#de5141','#c53a38','#eeb755'), playerShadow=shadow(scene,0,0,.7,.43);
let enemies=[],shots=[],puffs=[],level=1,maxHp=save.maxHits,hp=maxHp,ammo=6,kills=0,total=5,mode='title',yaw=0,pitch=0,duck=false,aim=false,lastFire=-1,pack=0,clock=0,noise=0,hurt=0,msgTime=0,sound=true,audioCtx,wind=0,iceWarned=false;
let charging=null,charge=0,aimN={x:0,y:0},levelTime=0,hitsTaken=0,shownSecond=-1,selected=1;
const pvel=vec(),keys=new Set(), ray=new THREE.Raycaster();
function tone(f,d=.09,type='sine'){if(!sound)return;try{osc(f,f*.53,d,type)}catch{}}
function hud(){
 $('hearts').className=maxHp>6?'many':'';
 $('hearts').innerHTML=Array.from({length:maxHp},(_,i)=>'<i class="heart '+(i>=hp?'empty':'')+'"></i>').join('');
 $('ammo').innerHTML=Array.from({length:6},(_,i)=>'<i class="ball '+(i>=ammo?'empty':'')+'"></i>').join('');
 $('count').textContent=kills+' / '+total;$('levelNo').textContent=String(level).padStart(2,'0');$('levelName').textContent=L.name;$('timer').textContent=fmt(levelTime);
 $('state').textContent=({title:'MAIN MENU',ready:'GAME READY',play:'IN PLAY',pause:'PAUSED',win:'LEVEL CLEAR',lost:'GAME OVER'})[mode];
}
function notify(msg,t=2){$('notice').textContent=msg;msgTime=t}
function spawnGuard(d){const k=kid(scene,d.coat,d.hat,'#ecbc70');k.g.position.set(d.x,0,d.z);k.g.rotation.y=2.5;if(L.flashlights)flashlight(k);
 enemies.push({...k,alert:0,...d,snow:false,hp:1,size:1,alive:true,cd:2+rand()*2,sus:0,knocks:0,pi:1,mark:statusIcon(k),shadow:shadow(scene,d.x,d.z,.59,.33)})}
function damage(msg){if(hurt||mode!=='play')return false;hp--;hitsTaken++;hurt=2;sfx('hurt');hud();if(!hp)dialog('lost');else notify(msg);return true}
const hz=group(scene);let hazards=[];
function reset(){
 if(built!==level)buildLevel(level);
 for(const e of enemies){scene.remove(e.g,e.shadow)}for(const s of [...shots,...puffs])scene.remove(s.m);
 enemies=[];shots=[];puffs=[];maxHp=save.maxHits;hp=maxHp;ammo=6;kills=0;mode='ready';keys.clear();aim=duck=false;pitch=0;yaw=L.start[2];pack=0;noise=0;hurt=0;lastFire=-1;wind=0;iceWarned=false;pvel.set(0,0,0);
 charging=null;charge=0;levelTime=0;hitsTaken=0;shownSecond=-1;$('power').hidden=true;
 player.g.position.set(L.start[0],0,L.start[1]);
 for(const [x,z] of L.snowmen){const g=snowman(L.snowStyle);g.position.set(x,0,z);enemies.push({g,x,z,snow:true,hp:1,size:1,alive:true,cd:L.snowCd*.8+rand()*4,shadow:shadow(scene,x,z,.69,.36)})}
 if(L.boss){const [x,z]=L.boss,sz=L.bossSize||1.75,g=snowman(L.bossStyle||{hat:'#12101c',band:'#ff5b6e',scarf:'#ffcf5a'},sz);g.position.set(x,0,z);enemies.push({g,x,z,snow:true,boss:true,label:L.bossName,hp:L.bossHp||3,size:sz,alive:true,cd:3,shadow:shadow(scene,x,z,.69*sz,.36*sz)})}
 for(const d of L.guards)spawnGuard(d);
 hz.clear();hazards=[];L.setup?.();
 total=enemies.filter(e=>e.snow).length;$('overlay').hidden=true;$('title').hidden=true;notify('Level '+level+': '+L.intro,4.5);hud();updateCamera()
}
function start(){if(mode==='ready'){mode='play';hud()}}
function results(){
 const rec=save.levels[level]||{stars:0,best:null},stars=1+(hitsTaken<=1?1:0)+(levelTime<=L.par?1:0),newBest=rec.best===null||levelTime<rec.best;
 save.levels[level]={stars:Math.max(rec.stars,stars),best:newBest?levelTime:rec.best};save.unlocked=Math.max(save.unlocked,Math.min(LEVELS.length,level+1));store();
 return {stars,newBest,best:save.levels[level].best};
}
function dialog(next){
 const last=level===LEVELS.length;
 mode=next;$('notice').textContent='';keys.clear();aim=false;duck=false;charging=null;$('power').hidden=true;arc.visible=landing.visible=false;updateCamera();$('overlay').hidden=false;
 $('message').textContent=next==='pause'?'Paused':next==='lost'?'Snowed out!':last?'Winter conquered!':'Level clear!';
 $('stars').hidden=next!=='win';
 if(next==='win'){const r=results();sfx('clear');
  $('stars').innerHTML='<b>'+starText(r.stars)+'</b><span class="'+(1?'got':'')+'">★ Cleared the level</span><span class="'+(hitsTaken<=1?'got':'')+'">★ Took 1 hit or fewer ('+hitsTaken+')</span><span class="'+(levelTime<=L.par?'got':'')+'">★ Under '+fmt(L.par)+' ('+fmt(levelTime)+')</span>';
  $('detail').textContent=(r.newBest?'New best time! ':'Best time '+fmt(r.best)+'. ')+(last?'You cleared every level.':'Next up: '+LEVELS[level].name+'.')}
 else $('detail').textContent=next==='pause'?'Your snowball fight is on hold.':'Duck behind cover and pack fresh snowballs.';
 if(next==='lost')sfx('lose');
 $('resume').textContent=next==='pause'?'Resume game':next==='lost'?'Try again':last?'Play again':'Next level';
 $('restart').hidden=next==='lost';$('restart').textContent=next==='win'?'Replay level':'Restart level';hud()
}
function pause(){if(mode==='play'||mode==='ready')dialog('pause');else if(mode==='pause')resume()}
function resume(){if(mode==='pause'){mode='play';$('overlay').hidden=true;hud()}else if(mode==='win'&&level===LEVELS.length){showTitle(1)}else{if(mode==='win')level++;reset()}arena.focus()}

/* ---------- Title screen ---------- */
const forced=parseInt(new URLSearchParams(location.search).get('level'))||0;
const unlocked=n=>n<=save.unlocked||n===forced;
function showTitle(n=selected){
 selected=n;level=n;reset();mode='title';$('overlay').hidden=true;$('title').hidden=false;$('notice').textContent='';
 $('levelCards').innerHTML=LEVELS.map((lv,i)=>{const n=i+1,r=save.levels[n],open=unlocked(n);
  return '<button class="card'+(n===selected?' on':'')+'" data-level="'+n+'"'+(open?'':' disabled')+'><small>LEVEL '+String(n).padStart(2,'0')+'</small><b>'+lv.name+'</b><i>'+(open?starText(r?.stars||0):'🔒 LOCKED')+'</i><em>'+(r?.best!=null?'BEST '+fmt(r.best):open?'NOT CLEARED':'Clear level '+i+' first')+'</em></button>'}).join('');
 $('hitOpts').innerHTML=HIT_OPTIONS.map(h=>'<button data-hits="'+h+'" class="'+(h===save.maxHits?'on':'')+'">'+h+'</button>').join('');
 $('playBtn').textContent='Play '+LEVELS[selected-1].name;$('titleTag').textContent=LEVELS[selected-1].tag;hud();
}
$('levelCards').onclick=e=>{const b=e.target.closest('[data-level]');if(!b||b.disabled)return;sfx('click');showTitle(+b.dataset.level)};
$('hitOpts').onclick=e=>{const b=e.target.closest('[data-hits]');if(!b)return;save.maxHits=+b.dataset.hits;store();sfx('click');maxHp=hp=save.maxHits;showTitle(selected)};
function play(){if(mode!=='title')return;$('title').hidden=true;mode='ready';notify('Level '+level+': '+L.intro,4.5);hud();arena.focus();sfx('click')}
$('playBtn').onclick=play;
// Reset progress needs a second click within 4 seconds to confirm.
let resetTimer=0;
$('resetBtn').onclick=()=>{const b=$('resetBtn');
 if(!resetTimer){b.textContent='Click again to erase all stars and best times';b.classList.add('warn');resetTimer=setTimeout(()=>{resetTimer=0;b.textContent='Reset progress';b.classList.remove('warn')},4000);return}
 clearTimeout(resetTimer);resetTimer=0;b.textContent='Reset progress';b.classList.remove('warn');
 save={maxHits:save.maxHits,unlocked:1,levels:{}};store();sfx('click');showTitle(1);notify('Progress reset',2)};
$('menu').onclick=()=>showTitle(level);

/* ---------- Movement and helpers ---------- */
function blocked(x,z,r=0,height=0){return obstacles.some(o=>height<o.h&&Math.abs(o.x-x)<o.w+r&&Math.abs(o.z-z)<o.d+r)}
function clearSight(a,b){const dist=a.distanceTo(b),steps=Math.ceil(dist/.45);for(let i=1;i<steps;i++){const f=i/steps;if(blocked(a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f,0,a.y+(b.y-a.y)*f))return false}return true}
function walk(g,dx,dz){const p=g.position,B=L.bounds;let mx=false,mz=false;if(Math.abs(p.x+dx)<B.x&&!blocked(p.x+dx,p.z,.32)){p.x+=dx;mx=true}if(p.z+dz>B.z0&&p.z+dz<B.z1&&!blocked(p.x,p.z+dz,.32)){p.z+=dz;mz=true}return [mx,mz]}
function updateCamera(){
 const p=player.g.position;player.g.rotation.y=yaw;player.body.scale.y=duck?.62:1;player.g.visible=!aim;
 const forward=vec(-Math.sin(yaw),0,-Math.cos(yaw)),base=p.clone();base.y=(aim?1.95:2.95)*(duck?.68:1);
 if(!aim)base.add(vec(Math.cos(yaw)*.83,0,-Math.sin(yaw)*.83));camera.position.copy(base);if(!aim)camera.position.addScaledVector(forward,-5.9);
 camera.lookAt(base.clone().addScaledVector(forward,12).add(vec(0,pitch*12-(aim?.48:1.65),0)));camera.fov=aim?36:53;camera.updateProjectionMatrix();camera.updateMatrixWorld();
 playerShadow.position.set(p.x,.013,p.z);playerShadow.visible=!aim;$('view').textContent=aim?'⊙  FIRST PERSON':duck?'◉  CROUCHED':'◉  THIRD PERSON';
}
function burst(pos,n){for(let i=0;i<n;i++){const m=oval(scene,pos.x,pos.y,pos.z,.07,.07,.07,snow);puffs.push({m,v:vec((Math.random()-.5)*3,Math.random()*3,(Math.random()-.5)*3),life:.45})}}
function launch(from,to,friendly){
 const dir=to.clone().sub(from);const speed=L.shotSpeed;
 const t=dir.length()/speed;dir.normalize().multiplyScalar(speed);dir.y+=1.2*Math.min(t,1.5);
 const m=oval(scene,from.x,from.y,from.z,.145,.145,.145,snow);shots.push({m,v:dir,friend:friendly,life:3.2,g:2.4});
}
// Work out where a throw goes: aim at what is under the cursor, limited by how long the throw was charged.
function planThrow(nx,ny,power){
 updateCamera();ray.setFromCamera({x:nx,y:ny},camera);
 const targets=enemies.filter(e=>e.alive).map(e=>e.g);const hit=ray.intersectObjects(targets,true)[0];
 const from=player.g.position.clone().add(vec(.3*Math.cos(yaw),1.56,-.3*Math.sin(yaw)));let to=hit?hit.point.clone():ray.ray.at(40,vec());
 if(!hit&&ray.ray.direction.y<-.02){const r=-ray.ray.origin.y/ray.ray.direction.y;if(r<40)ray.ray.at(r,to)}
 const range=11+21*power,d=to.clone().sub(from);if(d.length()>range)to=from.clone().addScaledVector(d.normalize(),range);
 const flat=to.clone().sub(from),speed=15+13*power,t=Math.max(.15,flat.length()/speed);
 const v=flat.divideScalar(t);v.y+=.5*PLAYER_G*t;return {from,v};
}
function showArc(plan){
 const q=plan.from.clone(),v=plan.v.clone();let n=0,landed=false;
 for(let i=0;i<ARC_PTS*2&&n<ARC_PTS;i++){const dt=.022;q.addScaledVector(v,dt);v.y-=PLAYER_G*dt;if(L.wind)v.x+=wind*dt*.55;
  if(i%2===0){arcPos[n*3]=q.x;arcPos[n*3+1]=q.y;arcPos[n*3+2]=q.z;n++}
  if(q.y<.08||blocked(q.x,q.z,0,q.y)||enemies.some(e=>e.alive&&Math.hypot(q.x-e.g.position.x,q.z-e.g.position.z)<.64*e.size&&q.y<2.65*e.size)){landed=true;break}}
 arcGeo.setDrawRange(0,n);arcGeo.attributes.position.needsUpdate=true;arc.visible=true;
 landing.visible=landed;if(landed)landing.position.set(q.x,Math.max(.05,Math.min(q.y,3)),q.z);
}
function canThrow(){if(mode!=='play'||clock-lastFire<.28||duck)return false;if(!ammo){notify(L.ice&&onIce(player.g.position)?'No snow on the ice. Get to the bank to pack.':'Hold SPACE to pack snowballs');return false}return true}
function beginCharge(src,nx=0,ny=0){start();if(charging||!canThrow())return;charging=src;charge=0;aimN={x:nx,y:ny};$('power').hidden=false}
function release(){if(!charging)return;charging=null;$('power').hidden=true;if(!canThrow())return;
 const plan=planThrow(aimN.x,aimN.y,Math.max(.25,charge));const m=oval(scene,plan.from.x,plan.from.y,plan.from.z,.145,.145,.145,snow);
 shots.push({m,v:plan.v,friend:true,life:3.5,g:PLAYER_G});lastFire=clock;ammo--;noise=1;hud();sfx('throw',.6+charge*.6)}
function windArrows(){if(!L.wind)return;const n=Math.round(Math.abs(wind)/L.wind*3);$('windDir').textContent=n?(wind>0?'►'.repeat(n):'◄'.repeat(n)):'·'}
function stepToward(e,tx,tz,spd,dt){const ep=e.g.position,dx=tx-ep.x,dz=tz-ep.z,d=Math.hypot(dx,dz);if(d<.15)return true;const s=Math.min(d,spd*dt);walk(e.g,dx/d*s,dz/d*s);e.g.rotation.y=Math.atan2(-dx,-dz);return false}
function turnToward(e,angle,rate){const T=Math.PI*2,by=((angle-e.g.rotation.y)%T+T*1.5)%T-Math.PI;e.g.rotation.y+=THREE.MathUtils.clamp(by,-rate,rate)}
function patrol(e,dt){
 const ep=e.g.position,P=e.patrol;
 if(P?.circle){const [cx,cz,r,spd,ph]=P.circle,a=clock*spd+ph;stepToward(e,cx+Math.sin(a)*r,cz+Math.cos(a)*r,Math.abs(spd)*r*1.15,dt)}
 else if(P?.path){const pt=P.path[e.pi%P.path.length];if(stepToward(e,pt[0],pt[1],1.1,dt))e.pi++}
 else{const gx=e.x+Math.sin(clock*.43+e.x)*1.6;walk(e.g,THREE.MathUtils.clamp(gx-ep.x,-dt*.65,dt*.65),0);e.g.rotation.y=Math.sin(clock*.45+e.x)*2.6}
}

/* ---------- Knockdowns: first time a guard gets back up, second time they stay down ---------- */
const GETUP_TIME=20;
function setBeam(e,on){for(const c of e.g.children)if(c.material===beamMat||c.material===poolMat)c.visible=on}
function knockDown(e,v){
 e.knocks++;e.down=0;e.downFor=0;e.rise=undefined;e.mark.visible=false;e.alert=0;e.sus=0;
 e.g.rotation.y=Math.atan2(v.x,v.z);setBeam(e,false);
 if(e.dizzy)e.g.remove(e.dizzy);
 e.dizzy=group(e.g,0,.55,1.95);for(let i=0;i<3;i++){const a=i*Math.PI*2/3;glowBall(e.dizzy,Math.sin(a)*.42,0,Math.cos(a)*.42,.08,'#ffe27a')}e.dizzy.visible=false;
 burst(e.g.position.clone().add(vec(0,1,0)),10);
 if(e.knocks>=2)notify('Guard is out for good!');
}
function pose(e,k){e.body.rotation.x=k*Math.PI/2;e.body.position.y=k*.28;e.legs.forEach((l,i)=>l.rotation.x=-k*(.5+i*.25))}
function animateDowned(dt){for(const e of enemies){if(e.down===undefined)continue;
 if(e.down<1){e.down=Math.min(1,e.down+dt*2.6);const t=e.down;pose(e,t<.75?(t/.75)**2:1-Math.sin((t-.75)/.25*Math.PI)*.08);
  if(t===1){e.dizzy.visible=true;burst(e.g.position.clone().add(vec(0,.3,0)),6);if(e.g.position.distanceTo(player.g.position)<25)sfx('thud')}continue}
 e.downFor+=dt;e.dizzy.rotation.y+=dt*4;
 if(e.knocks>=2){if(e.downFor>3)e.dizzy.visible=false;continue}
 const left=GETUP_TIME-e.downFor;
 if(left<3&&e.rise===undefined){e.body.rotation.z=Math.sin(e.downFor*18)*.08*(3-left)}
 if(left<=0){if(e.rise===undefined){e.rise=0;e.body.rotation.z=0;e.dizzy.visible=false;if(e.g.position.distanceTo(player.g.position)<22)sfx('getup')}
  e.rise=Math.min(1,e.rise+dt*1.6);pose(e,1-e.rise);
  if(e.rise===1){e.down=undefined;e.alive=true;e.sus=.85;e.cd=1.5;setBeam(e,true);notify('A guard got back up!')}}
}}

/* ---------- Main update ---------- */
function tick(dt){
 const p=player.g.position,V=L.vision;duck=keys.has('Space');aim=keys.has('Enter')||keys.has('Mouse2');levelTime+=dt;
 if(Math.floor(levelTime)!==shownSecond){shownSecond=Math.floor(levelTime);$('timer').textContent=fmt(levelTime)}
 if(L.wind){const sign=Math.sin(clock*.21)>0?1:-1;const target=sign*L.wind*(.55+.45*Math.sin(clock*.9));wind+=(target-wind)*Math.min(1,dt*.8);windArrows()}
 let turn=(keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0);yaw+=turn*dt*(aim?1:1.9);
 let f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),s=Number(keys.has('KeyD')||keys.has('KeyX'))-Number(keys.has('KeyA')||keys.has('KeyZ'));
 const rate=(duck?1.8:4.8)/Math.max(1,Math.hypot(f,s)),wx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*rate,wz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*rate;
 const icy=L.ice&&onIce(p);
 if(icy){const grip=Math.min(1,dt*.9);pvel.x+=(wx-pvel.x)*grip;pvel.z+=(wz-pvel.z)*grip;if(!iceWarned&&pvel.length()>1){iceWarned=true;notify('Whoa, slippery!')}}else pvel.set(wx,0,wz);
 const [mx,mz]=walk(player.g,(pvel.x+(L.wind&&!duck?wind*.16:0))*dt,pvel.z*dt);if(!mx)pvel.x*=.2;if(!mz)pvel.z*=.2;
 player.legs.forEach((leg,i)=>leg.rotation.x=(f||s)&&!icy?Math.sin(clock*11+i*Math.PI)*.39:(icy&&(f||s)?.25*(i?1:-1):0));
 if(duck&&ammo<6&&!icy){pack+=dt;if(pack>.35){ammo++;pack=0;hud();sfx('crunch')}}else pack=0;
 if(duck&&icy&&ammo<6&&msgTime<=0)notify('No snow on the ice. Get to the bank to pack.');
 const ctrl=keys.has('ControlLeft')||keys.has('ControlRight');
 if(ctrl&&!charging)beginCharge('key');else if(!ctrl&&charging==='key')release();
 if(charging){if(duck){charging=null;$('power').hidden=true}else{charge=Math.min(1,charge+dt/.9);$('powerFill').style.width=Math.round(charge*100)+'%'}}
 noise=Math.max(0,noise-dt);hurt=Math.max(0,hurt-dt);player.body.visible=hurt<=0||Math.floor(hurt*9)%2===0;
 updateCamera();
 if((charging||aim)&&ammo&&!duck)showArc(planThrow(charging?aimN.x:0,charging?aimN.y:0,charging?Math.max(.25,charge):.25));else arc.visible=landing.visible=false;
 for(const e of enemies){if(!e.alive)continue;
 const ep=e.g.position,dist=ep.distanceTo(p),from=ep.clone().add(vec(0,1.78*e.size,0)),target=p.clone().add(vec(0,duck?.67:1.34,0));e.cd-=dt;
 if(e.kind){e.update(e,dt,p,dist,from,target);continue}
 if(e.snow)turnToward(e,Math.atan2(p.x-ep.x,p.z-ep.z),dt*.8);
 else{
 const direction=Math.atan2(ep.x-p.x,ep.z-p.z),inCone=Math.cos(direction-e.g.rotation.y)>V.cos,sight=duck?V.duck:V.range;
 const looks=inCone&&dist<sight*1.4&&clearSight(from,target),spotted=looks&&dist<sight;
 const heard=dist<(noise?V.noise:(f||s)&&!duck?V.hear:1.7);
 if(e.alert>0){if(spotted||heard&&noise)e.alert=4;else if((e.alert-=dt)<=0){e.alert=0;e.sus=.6}}
 else{const was=e.sus;
  if(spotted)e.sus+=dt*(dist<4?6:1.5);else if(looks)e.sus+=dt*.6;else if(heard)e.sus+=dt*(noise?3.2:1.4);else e.sus-=dt*.3;
  e.sus=THREE.MathUtils.clamp(e.sus,0,1);
  if(was<=0&&e.sus>0&&dist<26)sfx('sus');
  if(e.sus>=1){e.alert=4;e.sus=0;sfx('alert')}}
 if(e.alert>0){e.g.rotation.y=direction;if(e.chase){if(dist>3.2){const ux=(p.x-ep.x)/dist,uz=(p.z-ep.z)/dist,st=dt*2.6,[mx,mz]=walk(e.g,ux*st,uz*st);if(!mx&&!mz||!mx&&Math.abs(ux)>.7||!mz&&Math.abs(uz)>.7){e.side??=1;const [sx,sz]=walk(e.g,-uz*st*e.side,ux*st*e.side);if(!sx&&!sz)e.side=-e.side}}}else if(dist>6&&dist<16)walk(e.g,(p.x-ep.x)/dist*dt*.9,(p.z-ep.z)/dist*dt*.9)}
 else if(e.sus>0)turnToward(e,direction,dt*(1+e.sus*2));
 else patrol(e,dt);
 const icon=e.alert>0?alertMat:e.sus>0?susMat:null;e.mark.visible=!!icon;if(icon){e.mark.material=icon;const k=e.alert>0?.8:.5+e.sus*.35;e.mark.scale.set(k,k,1)}
 e.shadow.position.set(ep.x,.015,ep.z);
 }
 const range=e.snow?(e.boss?(L.bossRange||16):12):17;
 if(dist<range&&e.cd<=0&&(e.snow||e.alert>0)&&clearSight(from,target)){
  const volley=e.boss?(L.bossVolley||3):1;for(let v=0;v<volley;v++){const t=target.clone();t.x+=(rand()-.5)*1.2+(v-(volley-1)/2)*1.1;t.z+=(rand()-.5)*1.2;launch(from,t,false)}
  e.cd=(e.snow?L.snowCd:L.guardCd)+rand()*2;if(dist<20)sfx('throw',.35);
 }}
 for(let i=shots.length-1;i>=0;i--){const b=shots[i],q=b.m.position;q.addScaledVector(b.v,dt);b.v.y-=b.g*dt;if(L.wind)b.v.x+=wind*dt*.55;b.life-=dt;let done=q.y<.08||blocked(q.x,q.z,0,q.y)||b.life<=0,quiet=b.life<=0;
 if(!done&&b.friend){for(const e of enemies){if(!e.alive)continue;if(Math.hypot(q.x-e.g.position.x,q.z-e.g.position.z)<.64*e.size&&q.y>0&&q.y<2.65*e.size){done=quiet=true;burst(q,12);
  if(--e.hp>0){sfx('boss');notify((e.label||'Big Frosty')+': '+e.hp+' more hit'+(e.hp>1?'s':''));if(!e.kind)e.g.children[0].scale.setScalar(e.size*(.85+e.hp*.05));break}
  e.alive=false;if(e.snow){sfx('hitSnowman');e.g.visible=e.shadow.visible=false;kills++;hud();if(kills===total)dialog('win')}else if(e.kind){e.g.visible=false;if(e.shadow)e.shadow.visible=false;sfx('boss');e.onDown?.(e)}else{e.hp=1;sfx('splat');knockDown(e,b.v)}break}}}
 else if(!done&&!b.friend&&!hurt&&Math.hypot(q.x-p.x,q.z-p.z)<.5&&q.y<(duck?1.5:2.55)){done=quiet=true;damage('Hit! Find cover')}
 if(done){burst(q,3);if(!quiet){const d=q.distanceTo(p);if(d<18)sfx('splat',.6*(1-d/18))}scene.remove(b.m);shots.splice(i,1)}
 }
 animateDowned(dt);for(const h of hazards)h.update(dt,p);
 for(let i=puffs.length-1;i>=0;i--){const a=puffs[i];a.m.position.addScaledVector(a.v,dt);a.v.y-=8*dt;if((a.life-=dt)<0){scene.remove(a.m);puffs.splice(i,1)}}
}
const MAX_FLAKES=1800,flakes=new Float32Array(MAX_FLAKES*3);
for(let i=0;i<flakes.length;i+=3){flakes[i]=(rand()-.5)*52;flakes[i+1]=rand()*23;flakes[i+2]=(rand()-.5)*58-8}
const particles=new THREE.BufferGeometry();particles.setAttribute('position',new THREE.BufferAttribute(flakes,3));const snowfall=new THREE.Points(particles,new THREE.PointsMaterial({color:0xffffff,size:.043,transparent:true,opacity:.82}));snowfall.frustumCulled=false;scene.add(snowfall);

/* ---------- Input ---------- */
const handled=new Set(['KeyW','KeyA','KeyS','KeyD','KeyX','KeyZ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ControlLeft','ControlRight','Enter']);
window.addEventListener('keydown',e=>{
 if(mode==='title'){if(e.code==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();play()}return}
 if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
 if(!handled.has(e.code)||!['ready','play'].includes(mode)||e.metaKey||e.altKey)return;if(e.target.tagName==='BUTTON'&&e.code==='Enter')return;e.preventDefault();start();keys.add(e.code)});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();if(mode==='play')pause()});
const canvas=renderer.domElement;let pointer=null;
const toN=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2]};
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{if(!['ready','play'].includes(mode))return;arena.focus();start();canvas.setPointerCapture(e.pointerId);pointer={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,drag:false};if(e.button===2)keys.add('Mouse2');else if(e.button===0)beginCharge('mouse',...toN(e))});
canvas.addEventListener('pointermove',e=>{if(!pointer)return;if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>6&&!pointer.drag){pointer.drag=true;if(charging==='mouse'){charging=null;$('power').hidden=true}}
 if(pointer.drag){yaw-=(e.clientX-pointer.lastX)*.005;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-pointer.lastY)*.003,-.55,.55)}else if(charging==='mouse')[aimN.x,aimN.y]=toN(e);pointer.lastX=e.clientX;pointer.lastY=e.clientY});
canvas.addEventListener('pointerup',e=>{if(charging==='mouse'&&e.button===0)release();pointer=null;keys.delete('Mouse2')});
canvas.addEventListener('pointercancel',()=>{pointer=null;keys.delete('Mouse2');if(charging==='mouse'){charging=null;$('power').hidden=true}});
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);start();keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key)}
$('sound').onclick=()=>{sound=!sound;$('soundText').textContent=sound?'SOUND ON':'SOUND OFF';$('soundIcon').textContent=sound?'◖))':'◖×';$('sound').setAttribute('aria-pressed',sound);if(sound)sfx('click')};
$('pause').onclick=pause;$('resume').onclick=resume;$('restart').onclick=()=>{reset();arena.focus()};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await arena.requestFullscreen()}catch{notify('Fullscreen unavailable in this browser')}};
new ResizeObserver(()=>{const w=arena.clientWidth,h=arena.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}).observe(arena);
// ?level=3 opens the menu on that level, even if it is still locked (handy for testing).
showTitle(forced>=1&&forced<=LEVELS.length?forced:Math.min(save.unlocked,LEVELS.length));let previous=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.04,(now-previous)/1000);previous=now;
 if(mode==='play'||mode==='ready'||mode==='title'){clock+=dt;if(mode==='play')tick(dt);else{if(mode==='title')yaw=L.start[2]+Math.sin(clock*.18)*.45;updateCamera()}
  const F=L.flakes,cp=camera.position,drift=F.drift+wind*.9;
  for(let i=0;i<F.n*3;i+=3){flakes[i+1]-=dt*F.fall;flakes[i]+=dt*drift;
   if(flakes[i+1]<0){flakes[i+1]=23;flakes[i]=cp.x+(rand()-.5)*52;flakes[i+2]=cp.z+(rand()-.5)*58-10}
   if(flakes[i]>cp.x+26)flakes[i]-=52;else if(flakes[i]<cp.x-26)flakes[i]+=52}
  particles.attributes.position.needsUpdate=true}
 updateWindSound();
 if(msgTime>0&&(msgTime-=dt)<=0)$('notice').textContent='';renderer.render(scene,camera)}
requestAnimationFrame(frame);
