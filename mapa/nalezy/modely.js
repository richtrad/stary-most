import * as T from 'three';
import {createCar,createRTO} from '../vozidla/modely.js';
import {buildCanopyStands} from '../mesto/porosty.js';
import {hasCrowns} from '../vzhled.js';

const rad=Math.PI/180, V=(...p)=>new T.Vector3(...p);
const iron=0x46534d,bronze=0x476259,stone=0xc6b69b,light=0xffefbc,glass=0x354851,oak=0x855937,green=0x6d9145;
const kinds={car:'doprava',bus:'doprava',scooter:'doprava',van:'doprava',tram:'doprava',double:'svetla',lamp:'svetla',lantern:'svetla',wall:'svetla',shrub:'zelen',hedge:'zelen',crown:'zelen',pollard:'zelen'};
function model(r) {
 const g=new T.Group(),m=r.model,len=r.length||2;
 const put=(geo,color,x=0,y=0,z=0,part='body')=>{
   const a=new T.Mesh(geo,new T.MeshBasicMaterial({color}));a.position.set(x,y,z);a.userData.part=part;g.add(a);return a;
 };
 const box=(w,h,d,x,y,z,c=iron,part)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,part);
 const pole=(x,z,a,b,r1,r2,c=iron,n=9,part)=>put(new T.CylinderGeometry(r2,r1,b-a,n),c,x,(a+b)/2,z,part);
 const ball=(x,y,z,w,h,d,c,part,detail=0)=>{const a=put(new T.IcosahedronGeometry(1,detail),c,x,y,z,part);a.scale.set(w,h,d);return a};
 const rod=(a,b,t,c=iron,part)=>{const u=V(...a),v=V(...b),dir=v.clone().sub(u);
   const p=put(new T.CylinderGeometry(t*.9,t,dir.length(),6),c,...u.lerp(v,.5).toArray(),part);p.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return p};
 const arc=(a,b,c,t=.035,mat=iron)=>{const pts=new T.QuadraticBezierCurve3(V(...a),V(...b),V(...c)).getPoints(7);for(let i=1;i<pts.length;i++)rod(pts[i-1].toArray(),pts[i].toArray(),t,mat)};
 if(m==='car'||m==='bus')g.add(m==='car'?createCar(r.color):createRTO(r.color));
 if(m==='double'||m==='lamp'||m==='lantern'||m==='wall'){
   let old=m==='lantern',wall=m==='wall',h=old?5.4:wall?5.3:m==='lamp'?7.5:8.6;
   if(!wall){
    pole(0,0,0,.24,.31,.25,iron);pole(0,0,.22,1.05,.2,.13,old?bronze:0x813e34);pole(0,0,1,h,.11,.053,iron);
    for(const y of [.29,1.01,1.14,h-.36])pole(0,0,y,y+.09,y<2?.16:.106,y<2?.16:.106,old?bronze:stone);
   }
   if(old){
    arc([0,h-.2,0],[.12,h+1.15,0],[.84,h+.85,0],.047,bronze);
    arc([.84,h+.85,0],[1.24,h+.8,0],[1.12,h+.25,0],.043,bronze);
    arc([0,h-.5,0],[.8,h+.1,0],[.25,h+.6,0],.032,bronze);
    pole(1.12,0,h-.15,h+.27,.042,.04);pole(1.12,0,h-.19,h+.03,.33,.06,bronze);
    ball(1.12,h-.33,0,.19,.24,.19,light,undefined,1);pole(1.12,0,h-.58,h-.52,.075,.15,bronze);
   }else if(m==='double'){
    for(const k of [-1,1]){
     arc([0,h-.8,0],[k*.25,h+.35,0],[k*2.15,h+.7,0],.049);
     rod([0,h-.64,0],[k*1.52,h+.4,0],.026);
     pole(k*1.69,0,h+.25,h+.58,.038,.038);
     ball(k*1.69,h+.26,0,.48,.12,.19,iron);ball(k*1.69,h+.14,0,.36,.15,.15,light,undefined,1);
    }
   }else{
    if(wall){box(.13,.5,.18,0,h-.27,0);rod([-.57,h-.4,0],[0,h-.4,0],.065)}
    arc([0,h-.43,0],[.08,h+.26,0],[1.64,h+.46,0],.047);
    ball(1.7,h+.44,0,.56,.145,.2,iron);ball(1.7,h+.35,0,.51,.1,.18,light,undefined,1);
   }
 }
 if(m==='periodPole'){
   pole(0,0,0,.24,.31,.26,stone,10);
   pole(0,0,.24,.42,.22,.185,bronze);
   pole(0,0,.42,1.24,.162,.102,iron);
   pole(0,0,1.24,6.65,.094,.052,iron);
   for(const y of [.5,1.21,1.35,5.94,6.42])pole(0,0,y,y+.07,y<2?.166:.088,y<2?.135:.087,bronze);
   pole(0,0,6.56,6.87,.124,.21,bronze,8);
   pole(0,0,6.88,7.23,.16,.217,0xf6e8bd,6);
   pole(0,0,7.22,7.43,.272,.048,bronze,8);
   ball(0,7.46,0,.054,.083,.054,iron);
 }
 if(m==='squarePaving'){
   const stonePatch=(ring,y,c)=>{
    const shape=new T.Shape(ring.slice(0,-1).map(([x,z])=>new T.Vector2(x-r.at[0],r.at[1]-z)));
    put(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),c,0,y,0,'paving');
   };
   stonePatch(r.footprint,-.023,0xd2c6af);
   for(const [tone,ring] of r.pavers)stonePatch(ring,-.011,[0xb0a897,0xb6ab99,0xb4a995][tone]);
 }
 if(m==='crown'||m==='pollard'||m==='hedge'||m==='shrub'){
  if(m==='hedge'||m==='shrub'){
   const n=m==='hedge'?Math.ceil(len/.87):1;
   for(let j=0;j<n;j++){
    const x=m==='hedge'?-len/2+(j+.5)*len/n:0;
    pole(x,0,0,.7,.06,.025,oak);
    for(const k of [-1,1])rod([x,.11,0],[x+k*.28,.69,k*.3],.036,oak,'twig');
    ball(x,m==='hedge'?.65:.88,Math.sin(j)*.1,m==='hedge'?.81:1.04,m==='hedge'?.64:.92,(r.wide||1.7)*.56,j%3===0?0x60843e:0x71964b,'leaf',1);
   }
  }else{
   const cut=m==='pollard';pole(0,0,0,cut?2.54:2.86,cut?.29:.16,cut?.17:.09,oak);
   for(let k=0;k<6;k++){
    const a=2.4*k,x=Math.cos(a),z=Math.sin(a),h=2.75+(k%3)*.33;
    rod([0,2.1,0],[x,h,z],.085,oak);
    for(const s of [-1,1])rod([x*.86,h-.15,z*.86],[x+s*.33,h+.87,z+s*.24],.032,oak,'twig');
    ball(x*.75,h+.35,z*.75,cut?.52:1.36,cut?.57:1.45,cut?.62:1.25,k%2?0x699148:0x537a3e,'leaf',1);
   }
  }
 }
 if(m==='rail'||m==='fence'){
  const n=Math.ceil(len/(m==='rail'?2.8:4));
  for(let k=0;k<=n;k++){let x=-len/2+len*k/n;
   if(m==='rail')pole(x,0,0,1.02,.04,.033);
   else{box(.42,1.85,.42,x,.925,0,stone);box(.53,.12,.53,x,1.87,0,stone);pole(x,0,1.91,2.3,.35,.01,0xbfae8c,4).rotation.y=Math.PI/4}
  }
  if(m==='rail'){for(let y of [.49,1])box(len,.05,.056,0,y,0)}
  else{box(len,.42,.3,0,.21,0,stone);box(len,.065,.05,0,1.5,0);for(let x=-len/2;x<len/2;x+=.23)box(.027,1.24,.027,x,.99,0)}
 }
 if(m==='grate'){box(.74,.026,.48,0,.016,0);for(let x=-.31;x<.35;x+=.092)box(.047,.012,.39,x,.034,0,0x151f1f)}
 if(m==='cross'){for(let x=-len/2+.24;x<len/2;x+=.88)box(.46,.018,3.8,x,.01,0,0xefe9d6)}
 if(m==='island'){
  box(len,.137,r.wide,0,.068,0,0xa49982);
  box(len-.17,.04,r.wide-.2,0,.142,0,0xd1c4ac);
 }
 if(m==='bed'){
  pole(0,0,0,.18,len/2,len/2,stone,36).scale.z=r.wide/len;
  pole(0,0,.17,.23,len/2-.23,len/2-.23,green,36,'grass').scale.z=(r.wide-.17)/len;
  const star=new T.Shape();
  for(let j=0;j<10;j++){const a=j*Math.PI/5+Math.PI*.5,d=j%2?1.57:3.88;star[j?'lineTo':'moveTo'](Math.cos(a)*d,Math.sin(a)*d)}
  star.closePath();put(new T.ShapeGeometry(star),0xad4f34,0,.25,0).rotation.x=-Math.PI/2;
 }
 if(m==='board'){box(1.32,2.06,.12,0,2.02,0,iron);for(const d of [-1,1]){box(1.14,1.87,.01,0,2.02,d*.068,0xe9ddc3);pole(d*.53,0,0,1.1,.043,.043)}}
 if(m==='stall'){
  const table=r.variant%3?oak:0xa07649;
  for(let a of [-1,1])for(let b of [-1,1])box(.095,.88,.095,a*1.13,.45,b*.405,table);
  for(let k=-2;k<=2;k++)box(2.7,.095,.2,0,.9,k*.214,table);
  for(let k=0;k<3;k++){
   let x=(k-1)*.84;
   box(.73,.15,.72,x,1,0,0xb98951);
   for(let i=0;i<8;i++)ball(x+(i%4-1.5)*.167,1.12,(Math.floor(i/4)-.5)*.25,.13,.11,.13,[0xa8a054,0x839043,0xba5a31,0xc0a052][(k+r.variant)%4])
  }
 }
 if(m==='round'){
  if(r.zone==='siroka')rod([.72,3.7,0],[0,3.7,0],.032);
  else pole(0,0,0,2.43,.04,.04);
  const y=r.zone==='siroka'?3.57:2.4;
  for(const [z,d,c] of [[0,.35,0x994431],[.037,.27,0xf2e5cf]]){const face=pole(0,0,y-.022,y+.022,d,d,c,20);face.rotation.x=Math.PI/2;face.position.z=z}
 }
 if(m==='sign'){pole(0,0,0,3,.048,.045);for(let i=0;i<3;i++){const a=i%2?1:-1;box(1.34,.27,.055,a*.38,2.1+i*.36,0,0xe3d8b8);box(.2,.2,.059,a*1.05,2.1+i*.36,0,0xe3d8b8).rotation.z=Math.PI/4}}
 if(m==='bench'){for(const k of [-1,1])for(const l of [-1,1])box(.065,.48,.065,k*.73,.24,l*.215);for(let j=-1;j<2;j++)box(2,.079,.163,0,.49,j*.183,oak)}
 if(m==='chain'||m==='column'||m==='fountain'){
  if(m==='column'){box(9,.21,9,0,.105,0,stone);box(8.5,.15,8.5,0,.26,0,green,'grass');for(let j=0;j<18;j++){const a=2*j*Math.PI/18;ball(3.43*Math.cos(a),.58,3.43*Math.sin(a),.75,.41,.8,green,'leaf')}}
  if(m==='fountain'){for(const [a,b,d,c] of [[0,.19,2.8,stone],[.19,.7,2.43,stone],[.7,.79,2.56,0xd1c8b3],[.79,.815,2.29,0x678e95]])pole(0,0,a,b,d,d,c,20)}
  const base=m==='column'?1.64:.77,h=m==='column'?10:m==='chain'?3.8:1.97;
  for(let j=0;j<3;j++)pole(0,0,.35+j*.21,.59+j*.21,base*(1.38-j*.16),base*(1.38-j*.16),stone,8);
  pole(0,0,.92,h*.76,base*.71,base*.53,0xa5967a,8);pole(0,0,h*.76,h,base*.36,base*.26,stone);
  pole(0,0,h,h+.28,base*.5,base*.55,stone);ball(0,h+.57,0,base*.3,.4,base*.3,0xb5a076);
  if(m==='chain')for(let j=0;j<8;j++){
    const at=i=>[1.46*Math.cos(i*Math.PI/4),.62,1.46*Math.sin(i*Math.PI/4)],p=at(j),q=at(j+1);
    pole(p[0],p[2],0,.73,.11,.085,stone);arc(p,[(p[0]+q[0])/2,.12,(p[2]+q[2])/2],q,.02)
  }
 }
 if(m==='tram'||m==='van'){
   const tram=m==='tram',d=tram?10.4:4.54,w=tram?2.23:1.9,c=tram?0x8c4336:0x70827a;
   box(w*.86,.31,d*.91,0,.49,0,iron);
   box(w,tram?1.09:.78,d,0,tram?1.12:.9,0,c);
   box(w-.085,tram?1.12:.96,d-.08,0,tram?2.12:1.67,0,0xe7dcbf);
   box(w+.05,.22,d+.05,0,tram?2.79:2.22,0,tram?0x6a665b:0x9ca89c);
   for(const s of [-1,1]){
    for(const z of [-d*.3,d*.3])pole(s*(w/2-.13),z,.23,.47,.35,.35,0x353330,12).rotation.z=Math.PI/2;
    box(w-.29,tram?.81:.67,.04,0,tram?2.13:1.71,s*(d/2-.025),glass);
    if(tram)for(let k=-4;k<=4;k++)box(.046,.8,.93,s*(w/2-.035),2.13,k*1.1,glass);
    else box(.055,.65,1.08,s*(w/2-.036),1.71,-1.47,glass);
    for(const i of [-1,1])ball(.64*i,1.1,s*d/2,.095,.095,.07,light);
    if(tram){rod([.52*s,2.95,0],[.52*s,3.8,1.23],.047);rod([.52*s,3.8,1.23],[.52*s,4.7,.1],.047);rod([s*.72,4.7,.1],[0,4.7,.1],.05)}
   }
   if(tram)for(const x of [-.54,.54])box(.065,.024,13,x,.015,0,iron);
 }
 if(m==='scooter'){
  for(const x of [-.61,.61]){
    pole(x,0,.15,.3,.22,.22,0x333333,14).rotation.x=Math.PI/2;
    pole(x,0,.14,.31,.12,.12,0xb7bdba,14).rotation.x=Math.PI/2;
  }
  ball(.42,.46,0,.5,.24,.24,0x4686ad,undefined,1);box(.78,.1,.36,.33,.7,0,0x543b32);
  box(1,.08,.32,0,.29,0,0x497e9a);rod([-.64,.28,0],[-.44,1.04,0],.065,0x5589a6);
  box(.1,.55,.44,-.49,.62,0,0x4a81a6).rotation.z=-.29;
  rod([-.44,1.05,-.36],[-.44,1.05,.36],.035);
  ball(-.55,1.04,0,.116,.094,.1,light,undefined,1);
 }
 g.position.set(r.at[0],(r.zone==='brana'?.135:.079)+(r.up||0),r.at[1]);g.rotation.y=-rad*r.angle;return g;
}
// Preserve one picking index per original record after merging by material behaviour.
export function addObservations(scene,data,appearance,redraw) {
 if(!data)return null;
 const geometry=new Map(),tmp=V(),batches=[],items=new Map(),points=new Map();
 function storeMesh(root,r,layer,source){
  items.set(r.id,r);root.updateMatrixWorld(true);
  root.traverse(o=>{
   if(!o.isMesh)return;
   const g=o.geometry,vert=g.getAttribute('position'),ix=g.index;
   // Separate mutually exclusive historical samples before merging the geometries.
   const period=r.comparison?'older':r.zone==='mir'&&r.model!=='column'?'later':'shared';
   const part=o.userData.part||'body',key=layer+'/'+part+'/'+source+'/'+period;
   if(!geometry.has(key))geometry.set(key,{layer,part,source,period,coords:[],colors:[],ends:[]});
   const batch=geometry.get(key);
   const multi=Array.isArray(o.material),groups=multi?g.groups:[{start:0,count:ix?.count??vert.count,materialIndex:0}];
   for(const range of groups){
    const c=multi?o.material[range.materialIndex].color:o.material.color;
    for(let i=range.start;i<range.start+range.count;i++){
     tmp.fromBufferAttribute(vert,ix?ix.getX(i):i).applyMatrix4(o.matrixWorld);
     batch.coords.push(tmp.x,tmp.y,tmp.z);batch.colors.push(c.r,c.g,c.b);
    }
   }
   const end=batch.coords.length/9;
   if(batch.ends.at(-1)?.record===r)batch.ends.at(-1).end=end;else batch.ends.push({end,record:r});
   g.dispose();
  });
 }
 for(const r of data.objects){
  const g=model(r);storeMesh(g,r,kinds[r.model]||'mesto',r.tile?'ortho':'photo');
  const box=new T.Box3().setFromObject(g);
  points.set(r.id,{box,center:box.getCenter(V())});
 }
 const woods=data.areas.filter(s=>s.canopyPoints?.length).map(s=>({...s,canopyGroupId:s.id}));
 const stands=buildCanopyStands(woods,appearance);scene.add(stands.root);
 for(const r of data.areas){
   const g=new T.Group();
   for(const part of r.parts){
     const path=ring=>ring.map(([x,z])=>new T.Vector2(x,-z));
     const shape=new T.Shape(path(part[0]));
     for(const hole of part.slice(1))shape.holes.push(new T.Path(path(hole)));
     const c={zahony:0xad936a,zahrada:0x95ac66,porost:0x69874d,sad:0x9caf69,upravena_plocha:0xb6b78a}[r.kind];
     const o=new T.Mesh(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:c}));
     o.position.y=.097;o.userData.part='grass';g.add(o)
   }
   storeMesh(g,r,r.canopyPoints?'porost':'zahrady','ortho');
   const box=new T.Box3().setFromObject(g);points.set(r.id,{box,center:box.getCenter(V())});
 }
 for(const b of geometry.values()){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(b.coords,3));geo.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));
   geo.computeVertexNormals();geo.computeBoundingSphere();
   const material=new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true,vertexColors:true});
   const m=new T.Mesh(geo,material);m.castShadow=b.part!=='grass'&&b.part!=='paving';m.receiveShadow=true;m.name='Nálezy · '+b.layer;
   if(['grass','leaf'].includes(b.part))appearance.tint(material,0xe4fdcd,{atlas:0xffb373,minimapa:0xffb05b});
   scene.add(m);batches.push({m,part:b.part,layer:b.layer,source:b.source,period:b.period,ends:b.ends})
 }
 geometry.clear();
 let groups=[],mode='crowns',quality='all',filter='all',selected=null;
 const outline=new T.Box3Helper(new T.Box3(),0xc98429);outline.visible=false;scene.add(outline);
 function comparedStreet(){
  return items.get(selected)?.comparison==='starsi-dlazba'&&(filter==='all'||filter==='photo')?110:null;
 }
 function visible(b){
  if(b.period!=='shared'&&(b.period==='older')!==!!comparedStreet())return false;
  if(b.source==='photo'&&filter==='ortho'||filter==='none'||filter==='photo'&&b.source==='ortho')return false;
  if(b.layer==='doprava'&&!groups.includes('vozidla'))return false;
  if(b.layer==='porost'&&!groups.includes('porost'))return false;
  if(b.layer==='zahrady'&&!groups.includes('zahrada')&&!groups.includes('zahon'))return false;
  if(b.layer==='zelen'||b.layer==='porost'){
   if(mode==='off'||quality==='distinct')return false;
   if(b.part==='twig'&&mode!=='branches')return false;
  }
  return b.part!=='leaf'||hasCrowns(mode);
 }
 function refresh(){
  for(const b of batches)b.m.visible=visible(b);
  stands.configure(mode,groups.includes('porost')&&(filter==='all'||filter==='ortho'),quality);
  const p=points.get(selected);
  outline.visible=!!p&&items.get(selected)?.model!=='squarePaving'&&batches.some(b=>b.m.visible&&b.ends.some(e=>e.record.id===selected));
  if(outline.visible)outline.box.copy(p.box).expandByScalar(.24);
  appearance.changed();redraw()
 }
 function destination(id,aspect){
  const tree=data.trees.find(t=>t.id===id);
  if(tree){
   const c=V(tree.at[0],tree.diameter*.7,tree.at[1]);
   return [c,c.clone().addScaledVector(V(.22,1,.65).normalize(),Math.max(20,tree.diameter*3.5)/Math.min(1,aspect))]
  }
  const o=items.get(id),z=data.zones[id]||(o?.model==='squarePaving'?data.zones.mir:null);if(!z&&!o)return null;
  const p=points.get(id),c=z?V(z.at[0],2.3,z.at[1]):p.center.clone();
  const size=z?z.span:Math.max(14,p.box.getSize(V()).length()*1.45);
  const dir=z?V(.22,1,.65):o.parts?V(.02,1,.21):V(.25,1,.69);
  if(id==='siroka'||o?.zone==='siroka')dir.set(-.86,.94,.52);
  if(o?.zone==='divadlo')dir.set(1,1,.24);
  if(o?.zone==='okruzni')dir.set(-.7,1,.8);
  const distance=size*1.34/Math.min(1,aspect);
  return [c,c.clone().addScaledVector(dir.normalize(),distance)]
 }
 function pick(ray){
  const h=ray.intersectObjects(batches.filter(b=>b.m.visible).map(b=>b.m),false)[0];
  const stand=stands.pick(ray);
  if(stand&&(!h||stand.distance<h.distance))return stand;
  if(h){const index=batches.find(b=>b.m===h.object).ends.find(e=>e.end>h.faceIndex);if(index)return {id:index.record.id,distance:h.distance}}
  return null;
 }
 return {destination,pick,comparedStreet,configure(next,id,mask){groups=next;selected=id;filter=mask;refresh()},season(next,q){if(next!==mode||q!==quality){mode=next;quality=q;refresh()}},
  inspect:project=>({selected,filter,batches:batches.filter(b=>b.m.visible).length,stands:stands.inspect(),items:[...points].map(([id,p])=>({id,screen:project(p.center),visible:batches.some(b=>b.m.visible&&b.ends.some(e=>e.record.id===id))}))})}
}
