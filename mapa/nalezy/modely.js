import * as T from 'three';
import {aerialTransport} from '../stanoviste.js?v=20261228-1';
import {createCar,createRTO} from '../vozidla/modely.js';
import {buildCanopyStands} from '../mesto/porosty.js';
import {hasCrowns} from '../vzhled.js';

const rad=Math.PI/180, V=(...p)=>new T.Vector3(...p);
const iron=0x46534d,bronze=0x476259,stone=0xc6b69b,light=0xffefbc,glass=0x354851,oak=0x855937,green=0x6d9145;
const kinds={hookPost:'svetla',longVehicle:'doprava',yardVehicle:'doprava',paleTree:'zelen',railCar:'doprava',fir:'zelen',sapling:'zelen',coachLamp:'svetla',postLamp:'svetla',brush:'zelen',periodSconce:'svetla',heritageTram:'doprava',bicycle:'doprava',pram:'doprava',flatbed:'doprava',saloon:'doprava',car:'doprava',bus:'doprava',scooter:'doprava',van:'doprava',tram:'doprava',double:'svetla',lamp:'svetla',lantern:'svetla',wall:'svetla',shrub:'zelen',hedge:'zelen',crown:'zelen',pollard:'zelen'};
Object.assign(kinds,{wallFluor:'svetla',streetFluor:'svetla'});
Object.assign(kinds,{globeWall:'svetla',gardenLantern:'svetla',tramShelter:'doprava',stopTrack:'doprava',yieldBack:'doprava'});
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
 // Úzká. Rozměry jsou odhady z archivní fotografie, rohy stěn z GIS.
 if(r.zone==='uzka'&&m!=='sidewalk'){
  if(m==='wall'){
   const y=r.high,w=-len/2-.16;
   box(.106,.48,.14,w+.025,y-.59,0);
   rod([w,y-.69,0],[w+.08,y-.65,0],.041);
   rod([w+.07,y-.69,0],[w+.07,y-.41,0],.034);
   arc([w+.07,y-.41,0],[w+.07,y,0],[w+.51,y,0],.034);
   rod([w+.51,y,0],[.34,y,0],.034);
   arc([.32,y,0],[.42,y,0],[.51,y-.1,0],.041);
   const cx=.736;
   ball(cx,y-.097,0,.443,.113,.182,0x596562,'body',1);
   ball(cx+.025,y-.173,0,.384,.079,.152,0xffedc4,'body',1);
   box(.72,.042,.25,cx,y-.052,0,0x848782);
   for(const x of [.46,1])pole(x,0,y-.05,y+.006,.021,.015);
  }
  if(m==='isolators'){
   const w=-len/2-.16,y=r.high;
   box(.075,.225,.113,w+.02,y-.054,0);
   rod([w,y,0],[len/2-.02,y,0],.034);
   if(r.caps===3||r.hanging){
    rod([w,y-.41,0],[w+.27,y-.32,0],.022);
    rod([w+.27,y-.32,0],[w+.27,y,0],.022);
    rod([w+.27,y,0],[w+.53,y,0],.022);
   }
   function cap(x,k){
    const y0=k>0?y:y-.365;
    if(k<0){
     rod([x-.119,y,0],[x-.119,y-.378,0],.016);
     rod([x-.119,y-.378,0],[x,y-.378,0],.015);
    }
    pole(x,0,y0-.012,y0+.154,.017,.016);
    pole(x,0,y0+.065,y0+.123,.061,.041,0xcac9b6);
    pole(x,0,y0+.124,y0+.189,.046,.031,0xf5ebca);
    pole(x,0,y0+.189,y0+.204,.024,.016);
   }
   for(let j=0;j<r.caps;j++)cap(len/2-.129-j*(r.caps===3?.319:.245),1);
   if(r.hanging)cap(len/2-.216,-1);
  }
  if(m==='cobbles'){
   // Místní souřadnice mají osu x podél čp. 35. Obruba sleduje protější stěnu.
   const rows=71,tones=[0x8e897e,0xaba598,0xa39d90,0xada599,0x918a7f,0x958d83,0x837b70],cs=tones.map(()=>[]),seams=[];
   let seed=35026;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const edge=u=>3.03-1.16*u;
   const quad=(t,a,b,c,d,h)=>t.push(a,h,c,a,h,d,b,h,c,b,h,c,a,h,d,b,h,d);
   for(let i=0;i<rows;i++){
    const a=len*(i/rows-.5),b=len*((i+1)/rows-.5),span=edge((i+1)/rows)+2.28;
    quad(seams,a,b,-2.28,span-2.28,.027);
    const n=Math.round(span/.264),step=span/n,shift=i%2*.5;
    for(let j=0;j<n+shift;j++){
     const z=-2.28+Math.max(0,j-shift)*step,zz=-2.28+Math.min(n,j+1-shift)*step;
     const gap=.009+rand()*.009;
     if(rand()<(z<-.97&&i>38?.18:.028))continue;
     quad(cs[Math.floor(rand()*cs.length)],a+gap,b-gap,z+gap,zz-gap,.04+rand()*.006);
    }
   }
   for(const [i,t] of [...cs,seams].entries()){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(t,3));geo.computeVertexNormals();
    put(geo,tones[i]||0x625e55,0,0,0,'paving');
   }
  }
  if(m==='rubble'){
   let seed=35035;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const tones=[0x89614f,0x927c65,0xbd8165,0xa1947e,0xbdab8d,0x846f5d];
   // Líc suti dosedá na kostky. Obě dřeva leží na stejném svahu po celé délce.
   const tilt=.279, half=.056, run=.78, low=.046;
   const by=low+run*Math.sin(tilt)+half*Math.cos(tilt), toe=-.014+run*Math.cos(tilt)-half*Math.sin(tilt);
   const taper=x=>Math.min(1,Math.max(0,(2.6-Math.abs(x))/1.86));
   const rise=(x,z)=>low+Math.max(0,toe-z)*Math.tan(tilt)*taper(x);
   const pile=[];
   for(const [a,b] of [[-2.6,-.74],[-.74,.74],[.74,2.6]]){
    const l=[a,rise(a,-.798),-.798],r0=[b,rise(b,-.798),-.798],u=[a,low,toe],v=[b,low,toe];
    const l0=[a,low,-.798],r1=[b,low,-.798];
    pile.push(...l,...u,...r0,...r0,...u,...v,...l0,...l,...r0,...l0,...r0,...r1);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pile,3));geo.computeVertexNormals();
   put(geo,0x927c65,0,0,0,'body');
   for(let i=0;i<139;i++){
    const x=(rand()-.5)*5,z=(rand()-.5)*1.32,s=.044+rand()*.082;
    if(Math.abs(Math.abs(x)-.486)<.146)continue;
    const h=rise(x,z)+.245*s;
    const o=ball(x,h,z,s*1.35,s*.83,s,tones[i%6]);o.rotation.y=rand()*3;
   }
   for(const x of [-.47,.5]){
    const beam=box(.198,half*2,run*2,x,by,-.014,0x79614b);beam.rotation.x=tilt;
   }
  }
  g.position.set(r.at[0],.079,r.at[1]);g.rotation.y=-rad*r.angle;return g;
 }

 if(m==='postLamp'||m==='coachLamp'){
  const wall=m==='coachLamp',h=wall?4.1:4.34,x=wall?.33:0;
  if(wall){
   const w=-len/2-.16;
   box(.065,.78,.15,w+.028,h-.28,0);
   rod([w,h-.31,0],[x,h-.31,0],.041);
   arc([w,h-.65,0],[w+.28,h-.45,0],[x,h-.31,0],.033);
   arc([w+.1,h-.31,0],[w+.11,h+.09,0],[w+.44,h-.1,0],.024);
   arc([w+.44,h-.1,0],[w+.56,h-.29,0],[w+.35,h-.26,0],.024);
   rod([w,h-.12,0],[w+.11,h-.31,0],.021);
  }else{
   pole(0,0,0,.24,.25,.215);pole(0,0,.24,1.05,.17,.12,bronze);
   pole(0,0,1.05,h-.29,.088,.05);
   for(const y of [.23,.96,1.08,h-.55])pole(0,0,y,y+.095,y<2?.17:.092,y<2?.17:.092,bronze);
  }
  pole(x,0,h-.33,h-.15,.052,.082);
  pole(x,0,h-.15,h,.07,.224,iron,6);
  pole(x,0,h-.02,h+.06,.232,.238,bronze,6);
  pole(x,0,h+.06,h+.61,.197,.278,0xffe6aa,6);
  for(let k=0;k<6;k++){
   const a=k*Math.PI/3,dx=Math.sin(a),dz=Math.cos(a);
   rod([x+.196*dx,h+.03,.196*dz],[x+.28*dx,h+.62,.28*dz],.023);
  }
  pole(x,0,h+.6,h+.66,.302,.309,iron,6);
  pole(x,0,h+.66,h+.84,.309,.083,bronze,6);
  pole(x,0,h+.84,h+.97,.076,.064);ball(x,h+1.01,0,.075,.08,.075,bronze);
 }
 if(m==='wireSet'){
  const end=len/2+.21;
  for(const a of [-1,1]){
   const x=a*(end-.044);
   if(r.zone==='siroka'){
    box(.069,1.02,.089,x,r.high+.35,0);
    if(a<0){
     for(const y of [0,.68])rod([x,r.high+y,0],[x,r.high+y,.55],.032);
    }
   }else box(.095,1.14,.135,x,r.high+.25,0);
   for(const y of [0,.16,.32,.76])rod([x,r.high+y,0],[x-.13*a,r.high+y,0],.048,0xcac1ab);
  }
  for(const y of [0,.16,.32,.76])arc([-end+.16,r.high+y,0],[0,r.high+y-.43,0],[end-.16,r.high+y,0],.014);
 }
 if(m==='isolators'){
  const w=-len/2-.16,y=r.high;
  box(.075,.73,.147,w+.03,y-.23,0);
  box(len+.16,.065,.09,-.08,y,0);
  rod([w,y-.49,0],[len/2-.19,y,0],.028);
  for(let j=0;j<(r.caps||5);j++){
   const x=w+.31+.305*j;
   pole(x,0,y,y+.19,.024,.021);
   pole(x,0,y+.105,y+.18,.067,.042,0xdedbc8);
   pole(x,0,y+.18,y+.248,.055,.038,0xf5ebca);
  }
 }
 if(m==='cobbles'){
  // Slightly offset courses in a single shallow pavement. Batch one triangle list per tone.
  box(len,.036,r.wide,0,.012,0,0x897f70,'paving');
  const tones=[0xa59c8d,0xb0a897,0xb3a99b,0xaea594,0xb2a58f],tris=tones.map(()=>[]);
  const rows=Math.round(len/.238),cols=Math.round(r.wide/.285),dz=r.wide/cols;
  for(let i=0;i<rows;i++){
   const a=-len/2+i*len/rows+.011,b=a+len/rows-.022,offset=i%2*.5;
   for(let j=0;j<cols+2*offset;j++){
    const c=-r.wide/2+Math.max(0,j-offset)*dz+.01,d=-r.wide/2+Math.min(cols,j+1-offset)*dz-.01;
    const h=.046,arr=tris[Math.abs(((i*73856093)^(j*19349663))%tones.length)];
    arr.push(a,h,c,a,h,d,b,h,c,b,h,c,a,h,d,b,h,d);
   }
  }
  for(const [i,t] of tris.entries()){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(t,3));put(geo,tones[i],0,0,0,'paving');
  }
 }
 if(m==='brush'){
  // A single patch with illustrative clumps. No point observations are inferred from the fill.
  for(let i=0;i<13;i++){
   const x=(i-6)*len/16,z=Math.sin(i*1.52)*.78,h=1.5+((i*53)%7)*.38;
   pole(x,z,0,h*.72,.066,.028,oak);
   for(const side of [-1,1]){
    rod([x,h*.26,z],[x+.72*side,h*.86,z+.63*side],.038,oak,'twig');
    ball(x+side*.42,h*.58,z+.28*side,.99,h*.51,1.12,[0x64863e,0x466738,0x759448,0x547846][(i+(side>0?2:0))%4],'leaf',1);
   }
   if(i%3===0)ball(x,h*.94,z,1.37,1.16,1.34,0x526d3e,'leaf',1);
  }
 }
 if(m==='pollard'&&r.spread){
  pole(0,0,0,2.38,.14,.088,oak);
  ball(0,2.55,0,.87,.82,1,0x537239,'leaf',1);
  for(let j=0;j<7;j++){
   const a=2*Math.PI*j/7,dx=Math.cos(a),dz=Math.sin(a),h=2.49+.21*(j%3);
   rod([0,1.84,0],[dx*.66,h,dz*.66],.078,oak);
   for(const k of [-1,1]){
    const x=dx*1.36-dz*k*.29,z=dz*1.36+dx*k*.29;
    rod([dx*.66,h,dz*.66],[x,h-.33,z],.035,oak,'twig');
    rod([x,h-.33,z],[x*1.04,h-.73,z*1.04],.019,oak,'twig');
   }
   ball(dx,h,dz,.85,.86,.88,[0x506f36,0x739449,0x668746][j%3],'leaf',1);
  }
 }
 if(m==='platform'){
   // U runs along the wall. The far side blends into the level ground of the atlas.
   const point=([u,v],h)=>[u-8,h,5-v],H=r.rise,P=r.profile;
   const face=(vertices,c,part='body')=>{
     const flat=[];
     for(let j=2;j<vertices.length;j++)flat.push(...vertices[0],...vertices[j-1],...vertices[j]);
     const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(flat,3));
     put(geo,c,0,0,0,part);
   };
   const end=i=>point(P[i],i===8||i===9?-.07:H);
   // Three paved strips share exact edges with the landing and the sloped back.
   face([end(0),end(1),point([-.137,7.5],H),point([-4.64,7.5],H)],0xccc1aa,'paving');
   face([end(2),end(3),end(4),point([8.19,7.5],H),point([-.137,7.5],H)],0xc9bea8,'paving');
   face([end(4),end(5),end(6),end(7),point([8.19,7.5],H)],0xc9bea8,'paving');
   face([point([-4.64,7.5],H),end(7),end(8),end(9)],0xbab39a,'paving');
   for(let i=0;i<8;i++){
     face([end(i),end(i+1),point(P[i+1],-.07),point(P[i],-.07)],0x999082);
   }
   face([end(0),point([-4.64,7.5],H),end(9),point(P[0],-.07)],0x999082);
   for(const u of [-2.4,1.3,4.7,8.1,11.5,14.9,18.3]){
     box(.028,.014,5.64,u-8,H+.003,1.05,0xb4a995,'paving');
   }
 }

 if(m==='stairs'){
   // The top tread meets the mapped wall. This is a local landing on a flat ground model.
   const n=14,step=.30,w=r.wide,landing=len-step*n;
   box(landing,r.rise,w,(landing-len)/2,r.rise/2,0,0x948c7f);
   box(landing+.035,.067,w,-(len-landing)/2,r.rise-.028,0,0xe3d6c1);
   for(let i=0;i<n;i++){
     const x=len/2-(i+.5)*step,y=r.rise*(i+1)/n;
     box(step,y-.04,w-.12,x,(y-.04)/2,0,0x9e9586);
     box(step+.022,.046,w-.1,x+.011,y-.023,0,i%3?0xd9cdb6:0xd3c5af);
   }
   for(const z of [-1,1]){
     box(landing,.27,.15,(landing-len)/2,r.rise+.085,z*(w/2-.075),stone);
     for(let i=0;i<n;i++){
       const y=r.rise*(i+1)/n+.17;
       box(step,y,.15,len/2-(i+.5)*step,y/2,z*(w/2-.075),0xb3a38f);
     }
   }
 }
 if(m==='periodSconce'){
   const x=-len/2-.16,h=6.2;
   box(.13,.74,.28,x+.035,h-.18,0,iron);
   rod([x,h,0],[.44,h,0],.065);
   arc([x+.06,h-.43,0],[x+.36,h-.38,0],[.2,h,0],.039);
   pole(.42,0,h-.23,h+.07,.056,.075);
   pole(.42,0,h-.31,h-.14,.246,.073,iron,10);
   pole(.42,0,h-.61,h-.31,.116,.184,light,8);
   pole(.42,0,h-.67,h-.59,.06,.148);
   for(const s of [-1,1])rod([.42+s*.117,h-.61,0],[.42+s*.18,h-.31,0],.015);
 }
 if(m==='brewGate'||m==='brewWall'){
  const gate=m==='brewGate',plaster=0xe0d4b8;
  const pier=(x,great=false)=>{
   const w=great?.67:.47,h=great?2.85:gate?1.69:2.08;
   box(w,h,w,x,h/2,0,plaster);
   box(w+.12,.38,w+.10,x,.19,0,0x948977);
   box(w+.09,.08,w+.1,x,h-.18,0,0xb5a98e);
   box(w+.18,.115,w+.18,x,h+.025,0,0xcac1ab);
   pole(x,0,h+.08,h+.26,(w+.14)*.69,.035,0x908571,4).rotation.y=Math.PI/4;
  };
  const wall=(lo,hi,n)=>{
   const w=(hi-lo)/n,h=gate?1.16:1.75;
   box(hi-lo,h,.34,(lo+hi)/2,h/2,0,gate?0xb7ad94:plaster);
   box(hi-lo,.27,.39,(lo+hi)/2,.135,0,0x918877);
   box(hi-lo,.095,.426,(lo+hi)/2,h,0,0xe3dbc9);
   if(gate){
    box(hi-lo,.066,.062,(lo+hi)/2,h+.54,0,iron);
    const count=Math.ceil((hi-lo)/.52);
    for(let i=0;i<count;i++)box(.026,.55,.026,lo+(i+.5)*(hi-lo)/count,h+.27,0,iron);
   }
   for(let i=0;i<=n;i++)if(!gate||Math.abs(lo+i*w)>4.8)pier(lo+i*w);
  };
  if(!gate)wall(-len/2+.38,len/2-.38,11);
  else{
   wall(-len/2+.38,-4.5,6);wall(2.54,len/2-.38,7);
   for(const x of [-4.5,-2.54,2.54])pier(x,true);
   const leaf=(lo,hi,s)=>{
    const x=(lo+hi)/2,w=hi-lo;
    for(const y of [.21,.47,1.96,2.21])box(w,.058,.068,x,y,0,iron);
    box(.108,2.25,.094,x+s*w*.49,1.18,0,iron);
    const n=Math.ceil(w/.192);
    for(let i=0;i<n;i++){
     const a=lo+w*(i+.5)/n;
     box(.033,2.24,.037,a,1.23,0,iron);
     pole(a,0,2.345,2.49,.062,0,bronze,4);
    }
    rod([lo,.51,0],[hi,1.95,0],.023);
   };
   leaf(-4.18,-2.89,1);leaf(-2.2,-.04,1);leaf(.04,2.2,-1);
  }
 }
 if(m==='walk'){
  const contour=ring=>ring.slice(0,-1).map(([x,z])=>new T.Vector2(x-r.at[0],r.at[1]-z));
  const outline=new T.Shape(contour(r.measured[0]));
  // Keep the 1938 lawns continuous across the edge of the later mapped stand.
  put(new T.ShapeGeometry(outline).rotateX(-Math.PI/2),0x92ad69,0,.029,0,'grass');
  for(const hole of r.measured.slice(1))outline.holes.push(new T.Path(contour(hole)));
  put(new T.ShapeGeometry(outline).rotateX(-Math.PI/2),0xdbcdae,0,.063,0,'paving');
 }
 if(m==='parterre'){
  // Concentric rings on the photograph. The path itself has a corresponding hole.
  pole(0,0,.03,.096,5.1,5.1,0x8e704d,48,'paving');
  pole(0,0,.096,.178,4.89,4.89,0x46603c,48,'grass');
  pole(0,0,.178,.211,4.05,4.05,0xf2e5c4,48,'paving');
  pole(0,0,.211,.242,3.54,3.54,0x739451,48,'grass');
  for(let i=0;i<42;i++){
   const a=2*Math.PI*i/42;
   ball(Math.sin(a)*4.48,.20,Math.cos(a)*4.48,.45,.215,.45,i%4?0x4c7039:0x608044,'leaf');
  }
 }
 if(m==='fir'){
  const h=r.height;
  pole(0,0,0,h,.11,.015,oak);
  for(let i=0;i<5;i++){
   const w=h*(.34-.049*i);
   pole(0,0,h*(.12+i*.136),h*(.5+i*.136),w,.035,[0x355a40,0x436645,0x446e49,0x557c50,0x648350][i],9,'evergreen').rotation.y=.47*i;
  }
 }
 if(m==='sapling'){
  const h=r.height;
  pole(0,0,0,h*.78,.089,.045,oak,7);
  for(let i=0;i<6;i++){
   const x=Math.cos(i*2.4),z=Math.sin(i*2.4),y=h*(.68+i*.034);
   rod([0,h*.49,0],[x*.65,y,z*.66],.045,oak);
   rod([x*.49,y-.23,z*.52],[x*.76,y+.54,z*.8],.018,oak,'twig');
   ball(x*.54,y+.08,z*.52,.79,h*.184,.77,i%2?0x7d9952:0x72954c,'leaf',1);
  }
  pole(.21,0,0,2.1,.048,.045,0x967456,6);
  box(.27,.073,.115,.1,1.87,0,iron);
 }
 if(m==='parkPole'){
  pole(0,0,0,7.88,.153,.079,0x66503b);
  for(const y of [6.97,7.55]){
   box(.09,.11,1.35,0,y,0,iron);
   for(const z of [-.57,-.29,.29,.57])pole(0,z,y+.045,y+.23,.07,.043,0xe9e0ca,6);
  }
 }
 if(m==='railCar'){
  // Covered wagon silhouette only. Its cargo, inscriptions and exact class are unknown.
  const body=len-.75,wood=0x875b46;
  box(len-.28,.24,2.53,0,.99,0,iron);
  box(body,2.17,2.63,0,2.18,0,wood);
  for(const side of [-1,1]){
   const z=side*1.34;
   box(2.52,2.08,.055,0,2.17,z,0x95684c);
   for(const x of [-body/2+.06,-3,-1.31,1.31,3,body/2-.06])box(.103,2.21,.069,x,2.18,z,0x504e43);
   for(const y of [1.12,3.2])box(body,.095,.09,0,y,z,iron);
   for(const x of [-body/2,body/2])box(.4,.13,.14,x,.98,side*.95,iron);
   for(const x of [-2.84,2.84]){
    put(new T.CylinderGeometry(.445,.445,.13,12),0x323532,x,.445,side*.717).rotation.x=Math.PI/2;
    box(.94,.21,.23,x,.57,side*.988,iron);
   }
   box(body+.18,.142,1.04,0,3.403,side*.91,0xbab9af).rotation.x=side*.19;
  }
  box(body+.18,.15,.86,0,3.497,0,0xd3cfc0);
 }
 // F17. Slats on the short setback between the two parcel fronts.
 if(m==='slatGate'){
  const half=len/2,h=r.high,timber=0x5c4d40,slat=0x73604b;
  for(const side of [-1,1]){
   const x=side*(half-.048);
   box(.096,h,.118,x,h/2,0,timber);
   box(.105,.026,.13,x,h+.013,0,0x514842);
   for(const y of [.23,h-.18])box(.142,.044,.024,x*.89,y,-.054,iron);
  }
  for(const y of [.23,h-.18])box(len-.18,.084,.049,0,y,.031,timber);
  for(let i=-9;i<=9;i++)box(.058,h-.14,.047,i*(len-.26)/18,h*.5,-.02,i%3?slat:timber);
  box(len-.17,.057,.063,0,h-.057,0,timber);
 }
 if(m==='schoolFence'){
  const half=len/2,pairs=10,gate=1.56,span=(half-gate)/pairs,ivory=0xe6dfcb,metal=0x30423c;
  for(const s of [-1,1]){
   for(let j=0;j<=pairs;j++){
    const x=s*(gate+j*span),h=j===0?2.48:1.93,u=j===0?.67:.47;
    box(u,h,u,x,h/2,0,ivory);
    box(u+.13,.097,u+.13,x,h,0,0xada58f);
    box(u+.07,.056,u+.07,x,h+.078,0,0xe7dfc8);
    if(!j){pole(x,0,h+.1,h+.19,.14,.12,stone);ball(x,h+.32,0,.197,.197,.197,0x696962,'body',1)}
    if(j===pairs)break;
    const c=x+s*span*.5;
    box(span,.419,.342,c,.2095,0,0xc6bda8);
    box(span,.073,.397,c,.45,0,ivory);
    for(const y of [.53,1.43,1.65])box(span,.042,.062,c,y,0,metal);
    for(let k=1;k<=15;k++){
     const a=x+s*span*k/16;
     box(.031,1.24,.037,a,1.105,0,metal);
     if(k===8)box(.17,.17,.035,a,1.14,0,metal).rotation.z=Math.PI/4;
    }
   }
   for(const y of [.17,.39,1.57,1.83])box(1.25,.065,.08,s*.652,y,0,metal);
   for(let j=0;j<=8;j++)box(.038,1.75,.043,s*(.04+j*.15),1,0,metal);
   arc([s*.04,1.88,0],[s*.55,2.14,0],[s*1.25,1.88,0],.025,metal);
  }
  box(2.42,.09,.75,0,.045,0,stone);
 }
 if(m==='terrace'){
  const w=r.axis,wall=0xa79a83,cap=0x736855;
  for(let i=1;i<w.length;i++){
   const [x,z]=w[i-1],a=w[i][0]-x,b=w[i][1]-z,L=Math.hypot(a,b),n=Math.max(2,Math.round(L/1.26)),step=L/n;
   const side=new T.Group(),start=g.children.length;
   box(L,2.02,.92,L/2,1.01,0,wall);
   box(L,.115,.96,L/2,.27,0,0x8c8068);
   box(L,.127,.79,L/2,2.074,0,0xc3b59b);
   box(L,.118,.63,L/2,2.18,0,0xb7aa8e);
   box(L,.109,.66,L/2,3.126,0,cap);
   box(L,.075,.58,L/2,3.038,0,0xcbbea4);
   for(let j=0;j<n;j++){
    const t=j*step;
    box(.29,.804,.485,t,2.616,0,wall);
    const path=new T.Shape();
    path.moveTo(t+.12,3.045);path.lineTo(t+.12,2.60);
    path.bezierCurveTo(t+.18,3.065,t+step-.18,3.065,t+step-.12,2.60);
    path.lineTo(t+step-.12,3.045);path.closePath();
    put(new T.ExtrudeGeometry(path,{depth:.47,steps:1,bevelEnabled:false,curveSegments:5}),j%3===0?0xb5a98f:wall,0,0,-.235);
   }
   for(const child of g.children.slice(start))side.add(child);
   side.position.set(x-r.at[0],0,z-r.at[1]);side.rotation.y=-Math.atan2(b,a);g.add(side);
  }
  for(const [x,z] of w){
   const u=x-r.at[0],v=z-r.at[1];
   pole(u,v,0,2.18,.52,.496,wall,10);
   pole(u,v,2.18,3.103,.306,.306,wall,8);
   pole(u,v,3.103,3.198,.348,.348,cap,10);
  }
 }
 if(m==='paleTree'){
  const bark=0xb9ac94;
  pole(0,0,0,3.15,.202,.139,bark);
  for(let i=0;i<6;i++){
   const u=Math.cos(i*2.39),v=Math.sin(i*2.39),k=1.25+(i%3)*.51,h=r.height-.73-(i%3)*.69;
   rod([0,2.33+i*.139,0],[u*k*.53,h-.91,v*k*.53],.105,bark);
   rod([u*k*.53,h-.91,v*k*.53],[u*k,h,v*k],.048,0x74654f);
   for(let j=-1;j<2;j++)rod([u*k*.7,h-.61,v*k*.7],[u*k*1.12+v*j,h+.65,v*k*1.12-u*j],.021,0x675744,'twig');
   ball(u*k*.79,h-.15,v*k*.79,1.66,1.7,1.57,i%2?0x729344:0x849f59,'leaf',1);
  }
 }
 if(m==='yardVehicle'){
  // Parallel short silhouettes. Cab and bed are a schematic interpretation only.
  const body=[0x697262,0x8b8d7c,0x727d74,0x858471][r.tone],cover=[0xa79e87,0x9c9b8a,0xc9c4ac,0xafa88f][r.tone];
  box(5.47,.29,1.8,0,.61,0,0x473f34);
  box(3.55,.55,2.12,-.97,.985,0,body);
  box(3.48,.93,2.06,-.97,1.71,0,cover);
  box(3.46,.122,1.88,-.97,2.21,0,cover);
  box(1.69,.756,2.05,1.78,1.055,0,body);
  box(1.42,.62,1.96,1.658,1.716,0,glass);
  box(1.59,.138,2.033,1.625,2.065,0,body);
  box(.187,.22,2.19,2.68,.64,0,iron);
  for(const k of [-1,1]){
   for(const x of [-1.83,1.82]){
    const tire=pole(x,.986*k,0,.231,.431,.431,0x423e37,10);
    tire.rotation.x=Math.PI/2;tire.position.y=.43;
    const hub=pole(x,1.112*k,0,.051,.212,.212,body,8);
    hub.rotation.x=Math.PI/2;hub.position.y=.43;
   }
   for(const x of [.969,2.31])box(.097,.659,.073,x,1.733,.973*k,body);
   for(const x of [-2.45,-1.47,-.49,.47])box(.069,.516,.06,x,1.011,1.065*k,cover);
   ball(2.64,1.146,k*.761,.056,.112,.112,light);
  }
 }
 if(m==='footbridge'){
  // The railing and slab are visible in F119. Both landings follow the mapped banks.
  const half=len/2,w=r.wide,deck=.225,end=half-.79;
  box(2*end,.157,w,0,deck-.0785,0,0x928879);
  for(const s of [-1,1]){
   const h=Math.atan2(deck,.79);
   box(Math.hypot(.79,deck),.105,w,(end+.395)*s,deck/2-.052,0,0xbab19d).rotation.z=-s*h;
   box(2*end,.18,.13,0,deck-.12,s*(w/2-.11),iron);
   box(2*end,.059,.055,0,deck+1.01,s*(w/2-.11),0x3c4846);
   box(2*end,.046,.048,0,deck+.156,s*(w/2-.11),0x535f5b);
   const fields=Math.ceil(end*2/1.76);
   for(let j=0;j<=fields*6;j++){
    const x=-end+2*end*j/(fields*6),post=j%6===0;
    box(post?.061:.026,post?1.062:.866,post?.061:.026,x,deck+(post?.525:.575),s*(w/2-.11),iron);
    if(post)pole(x,s*(w/2-.11),deck+1.06,deck+1.122,.057,.031,0x40504c);
   }
  }
 }
 if(m==='quay'){
  const blocks=Math.ceil(len/1.33),step=len/blocks;
  box(len,.256,.43,0,.083,0,0x978d7a);
  for(let i=0;i<blocks;i++)box(step-.012,.096,.52,-len/2+(i+.5)*step,.254,0,[0xd2c6ac,0xbeb39b,0xcac0ad][i%3]);
 }
 if(m==='tractionPost'){
  pole(0,0,0,.26,.175,.146,iron);
  pole(0,0,.26,6.83,.106,.066,0x657067);
  for(const h of [1.01,6.49,6.81])pole(0,0,h,h+.085,.113,.113);
  for(const k of [-1,1]){
   rod([0,6.57,0],[k*.186,6.74,0],.024);
   pole(k*.186,0,6.72,6.89,.046,.046,0x796149,7);
  }
  if(r.striped)for(let i=0;i<11;i++)pole(0,0,.37+.29*i,.66+.29*i,.117,.117,i%2?0x4d5650:0xf0ebcf);
 }
 if(m==='boarding'){
  // A low kerb and a round, illegible sign at the near end of the island.
  const w=r.wide;
  box(len,.147,w,0,.043,0,0xb2a693);
  box(len-.1,.029,w-.12,0,.131,0,0xd1c6b1);
  for(const s of [-1,1])box(len,.054,.084,0,.144,s*(w/2-.043),0xd6c9ac);
  const x=.56-len/2;
  pole(x,0,.14,2.77,.048,.042,iron);
  put(new T.CylinderGeometry(.267,.267,.064,16),0x5c5547,x,2.76,0).rotation.z=Math.PI/2;
  for(const s of [-1,1])put(new T.CylinderGeometry(.207,.207,.017,16),0xf0ead3,x+.038*s,2.76,0).rotation.z=Math.PI/2;
 }
 if(m==='longVehicle'){
  // A 9 to 10 m long light shape. Neither a make nor a service is identifiable.
  const cream=0xd6cdb1,paint=0x9daca4;
  box(8.76,.36,2.24,0,.543,0,iron);
  if(r.zone==='brana'){
   // Rounded, unbranded silhouettes for the three roof traces, not RTO identifications.
   const band=(l,w,y,h,radius,c)=>{
    const x=l/2,z=w/2,d=radius;
    const s=new T.Shape();
    s.moveTo(-x+d,-z);s.lineTo(x-d,-z);s.quadraticCurveTo(x,-z,x,-z+d);
    s.lineTo(x,z-d);s.quadraticCurveTo(x,z,x-d,z);
    s.lineTo(-x+d,z);s.quadraticCurveTo(-x,z,-x,z-d);
    s.lineTo(-x,-z+d);s.quadraticCurveTo(-x,-z,-x+d,-z);
    put(new T.ExtrudeGeometry(s,{depth:h,curveSegments:3,bevelEnabled:false}).rotateX(-Math.PI/2),c,0,y,0);
   };
   band(9.12,2.41,.655,.84,.38,0x768986);
   band(8.94,2.35,1.495,1.065,.36,cream);
   band(9.07,2.42,2.56,.14,.42,cream);
   band(8.79,2.21,2.70,.117,.42,0xe4ddca);
   band(8.43,1.83,2.817,.069,.37,0xeee7d6);
  }else{
   box(9.12,.857,2.41,0,1.128,0,paint);
   box(8.93,1.104,2.35,0,2.03,0,cream);
   box(9.07,.2,2.422,0,2.602,0,cream);
   box(8.74,.146,2.213,0,2.747,0,0xe4ddca);
  }
  for(const s of [-1,1]){
   box(.037,.82,r.zone==='brana'?1.68:2.053,4.478*s,2.014,0,glass);
   box(.128,.15,2.27,4.58*s,.71,0,0x596460);
   for(let j=-3;j<=3;j++)box(1.05,.78,.038,j*1.188,2.028,s*1.186,0x4c6066);
   for(const x of [-2.61,2.53]){
    put(new T.CylinderGeometry(.456,.456,.291,12),0x383c39,x,.46,s*1.097).rotation.x=Math.PI/2;
    put(new T.CylinderGeometry(.238,.238,.048,10),0x98a39c,x,.46,s*1.237).rotation.x=Math.PI/2;
   }
  }
 }
 if(m==='fanPaving'){
  // Clip staggered stone courses to the measured strip. All wedges share five buffers.
  const tones=[0xafa79c,0xa59f94,0x928e87,0x9d978c,0xb7afa4],tris=tones.map(()=>[]);
  const half=len/12,R=half*1.28,n=16,dz=.154,top=.049;
  box(len,.036,r.wide,0,.012,0,0x716c62,'paving');
  const lift=x=>Math.sqrt(R*R-x*x)-Math.sqrt(R*R-half*half);
  const clip=z=>Math.max(-r.wide/2,Math.min(r.wide/2,z));
  for(let fan=0;fan<6;fan++){
   const cx=(2*fan-5)*half;
   for(let j=-Math.ceil(R/dz);j*dz<r.wide;j++){
    const shift=(j+50)%2*.5;
    for(let i=0;i<n+2*shift;i++){
     const a=Math.max(0,i-shift)*2*half/n-half+.006,b=Math.min(n,i+1-shift)*2*half/n-half-.006;
     const l=cx+a,u=cx+b,base=-r.wide/2+j*dz;
     const p=clip(base+lift(a)+.006),q=clip(base+lift(b)+.006);
     const s=clip(base+lift(a)+dz-.006),t=clip(base+lift(b)+dz-.006);
     if(p===s&&q===t)continue;
     const list=tris[Math.abs(((i*73856093)^(j*19349663)^(fan*104729))%tones.length)];
     if(s>p)list.push(l,top,p,l,top,s,u,top,q);
     if(t>q)list.push(u,top,q,l,top,s,u,top,t);
    }
   }
  }
  for(const [i,t] of tris.entries()){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(t,3));put(geo,tones[i],0,0,0,'paving');
  }
 }
 if(m==='rubble'||m==='trench'){
  const torn=m==='trench',tones=[0x93806a,0x796b5f,0xa68a75,0xa59a85,0x7e7668,0x8e7962,0xb1a389];
  let seed=torn?174:2174;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const height=(x,z)=>torn ? .038+.055*Math.exp(-((z+.97)**2)*7):.046+
    (.47+.38*Math.cos(x*1.048)+.18*Math.cos(2.42*x+1))*
    Math.max(0,1-(2*x/len)**4)*Math.max(0,1-(2*z/r.wide)**2);
  const nx=torn?36:32,nz=torn?9:13,nodes=[],tri=tones.map(()=>[]);
  for(let i=0;i<=nx;i++){
   const row=[];
   for(let j=0;j<=nz;j++){
    const edge=!i||i===nx||!j||j===nz;
    let x=len*((i+(i&&i<nx ? .59*(rand()-.5):0))/nx-.5),z=r.wide*((j+(j&&j<nz ? .65*(rand()-.5):0))/nz-.5);
    if(!i||i===nx)x-=Math.sign(x)*(.04+.23*rand());
    if(!j||j===nz)z-=Math.sign(z)*(.02+(torn ? .11:.23)*rand()+.064*Math.cos(x*1.6));
    if(!torn)z*=1-.14*Math.pow(2*x/len,4);
    row.push([x,edge ? -.039:height(x,z)+(torn ? .011:.095)*rand(),z]);
   }
   nodes.push(row);
  }
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const a=nodes[i][j],b=nodes[i+1][j],c=nodes[i+1][j+1],d=nodes[i][j+1];
   const shade=()=>torn?(j===0||j===7?1:rand()>.21?6:3):Math.floor(rand()*6);
   tri[shade()].push(...a,...d,...b);tri[shade()].push(...b,...d,...c);
  }
  for(const [i,t] of tri.entries())if(t.length){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(t,3));put(geo,tones[i],0,0,0,'paving');
  }
  for(let i=0;i<(torn?52:112);i++){
   const x=(rand()-.5)*(len-.9),z=(rand()-.5)*(r.wide-.9),r0=(torn ? .04:.082)+rand()*(torn ? .088:.19);
   const rock=ball(x,height(x,z)+r0*.29,z,r0*1.21,.69*r0,r0,tones[Math.floor(rand()*tones.length)],'paving');
   rock.rotation.set(rand(),rand()*4,rand());
  }
  if(!torn)box(2.61,.083,.32,-.13,1.018,-.14,0xb8a282,'paving').rotation.set(.056,.18,.11);
 }
 // Cukrovar. Snímek F60 ukazuje profil v dlažbě, nikoliv volný štěrk a pražce.
 if(m==='insetRail'){
  const w=r.wide,half=w/2;
  box(len,.081,w,0,.042,0,0xa59c8e,'paving');
  for(const z of [-.718,.718]){
   box(len,.024,.188,0,.092,z,0x514b43,'paving');
   box(len,.026,.076,0,.115,z+Math.sign(z)*.026,0x928b7f,'paving');
   box(len,.01,.055,0,.13,z+Math.sign(z)*.026,0xc0bdb2,'paving');
  }
  const paving=[[],[],[],[]];
  for(const [a,b] of [[-half,-.814],[-.622,.622],[.814,half]]){
   const rows=Math.round((b-a)/.19),width=(b-a)/rows,N=Math.ceil(len/.31),run=len/N;
   for(let j=0;j<rows;j++){
    const shift=(j%2)*.5;
    for(let i=0;i<N+(j%2);i++){
     const l=Math.max(0,i-shift)*run,h=Math.min(N,i+1-shift)*run;
     const u=l-len/2+.007,v=h-len/2-.007,x=a+j*width+.006,z=a+(j+1)*width-.006;
     paving[(i*7+j*3+Math.floor(i/7))%4].push(u,0,x,u,0,z,v,0,z,u,0,x,v,0,z,v,0,x);
    }
   }
  }
  paving.forEach((v,i)=>{
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();
   put(geo,[0xbab1a1,0xc2b9a7,0xb7af9c,0xaea694][i],0,.094,0,'paving');
  });
 }
 if(m==='hookPost'){
  const h=r.high,base=0x5d5a50;
  pole(0,0,0,.125,.17,.158,base);
  pole(0,0,.122,.78,.111,.085,base);
  pole(0,0,.78,h-.25,.073,.04,0x4c5049);
  for(const y of [.13,.72,2.52,h-.7])pole(0,0,y,y+.048,y<1?.128:.084,y<1?.123:.081,0x414740);
  arc([0,h-.25,0],[0,h+.016,0],[-.192,h+.016,0],.039);
  arc([-.192,h+.016,0],[-.351,h+.016,0],[-.37,h-.115,0],.038);
 }
 if(m==='yardBlock'){
  // Viditelná je jen čelní stěna a zkosení.
  const s=new T.Shape();s.moveTo(-.3,0);s.lineTo(-.19,.425);s.lineTo(.18,.425);s.lineTo(.3,0);s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth:r.length,steps:1,bevelEnabled:false});
  geo.rotateY(Math.PI/2);put(geo,0xbeb39b,-r.length/2,0,0);
  box(r.length-.015,.02,.355,0,.432,0,0xd3cbb6);
 }
 if(m==='stairPath'){
  // Nízký reliéf zachovává plochý terén. Lom a podesty dokládá list z r. 1938.
  const q=r.axis,w=r.wide;
  const frame=(a,b)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),az=Math.atan2(dz,dx);
    return (at,len,y,h,width,color,offset=0)=>{
     const x=a[0]+(at*dx-offset*dz)/L-r.at[0],z=a[1]+(at*dz+offset*dx)/L-r.at[1];
     box(len,h,width,x,y,z,color,'paving').rotation.y=-az;
    };
  };
  for(let i=1;i<q.length;i++){
   const a=q[i-1],b=q[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),piece=frame(a,b);
   const usable=L-.36,n=i===1?5:3,interval=usable/n;
   piece(L/2,L-.26,.036,.072,w,0xa99e8c);
   for(const side of [-1,1])piece(L/2,usable,.135,.27,.15,0xbeb29a,side*(w/2-.078));
   for(let j=0;j<n;j++){
    const start=.18+j*interval,landing=interval-1.6;
    piece(start+landing/2,landing-.02,.088,.055,w-.32,0xc6bba6);
    for(let k=0;k<4;k++){
     const h=.14+(3-k)*.028;
     piece(start+landing+(k+.5)*.4,.389,h/2,h,w-.32,k%2?0xc1b499:0xd9ccb4);
     piece(start+landing+(k+1)*.4-.029,.045,h+.008,.016,w-.32,0xe2d6c1);
    }
   }
  }
  const corner=q[1];
  box(w-.24,.13,w-.24,corner[0]-r.at[0],.064,corner[1]-r.at[1],0xb8ab96,'paving').rotation.y=-.12;
 }
 if(m==='yardTracks'){
   // One source and one picking record for the bundle. Simple top faces for the sleepers.
   const sleepers=new T.PlaneGeometry(.225,2.52).rotateX(-Math.PI/2);
   for(const [j,line] of r.trackAxes.entries()){
     const z=(j-(r.trackAxes.length-1)/2)*5;
     box(len,.063,3.2,0,.043,z,0x958d7e,'paving');
     for(let i=.46;i<len-.1;i+=.92)put(sleepers,0x615347,i-len/2,.095,z,'paving');
     for(const side of [-.718,.718]){
       box(len,.108,.103,0,.138,z+side,0x665144,'paving');
       box(len,.035,.086,0,.208,z+side,0xb5b6ae,'paving');
     }
   }
 }
 if(m==='yardPole'){
   pole(0,0,0,.45,.185,.16,0x655843);
   pole(0,0,.38,8.85,.127,.072,0x765741);
   pole(0,0,8.79,8.94,.09,.078,iron);
   for(const y of [.54,2.45,8.32])pole(0,0,y,y+.074,.142-y*.006,.143-y*.006,iron);
 }
 if(m==='awning'){
   const x=-len/2-.16,h=3.68,rise=1.02,run=len+.16,span=Math.hypot(run,rise);
   const count=2,w=r.wide/count;
   box(.16,.18,r.wide,x+.05,h,0,0x705543);
   for(let j=0;j<count;j++){
     const z=(j-.5)*w,c=j===0?0xe9d9b7:0xf2e5ca;
     const sheet=box(span,.045,w-.05,x+run/2,h-rise/2,z,c);
     sheet.rotation.z=-Math.atan2(rise,run);
     box(.055,.185,w-.05,len/2,h-rise-.075,z,c);
     box(.064,.037,w-.052,len/2,h-rise-.155,z,0x9c6a49);
     for(const edge of [z-w/2+.065,z+w/2-.065]){
       rod([x,h-1.42,edge],[len/2-.05,h-rise-.06,edge],.026);
       rod([x,h-.06,edge],[len/2,h-rise-.04,edge],.027);
       box(.136,.225,.083,x+.047,h-1.42,edge);
     }
   }
 }
 if(m==='poleRack'){
   const x=-len/2-.16;
   for(const h of [9.6,13.65]){
     box(.11,.47,.3,x+.017,h,0);
     box(len+.16,.095,.102,x+(len+.16)/2,h,0);
     rod([x,h-.22,0],[x+.57,h,0],.033);
     for(let i=0;i<4;i++){
       const u=x+.46+i*.363;
       pole(u,0,h,h+.33,.028,.021);
       for(const y of [.129,.22])pole(u,0,h+y,h+y+.081,.081,.043,0xe8e5d6,8);
       if(i!==3&&h>10)rod([u,h+.315,0],[u,9.915,.015],.011,0x49453d);
     }
   }
 }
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
 // World coordinates on the two squares share the cadastral axes.
 if(m==='sidewalk'||m==='tramTrack'){
  const slab=(poly,y,h,c)=>{
   const shape=new T.Shape(poly.slice(0,-1).map(([x,z])=>new T.Vector2(x-r.at[0],r.at[1]-z)));
   for(const ring of r.measured?.slice(1)||[]){
    shape.holes.push(new T.Path(ring.slice(0,-1).map(([x,z])=>new T.Vector2(x-r.at[0],r.at[1]-z))));
   }
   const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,steps:1});
   put(geo.rotateX(-Math.PI/2),c,0,y,0,'paving');
  };
  const course=(line,y,w,h,tones,pitch)=>{
   for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z,L=Math.hypot(dx,dz),n=Math.max(1,Math.round(L/pitch));
    for(let j=0;j<n;j++){
     const t=(j+.5)/n;
     box(L/n+.006,h,w,x+dx*t-r.at[0],y,z+dz*t-r.at[1],tones[(i+j)%tones.length],'paving').rotation.y=-Math.atan2(dz,dx);
    }
   }
  };
  if(m==='sidewalk'){
   slab(r.footprint,-.041,.165,0xcac0ad);
   course(r.curb,.124,.23,.041,[0xa69888,0xb7ac9a,0xac9f8d,0xc1b4a1],1.26);
  }else{
   slab(r.footprint,-.032,.034,0xb5ab9b);
   for(const rail of r.rails){
    course(rail,.009,.138,.018,[0x534d46],48);
    course(rail,.021,.072,.014,[0x97918a],48);
   }
  }
 }
 if(['heritageTram','saloon','flatbed','bicycle','pram'].includes(m)){
  const disk=(x,y,z,radius,depth,color)=>put(new T.CylinderGeometry(radius,radius,depth,16).rotateX(Math.PI/2),color,x,y,z);
  const spoked=(x,z,R,width)=>{
   put(new T.TorusGeometry(R-width,width,5,20),0x302f2a,x,R,z);
   for(let i=0;i<6;i++){
    const dx=Math.cos(i*Math.PI/6)*(R-width),dy=Math.sin(i*Math.PI/6)*(R-width);
    rod([x-dx,R-dy,z],[x+dx,R+dy,z],.0075,0xa9a492);
   }
   disk(x,R,z,R*.16,.07,iron);
  };
  const wheel=(x,z,R)=>{
   disk(x,R,z,R,.206,0x2d302f);
   disk(x,R,z,R*.58,.22,0x7d7a6e);disk(x,R,z,R*.26,.24,iron);
  };
  const wine=0x803f32,honey=0xdbaf54,paper=0xe6dbbc,slate=0x354e53;
  if(m==='bicycle'){
   if(r.rider){
    const coat=0x394244,pants=0x444238,face=0xbf9168;
    ball(-.19,1.046,0,.156,.132,.149,pants,undefined,1);
    rod([-.188,1.052,0],[.01,1.459,0],.161,coat);
    rod([.006,1.412,0],[.053,1.566,0],.073,face);
    ball(.071,1.644,0,.107,.128,.099,face,undefined,1);
    ball(.072,1.734,0,.122,.068,.11,0x43403b,undefined,1);
    box(.109,.015,.15,.167,1.729,0,0x393733);
    for(const k of [-1,1]){
     const shoulder=[-.014,1.431,k*.135],elbow=[.066,1.19,k*.231],grip=[.262,1.016,k*.25];
     rod(shoulder,elbow,.062,coat);rod(elbow,grip,.052,coat);ball(...grip,.05,.05,.043,face);
     const knee=[k>0?.212:.099,.663+k*.084,k*.113],foot=[-.104,.399+.114*k,.115*k];
     rod([-.183,1.038,k*.095],knee,.086,pants);rod(knee,foot,.067,pants);
     box(.208,.073,.092,-.088,foot[1]-.041,foot[2],0x47372e);
    }
   }
   for(const x of [-.57,.57])spoked(x,0,.353,.028);
   const axle=[-.57,.354,0],bottom=[-.067,.308,0],seat=[-.208,.88,0],head=[.406,.845,0],fork=[.57,.354,0];
   for(const [a,b] of [[axle,bottom],[axle,seat],[bottom,seat],[bottom,head],[head,seat],[head,fork],[head,[.362,1.02,0]]])rod(a,b,.021,slate);
   rod([.362,1.02,-.26],[.362,1.02,.26],.021,iron);
   for(const k of [-1,1]){
    rod([.362,1.02,.26*k],[.252,1,.26*k],.023,oak);
    rod(bottom,[-.067,.31+.114*k,.09*k],.012,iron);
    box(.092,.022,.094,-.067,.31+.114*k,.115*k,iron);
   }
   disk(-.067,.31,0,.096,.033,iron);box(.244,.061,.16,-.223,.92,0,0x673e2c);
   rod([-.57,.35,0],[-.57,.77,0],.014);box(.42,.035,.16,-.574,.766,0,iron);
  }
  if(m==='pram'){
   for(const k of [-1,1]){
    for(const x of [-.362,.36])spoked(x,.31*k,.215,.022);
    rod([-.36,.21,.31*k],[.36,.55,.286*k],.023);
    rod([.36,.21,.31*k],[-.36,.55,.286*k],.023);
    rod([.19,.47,.273*k],[.707,.98,.273*k],.022,bronze);
   }
   rod([.707,.98,-.273],[.707,.98,.273],.033,oak);
   box(1,.24,.626,-.052,.634,0,0x795b43);
   box(1.05,.05,.661,-.052,.769,0,0xd3c2a1);
   box(.94,.042,.565,-.046,.794,0,paper);
   const hood=new T.Shape();hood.moveTo(-.56,.79);hood.lineTo(-.56,.95);
   hood.quadraticCurveTo(-.50,1.28,-.078,1.18);hood.lineTo(-.138,.79);hood.closePath();
   put(new T.ExtrudeGeometry(hood,{depth:.606,bevelEnabled:false,curveSegments:6}),0x416260,0,0,-.303);
   for(const k of [-1,1])for(const x of [-.49,-.27,-.11])rod([-.22,.81,k*.309],[x,x<-.45?1.062:1.161,k*.309],.012,0xb7a787);
  }
  if(m==='heritageTram'){
   box(7.43,.345,1.69,0,.433,0,iron);
   for(const k of [-1,1])for(const x of [-1.57,1.57])wheel(x,.5*k,.328);
   box(8.69,.294,2.045,0,.74,0,0x374e40);
   box(8.64,.72,2.046,0,1.195,0,0x355744);
   box(8.73,.095,2.09,0,1.55,0,honey);
   box(8.61,1.008,1.99,0,2.094,0,honey);
   box(8.72,.126,2.052,0,2.596,0,0x916238);
   box(9.075,.18,2.182,0,2.748,0,0x434a46);
   box(6.51,.18,1.37,0,2.918,0,0x645e4d);
   box(6.72,.082,1.55,0,3.048,0,0x494d44);
   for(const k of [-1,1]){
    for(let j=-2;j<=2;j++){
     box(.87,.75,.029,j*1.04,2.115,.998*k,0x30464b);
     box(.865,.048,.03,j*1.04,2.356,1.01*k,0x987944);
     box(.903,.034,.022,j*1.04,1.383,1.026*k,honey);
    }
    for(const q of [-1,1]){
     box(.79,1.7,.05,q*3.052,1.664,k*1.024,0x6d462e);
     box(.59,.744,.026,q*3.052,2.097,k*1.06,glass);
     box(.705,.72,.034,q*3.898,2.113,k,glass);
     box(.93,.101,.17,q*3.074,.674,k*1.003,iron);
     box(.045,.79,.702,k*4.302,2.111,q*.404,glass);
    }
    box(.073,.637,1.995,k*4.334,1.203,0,wine);
    box(.14,.11,1.684,k*4.398,.832,0,iron);
    ball(k*4.383,1.353,0,.088,.123,.123,light,undefined,1);
   }
   box(.672,.13,.426,0,3.158,0,iron);
   rod([0,3.19,0],[-3.72,4.8,0],.04,iron);
   rod([-3.72,4.8,-.143],[-3.72,4.8,.143],.052,iron);
  }
  if(m==='flatbed'||m==='saloon'){
   const truck=m==='flatbed',clr=truck?0x667463:0x39464a,L=truck?6.14:4.08,z=truck?.927:.769;
   for(const k of [-1,1]){
    for(const x of truck?[-1.826,2.241]:[-1.315,1.324]){
     const R=truck?.421:.334;
     wheel(x,z*k,R);
     put(new T.TorusGeometry(R+.061,.063,5,10,Math.PI),clr,x,R,z*k);
    }
    box(truck?3.0:1.75,.075,.27,truck?.206:0,truck?.446:.36,z*k,iron);
    box(.113,.113,z*2.08,(L/2+.065)*k,.523,0,0x8c8d7f);
   }
   box(L,.385,z*1.92,0,truck?.622:.527,0,clr);
   const cab=truck?1.33:-.286,W=truck?1.404:2.464,H=truck?1.935:1.383;
   box(W,.628,z*2,cab,H-.624,0,clr);box(W-.13,.632,z*1.87,cab,H,0,0x597079);
   box(W+.057,.142,z*2.08,cab,H+.347,0,0x292e2d);
   for(const x of [-1,0,1])for(const k of [-1,1])box(.075,.666,.078,cab+x*(W/2-.078),H,k*z*.934,clr);
   const start=cab+W/2;
   box(L/2-start,.519,z*1.55,(L/2+start)/2,H-.607,0,clr);
   box(.061,.517,1.05,L/2+.025,H-.607,0,iron);
   for(let j=-3;j<=3;j++)box(.013,.43,.018,L/2+.061,H-.607,j*.132,0xafab9a);
   for(const k of [-1,1])ball(L/2,H-.522,z*.77*k,.095,.105,.105,light,undefined,1);
   if(truck){
    box(3.55,.18,2.075,-1.273,.929,0,oak);
    for(let i=0;i<3;i++){
     for(const k of [-1,1])box(3.53,.168,.088,-1.273,1.108+.179*i,.996*k,i%2?0xa38560:0x877557);
     for(const x of [-3,.454])box(.078,.168,1.907,x,1.108+.179*i,0,0x977955);
    }
    for(let j=0;j<5;j++)for(const k of [-1,1])box(.073,.783,.062,-2.962+.833*j,1.297,k*1.067,iron);
   }else box(.506,.338,1.39,-1.772,.829,0,clr);
  }
 }

 if(m==='wirePost'){
   pole(0,0,0,.24,.188,.169,0x646864,12);
   pole(0,0,.24,1.21,.139,.114,0x686f6c,12);
   pole(0,0,1.21,6.91,.108,.073,0x929895,12);
   for(const h of [1.18,6.16,6.48,6.86])pole(0,0,h,h+.065,.117,.117,iron,10);
   pole(0,0,6.92,7.02,.087,.028,bronze);
 }
 if(m==='contactWire'){
   const v=([x,z],h)=>[x-r.at[0],h,z-r.at[1]],height=r.contactHeight;
   const [start,end]=r.axis;
   rod(v(start,height),v(end,height),.029,0x343b37);
   for(const [a,t,b] of r.crossSpans){
     for(const p of [a,b]){
       const u=v(p,6.51),w=v(t,5.75);
       arc(u,[(u[0]+w[0])/2,5.97,(u[2]+w[2])/2],w,.024,iron);
       const insulator=u.map((x,i)=>x+.13*(w[i]-x));
       ball(insulator[0],insulator[1]-.035,insulator[2],.092,.07,.092,0xb7af99);
     }
     rod(v(t,5.76),v(t,height),.025,iron);
     const [x,y,z]=v(t,height);
     pole(x,z,y,y+.13,.066,.059,0x5d5650,8);
   }
 }
 if(m==='billColumn'){
   pole(0,0,0,.096,.703,.684,0x746e64,24);
   pole(0,0,.096,.38,.636,.614,0x5f625d,24);
   pole(0,0,.38,3.073,.55,.55,0xd3cdb6,24);
   const inks=[0xefe9d2,0xbcaf98,0xb6b8a8,0xe5dcc4,0xdcd3b9,0xc0ad9d];
   for(let j=0;j<12;j++){
     const a=j*Math.PI/6,dx=Math.sin(a),dz=Math.cos(a);
     let y=.425;
     for(let k=0;k<4;k++){
       const h=[.68,.58,.76,.53][(j+k)%4];
       box(.269,h-.03,.016,dx*.555,y+h/2,dz*.555,inks[(j*5+k*7)%6]).rotation.y=a;
       y+=h;
     }
   }
   for(const h of [.347,3.056])pole(0,0,h,h+.085,.628,.628,iron,24);
   pole(0,0,3.14,3.26,.686,.41,bronze,24);
   pole(0,0,3.26,3.36,.41,.069,iron,18);
   ball(0,3.398,0,.067,.067,.067,bronze);
 }
 if(m==='stonePillar'){
   const sand=0xaf9e85,edge=0xccbfa6,shaded=0x8f826e;
   for(let i=0;i<3;i++)pole(0,0,.16*i,.16*(i+1),2.31-.23*i,2.31-.23*i,i===0?shaded:edge,8);
   for(const x of [-1,1])for(const z of [-1,1]){
     pole(x*1.86,z*1.86,0,.69,.172,.158,sand,8);
     pole(x*1.86,z*1.86,.69,.806,.185,.092,edge,8);
   }
   box(1.95,.29,1.95,0,.625,0,shaded);
   box(1.71,1.07,1.71,0,1.30,0,sand);
   box(1.98,.17,1.98,0,1.92,0,edge);
   for(let j=0;j<4;j++){
     const a=Math.PI*j/2,dx=Math.sin(a),dz=Math.cos(a);
     box(.73,.65,.045,dx*.861,1.30,dz*.861,shaded).rotation.y=a;
     pole(dx*.881,dz*.881,.78,1.03,.187,.21,edge,8);
   }
   pole(0,0,2,2.39,.714,.515,sand,12);
   pole(0,0,2.39,2.61,.547,.53,edge,12);
   pole(0,0,2.61,6.39,.354,.27,sand,12);
   pole(0,0,6.39,6.56,.337,.426,edge,12);
   box(.927,.15,.927,0,6.635,0,shaded);
   pole(0,0,6.71,7.29,.243,.148,sand,8);
   ball(0,7.44,0,.158,.185,.158,sand);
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
 if(m==='crown'||(m==='pollard'&&!r.spread)||m==='hedge'||m==='shrub'){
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
 // I. náměstí. Míry i materiály jsou orientační, snímky zachycují různá období.
 if(m==='perimeterSeat'){
  for(const x of [-2.78,0,2.78]){
   for(const u of [-.97,.97]){
    const p=x+u;
    for(const z of [-.205,.211])rod([p,.015,z],[p,.438,.69*z],.034);
    box(.093,.066,.555,p,.403,0);
    rod([p,.327,-.166],[p,.94,-.291],.034);
   }
   for(let j=0;j<4;j++)box(2.68,.048,.103,x,.456,-.143+j*.125,j%2?0xa57d50:0xb38a5b);
   for(let j=0;j<3;j++)box(2.68,.092,.04,x,.637+j*.121,-.19-j*.024,j%2?0x997045:0xb38a5b).rotation.x=-.19;
  }
 }
 if(m==='oldBasin'){
  for(const [a,b,r1,r2,c] of [[0,.105,3.47,3.47,0x948875],[.105,.22,3.21,3.19,stone],[.22,.33,2.96,2.96,0xab9d88],[.33,.75,2.83,2.9,stone],[.75,.89,3.01,3.01,0xd3c6b0],[.89,.902,2.73,2.73,0x709a9c]])
   pole(0,0,a,b,r1,r2,c,24);
  for(const [a,b,d,e] of [[.9,1.04,1.15,1.1],[1.04,1.22,.94,.87],[1.22,1.92,.74,.57],[1.92,2.12,.8,.82],[2.12,2.28,.6,.54],[2.28,3.09,.46,.24]])
   pole(0,0,a,b,d,e,0xb6a68c,8);
  ball(0,3.1,0,.33,.32,.28,stone);ball(.02,3.5,0,.165,.197,.15,0xcbbb9e,'body',1);
  for(let j=0;j<4;j++){const a=j*Math.PI/2;ball(.685*Math.sin(a),1.81,.685*Math.cos(a),.16,.172,.16,0x908679)}
 }
 if(m==='adlerCanopy'){
  const c=0xe6d4ad,w=len-.1;
  box(w,.115,.096,0,3.37,-1.47,bronze);
  for(let j=0;j<11;j++){
   const x=(j-5)*w/11,h=j%2?0xd4bf96:c;
   box(w/11,.056,3.016,x,3.038,0,h).rotation.x=.212;
   box(w/11,.255,.047,x,2.591,1.455,h);
   box(w/11,.05,.053,x,2.475,1.455,0xa67653);
  }
  for(const x of [-3.72,-1.86,0,1.86,3.72]){
   rod([x,3.306,-1.47],[x,2.658,1.442],.029);
   rod([x,2.287,-1.48],[x,2.727,.995],.025);
  }
  // Konzola vývěsního štítu, nápis není přepisován.
  rod([-3.314,5.08,-1.47],[-3.314,5.08,.38],.032);
  arc([-3.314,5.592,-1.46],[-3.314,5.26,-1.4],[-3.314,5.077,-.16],.029);
  for(const z of [-.888,.1])rod([-3.314,5.073,z],[-3.314,4.823,z],.017);
  box(.08,.99,1.46,-3.314,4.35,-.405,bronze);
  box(.097,.82,1.29,-3.314,4.35,-.405,0xb79761);
 }
 if(m==='glassKiosk'){
  box(1.09,.115,1.055,0,.0575,0,0x7d817b);
  box(.991,1.05,.925,0,.616,0,0x768178);
  box(.961,1.05,.905,0,1.64,0,0x455b60);
  for(const x of [-.483,.483])for(const z of [-.448,.448])box(.065,2.16,.069,x,1.17,z,iron);
  for(const x of [-.483,.483])box(.036,1.025,.04,x,1.64,0,0xaca88e);
  for(const z of [-.448,.448])box(.033,1.025,.036,0,1.64,z,0xaca88e);
  for(const y of [.196,1.14,2.137])box(1.056,.085,.982,0,y,0,0xa2a28f);
  box(1.144,.148,1.077,0,2.241,0,0x586864);box(1.065,.077,1.004,0,2.352,0,0x999780);
  box(.041,.183,.076,.359,1.031,.476,0x524a37);
 }
 if(m==='metalBins'){
  for(let j=-3;j<=3;j++){
   const x=.509*j,c=[0x8e958d,0x7e867f,0x9ea398][(j+4)%3],h=.711+.017*(j%3);
   pole(x,0,0,.066,.206,.204,iron,12);pole(x,0,.065,h,.196,.222,c,12);
   for(const v of [.19,.53,h])pole(x,0,v,v+.026,.23,.227,0x626e67,12);
   pole(x,0,h+.025,h+.102,.237,.147,0xabada2,12);
   arc([x-.104,h+.096,0],[x,h+.222,0],[x+.104,h+.096,0],.016);
   for(const a of [-1,1])box(.041,.039,.127,x+.228*a,h-.106,0,iron);
  }
 }
 // Hašlerova. Dvě nástěnná svítidla a samostatný stožár na nároží.
 if(m==='wallFluor'){
  const h=r.high;
  for(const y of [h-.984,h-.398]){box(.174,.197,.088,0,y,-1.183);rod([0,y,-1.184],[0,y,-1.028],.04)}
  rod([0,h-1.153,-1.028],[0,h-.291,-1.028],.043);
  arc([0,h-.291,-1.028],[0,h,-1.028],[0,h,-.69],.043);
  rod([0,h,-.69],[0,h,.354],.04);
  for(const z of [-.055,.33])rod([0,h,z],[0,h-.116,z],.033);
  box(.311,.122,1.35,0,h-.135,.512,0x576360);
  box(.247,.075,1.246,0,h-.229,.512,0xfff0cc);
  for(const z of [-.112,1.142])box(.285,.094,.049,0,h-.222,z,0x84887c);
 }
 if(m==='streetFluor'){
  pole(0,0,0,.12,.258,.242,0x838071);
  pole(0,0,.12,2.09,.206,.171,0x979788,10);
  pole(0,0,2.09,2.34,.172,.112,0xa09d8f,10);
  pole(0,0,2.34,7.98,.108,.056,0x62716c);
  for(const h of [2.28,7.71])pole(0,0,h,h+.1,h<4?.154:.085,h<4?.151:.085,iron);
  rod([0,7.872,0],[.79,8.132,0],.055);
  box(1.03,.158,.312,.964,8.16,0,0x545e5d).rotation.z=.22;
  box(.902,.092,.244,.981,8.036,0,0xffefd0).rotation.z=.22;
 }
 if(m==='gardenLantern'){
  pole(0,0,0,.14,.21,.205,0x535f55);
  pole(0,0,.14,.72,.155,.091,0x68756b);
  pole(0,0,.72,3.54,.064,.045,0x777e70);
  pole(0,0,3.54,3.67,.08,.19,iron,6);
  pole(0,0,3.67,4.07,.154,.194,0xffedc4,6);
  pole(0,0,4.07,4.19,.224,.036,iron,6);
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3;
   rod([.154*Math.sin(a),3.67,.154*Math.cos(a)],[.194*Math.sin(a),4.07,.194*Math.cos(a)],.016);
  }
 }
 if(m==='crossPost'){
  pole(0,0,0,.75,.154,.145,0xe2dfcc);
  pole(0,0,.75,7.44,.115,.065,0x595342);
  box(.744,.09,.07,0,7.31,0,iron);
  for(const x of [-.31,-.188,.188,.31]){
   pole(x,0,7.28,7.46,.025,.02);
   pole(x,0,7.4,7.47,.05,.04,0xd3cfc0);
  }
 }
 if(r.id==='dobrovolcu-05'){
  // Viditelný pás trávníku na straně kostela. Obruba se u konce vrací k rohu.
  const half=len*.5,d=r.baseDepth;
  const lawn=new T.Shape();
  lawn.moveTo(-half+.08,.01);lawn.lineTo(half-.44,.01);
  lawn.quadraticCurveTo(half,.01,half,.49);lawn.lineTo(half,d-.018);
  lawn.lineTo(-half+.04,d-.018);lawn.closePath();
  put(new T.ShapeGeometry(lawn,6).rotateX(-Math.PI/2),0x92ad69,0,.084,0,'grass');
  box(len-.47,.132,.149,-.184,.058,-.004,0xbbaf96,'paving');
  box(.115,.131,d-.411,half-.063,.058,-d/2-.188,0xb7ad97,'paving');
  for(let i=0;i<5;i++){
   const a=(i+.5)*Math.PI/10;
   box(.148,.131,.138,half-.43+.368*Math.sin(a),.058,-.368+.368*Math.cos(a),0xbbaf96,'paving').rotation.y=a
  }
 }
 if(m==='yardGrille'){
  const depth=r.baseDepth-.16;
  box(len-.27,.113,depth,0,.061,-.153-depth*.5,0x877557,'paving');
  box(len-.33,.021,depth-.072,0,.125,-.153-depth*.5,0x909653,'grass');
  for(const x of [-len/2+.065,len/2-.065])box(.13,.21,depth+.013,x,.106,-.146-depth*.5,0x998e7c,'paving');
  const n=Math.max(2,Math.round(len/2.1));
  box(len,.235,.252,0,.12,0,0x998e7c);
  for(let i=0;i<=n;i++){
   const x=(len-.148)*(i/n-.5);
   box(.115,1.19,.109,x,.65,0);ball(x,1.283,0,.069,.069,.069,iron);
  }
  for(const h of [.31,.96,1.053])box(len-.09,.038,.049,0,h,0);
  for(let i=0;i<6*n;i++){
   const x=(len-.15)*((i+.5)/(6*n)-.5);
   box(.031,.88,.031,x,.68,0);
   if(i%2===0)rod([x-.135,.71,0],[x,.885,0],.014);
   else rod([x,.88,0],[x+.135,.71,0],.014)
  }
 }
 if(m==='oneBin'){
  const c=0x8e9089;
  pole(0,0,0,.86,.216,.255,c,12);
  for(const h of [.035,.68,.827])pole(0,0,h,h+.038,.266,.266,0x777a71,12);
  pole(0,0,.866,.951,.269,.109,0x9d9e93,12);
  box(.13,.051,.041,0,.969,0);
  for(const z of [-.265,.265])box(.134,.048,.048,0,.74,z,0x686b63)
 }
 if(m==='postBox'){
  const h=r.high,c=0x4d544c;
  box(.575,.585,.375,0,h,0,c);
  box(.644,.06,.41,0,h+.297,0,0x373f38).rotation.x=.204;
  box(.391,.042,.024,0,h+.138,.188,0x242822);
  box(.554,.04,.39,0,h-.28,0,iron);
  box(.107,.056,.02,0,h-.027,.19,0xa38c55);
 }
 if(m==='globeWall'){
  box(.152,.24,.055,0,r.high,-.328);
  rod([0,r.high,-.32],[0,r.high,.08],.04);
  ball(0,r.high,.104,.232,.235,.232,0xf4ecd7,'body',2);
 }
 if(m==='yieldBack'){
  pole(0,0,0,2.4,.046,.039,0x495750);
  const pts=[-.383,2.56,.053,.383,2.56,.053,0,1.908,.053];
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pts,3));
  geo.setIndex([0,2,1]);geo.computeVertexNormals();
  put(geo.toNonIndexed(),0x989983);
  for(let i=0;i<3;i++)rod(pts.slice(i*3,i*3+3),pts.slice(((i+1)%3)*3,((i+1)%3)*3+3),.02,0x596257);
 }
 if(m==='tramShelter'){
  const c=0x536861;
  box(len,.156,1.84,0,.078,0,0xb7af99,'paving');
  for(const z of [-.868,.868])box(len,.137,.083,0,.103,z,0xd4cab7,'paving');
  for(const x of [-4.94,0,4.94]){
   pole(x,.29,.151,2.92,.066,.059,c);
   rod([x,2.51,.29],[x,2.898,-.777],.045,c);
   rod([x,2.69,.29],[x,2.944,.81],.041,c);
   box(.088,.103,1.77,x,2.936,0,c).rotation.x=-.048;
  }
  for(const z of [-.826,0,.826])box(10.49,.092,.062,0,2.954+z*.048,z,c);
  box(10.541,.075,1.797,0,3.012,0,0xa3a99d).rotation.x=-.048;
  for(let j=0;j<61;j++)box(.055,.058,1.801,(j-30)*.1732,3.06,0,0xbcbeb0).rotation.x=-.048;
  pole(5.77,.427,.155,.761,.13,.076,c);pole(5.77,.427,.76,3.06,.051,.044,c);
  box(.34,.38,.058,5.77,2.706,.46,0xd2c7af);
 }
 if(m==='stopTrack'){
  for(const z of [-.718,.718]){
   box(len,.051,.116,0,.042,z,0x645f56,'paving');
   box(len,.019,.066,0,.075,z+.022,0xbcb6a8,'paving')
  }
 }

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
 if(m==='longVehicle'&&r.relativeLength)g.scale.x=r.relativeLength;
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
   const period=r.comparison||(
     r.zone==='siroka'?(['siroka-01','siroka-02'].includes(r.id)?'rozebrana-siroka':'siroka-1913'):
     r.zone==='mir'&&!['column','sidewalk'].includes(r.model)?'mir-common':
     r.zone==='nadrazi'?'depot':
     aerialTransport(r)?'station-1964':
     r.zone==='brana'?'station':
     r.zone==='trh'&&r.refs?.some(id=>id.startsWith('F28-'))?'market':'shared');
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
  const g=model(r);storeMesh(g,r,kinds[r.model]||'mesto',r.sourceKind==='plan'?'plan':r.tile?'ortho':'photo');
  const box=new T.Box3().setFromObject(g);
  const center=box.getCenter(V());
  if(r.model==='footbridge')center.set(r.at[0],g.position.y+.205,r.at[1]);
  if(r.model==='boarding')center.set(r.at[0],g.position.y+.134,r.at[1]);
  if(r.model==='wallFluor')center.copy(g.localToWorld(V(0,r.high-.17,.513)));
  if(r.model==='globeWall')center.copy(g.localToWorld(V(0,r.high,.104)));
  if(r.model==='postBox')center.copy(g.localToWorld(V(0,r.high,0)));
  if(r.model==='yardGrille')center.copy(g.localToWorld(V(0,.962,0)));
  if(r.model==='gardenLantern')center.copy(g.localToWorld(V(0,2.52,0)));
  if(r.model==='crossPost')center.copy(g.localToWorld(V(0,3.8,0)));
  if(r.model==='tramShelter')center.copy(g.localToWorld(V(0,1.53,.29)));
  if(r.model==='stopTrack')center.copy(g.localToWorld(V(0,.074,.738)));
  if(r.model==='yieldBack')center.copy(g.localToWorld(V(0,2.32,.053)));
  if(r.id==='dobrovolcu-05')center.copy(g.localToWorld(V(0,.49,0)));
  if(r.model==='streetFluor')center.copy(g.localToWorld(V(0,4.145,0)));
  if(r.model==='adlerCanopy')center.copy(g.localToWorld(V(0,3.04,0)));
  if(r.model==='perimeterSeat')center.copy(g.localToWorld(V(0,.456,.043)));
  if(r.id==='divadlo-08')center.set(r.rails[0][1][0]-2,g.position.y+.021,r.rails[0][1][1]-.49);
  if(r.id==='sad-05')center.set(r.at[0],g.position.y+.063,r.at[1]);
  if(r.model==='terrace')center.set(r.at[0],g.position.y+1.91,r.at[1]);
  if(r.model==='schoolFence')center.set(r.at[0],g.position.y+1.36,r.at[1]);
  if(r.model==='walk')center.set(r.at[0],g.position.y+.063,r.at[1]);
  if(r.model==='brewGate')center.set(r.at[0],g.position.y+2.21,r.at[1]);
  if(r.model==='parkPole')center.set(r.at[0],g.position.y+6.97,r.at[1]);
  if(r.id==='sever-03')center.set(r.at[0]-19.5,g.position.y+.218,r.at[1]-30.6);
  if(r.id==='uzka-01')center.set(r.at[0]+.736*Math.cos(r.angle*rad),g.position.y+r.high-.124,r.at[1]+.736*Math.sin(r.angle*rad));
  if(r.id==='uzka-08')center.set(r.at[0],g.position.y+.124,r.at[1]);
  if(r.id==='uzka-09')center.set(r.at[0]+.47*Math.cos(r.angle*rad),g.position.y+.33,r.at[1]+.47*Math.sin(r.angle*rad));
  if(r.model==='hookPost')center.set(r.at[0],g.position.y+r.high*.51,r.at[1]);
  if(r.model==='insetRail'||r.model==='stairPath')center.set(r.at[0],g.position.y+.12,r.at[1]);
  if(r.model==='isolators')center.set(r.at[0],g.position.y+r.high,r.at[1]);
  if(r.model==='coachLamp')center.set(r.at[0]+.33*Math.cos(r.angle*rad),g.position.y+4.41,r.at[1]+.33*Math.sin(r.angle*rad));
  if(r.model==='wireSet')center.set(r.at[0],g.position.y+r.high-.21+.16,r.at[1]);
  if((r.zone==='siroka'&&r.model==='sidewalk')||r.id==='okruzni-03')center.set(r.at[0],g.position.y+.124,r.at[1]);
  if(r.id==='siroka-04')center.set(-24.4,g.position.y+.046,-243.69);
  if(r.model==='fanPaving')center.set(r.at[0],g.position.y+.049,r.at[1]);
  if(r.model==='cobbles')center.set(r.at[0],g.position.y+.046,r.at[1]);
  if(r.spread)center.set(r.at[0],g.position.y+2.55,r.at[1]);
  if(r.model==='poleRack')center.y=g.position.y+9.6;
  if(r.model==='platform')center.set(r.at[0],g.position.y+r.rise,r.at[1]);
  if(r.model==='contactWire')center.set(r.at[0],g.position.y+r.contactHeight,r.at[1]);
  points.set(r.id,{box,center});
 }
 const woods=data.areas.filter(s=>s.canopyPoints?.length).map(s=>({...s,canopyGroupId:s.id}));
 const stands=buildCanopyStands(woods,appearance);scene.add(stands.root);
 for(const r of data.areas){
   const g=new T.Group();
   for(const part of r.parts){
     const path=ring=>ring.map(([x,z])=>new T.Vector2(x,-z));
     const shape=new T.Shape(path(part[0]));
     for(const hole of part.slice(1))shape.holes.push(new T.Path(path(hole)));
     const c={oval:0xbf8767,travnik:0x9cae76,hriste:0xc9ae87,dvur:0xbdb6a4,voda:0x669ea1,svetly_pas:0xc2b59b,zahony:0xad936a,zahrada:0x95ac66,porost:0x69874d,sad:0x9caf69,upravena_plocha:0xb6b78a}[r.kind];
     const o=new T.Mesh(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:c}));
     o.position.y=.097;o.userData.part=['oval','hriste','dvur','svetly_pas','voda'].includes(r.kind)?'paving':'grass';g.add(o)
   }
   if(r.kind==='oval'){
    // Keep the infield as an independent pickable polygon. Slightly raise the two light track edges.
    for(const [i,ring] of r.measured.entries()){
     const pts=ring.slice(0,-1),n=pts.length,out=[];
     for(let k=0;k<n;k++){
      const a=pts[(k+n-1)%n],b=pts[(k+1)%n],t=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const w=i===0 ? .73:-.52;
      out.push([pts[k][0]+w*Math.sin(t),pts[k][1]-w*Math.cos(t)]);
     }
     const make=p=>p.map(([x,z])=>new T.Vector2(x,-z));
     const rim=new T.Shape(make(i===0?pts:out));rim.holes.push(new T.Path(make(i===0?out:pts)));
     const o=new T.Mesh(new T.ExtrudeGeometry(rim,{depth:.115,bevelEnabled:false}).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xddc9a9}));
     o.position.y=.077;o.userData.part='paving';g.add(o)
    }
   }
   storeMesh(g,r,r.kind==='voda'?'voda':r.canopyPoints?'porost':'zahrady','ortho');
   const box=new T.Box3().setFromObject(g);points.set(r.id,{box,center:r.canopyPoints||r.kind==='oval'||r.kind==='voda'||r.kind==='svetly_pas'?V(r.at[0],.097,r.at[1]):box.getCenter(V())});
   // U členitých dvorů leží střed obálky někdy na vedlejším pozemku.
   if(r.kind==='dvur')points.get(r.id).center.set(r.at[0],.097,r.at[1]);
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
 let station64=false,groups=[],mode='crowns',quality='all',filter='all',selected=null;
 const outline=new T.Box3Helper(new T.Box3(),0xc98429);outline.visible=false;scene.add(outline);
 function comparedStreet(){
  const selectedItem=items.get(selected);
  return (selectedItem?.comparison||['siroka-01','siroka-02'].includes(selected))&&(filter==='all'||filter==='photo')?selectedItem.streetId:null;
 }
 function visible(b){
  const historical=comparedStreet();
  if((b.period==='rozebrana-siroka'&&historical!==28)||(b.period==='siroka-1913'&&historical===28))return false;
  if(b.period==='cukrovar-drive'&&historical!==62)return false;
  if(b.source==='plan'&&filter!=='all')return false;
  if(b.period==='park-pivovar'&&historical!==7)return false;
  if((b.period==='depot'&&historical===128)||(b.period==='stare-nadrazi'&&historical!==128))return false;
  if(b.period==='station-1964'&&(!station64||historical===112))return false;
  if((b.period==='station'&&historical===112)||(b.period==='tramvaj-treti'&&historical!==112))return false;
  if(b.period==='mir-common'&&historical===110||b.period==='market'&&historical===111)return false;
  if(b.period==='starsi-dlazba'&&historical!==110||b.period==='starsi-doprava'&&historical!==111)return false;
  if(b.source==='photo'&&filter==='ortho'||filter==='none'||filter==='photo'&&b.source==='ortho')return false;
  if(b.layer==='doprava'&&!groups.includes('vozidla'))return false;
  if(b.layer==='voda'&&!groups.includes('voda'))return false;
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
  outline.visible=!!p&&!['voda','oval','travnik','porost','svetly_pas'].includes(items.get(selected)?.kind)&&selected!=='brana-14'&&!['stairPath','insetRail','squarePaving','sidewalk','tramTrack','contactWire','yardTracks','platform','wireSet','cobbles','fanPaving','trench','rubble','walk','parterre','footbridge','quay','schoolFence','terrace','brewGate','brewWall'].includes(items.get(selected)?.model)&&batches.some(b=>b.m.visible&&b.ends.some(e=>e.record.id===selected));
  if(outline.visible)outline.box.copy(p.box).expandByScalar(.24);
  // U natočených řad kopíruje rámeček jejich směr a nepřekrývá vedlejší vstup.
  outline.rotation.y=0;
  if(outline.visible){
   const rec=items.get(selected);
    if(aerialTransport(rec)&&rec.model!=='car'){
     const long=rec.model==='longVehicle';
     const length=long?rec.length:10.82, width=long?rec.wide:2.56;
     const c=p.box.getCenter(V());
     c.y+=.04;
     outline.box.setFromCenterAndSize(c,V(length,p.box.max.y-p.box.min.y,width)).expandByScalar(.04);
     outline.rotation.y=-rad*rec.angle+(long?0:Math.PI/2);
    }else if(['perimeterSeat','metalBins','adlerCanopy','wallFluor','streetFluor','glassKiosk','yardGrille','tramShelter','stopTrack','globeWall','postBox','yieldBack'].includes(rec?.model)||rec?.id==='dobrovolcu-05'){
    const c=p.box.getCenter(V());
    c.x=rec.at[0];c.z=rec.at[1];
    if(rec.baseDepth){
     const off=rec.baseDepth-rec.wide*.5;
     c.x+=Math.sin(rec.angle*rad)*off;c.z-=Math.cos(rec.angle*rad)*off;
    }
    outline.box.setFromCenterAndSize(c,V(rec.length,p.box.max.y-p.box.min.y,rec.wide)).expandByScalar(.085);
    outline.rotation.y=-rad*rec.angle;
   }
  }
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
  const size=z?z.span:o.focus||Math.max(14,p.box.getSize(V()).length()*1.45);
  const dir=z?V(.22,1,.65):o.parts?V(.02,1,.21):V(.25,1,.69);
  if(id==='siroka'||o?.zone==='siroka')dir.set(-.86,.94,.52);
  if(o?.zone==='divadlo')dir.set(1,1,.24);
  if(o?.zone==='okruzni')dir.set(-.7,1,.8);
  if(o?.model==='heritageTram'||o?.model==='tramTrack')dir.set(-.83,.88,-.54);
  if(o?.comparison==='tramvaj-treti'){
    if(o.model==='heritageTram')dir.set(.68,.30,1);
    if(o.model==='tramTrack'||o.model==='contactWire')dir.set(.74,.97,1);
    if(o.model==='wirePost')dir.set(.7,.57,.99);
    if(o.model==='billColumn'||o.model==='stonePillar')dir.set(.84,.5,.75);
  }
  if(id==='nadrazi')dir.set(1,.69,.43);
  if(o?.zone==='nadrazi'&&o.model==='bus')dir.set(.35,.76,1);
  if(o?.model==='platform')dir.set(1,.73,.32);
  if(o?.model==='stairs')dir.set(1,.57,.53);
  if(id==='sladovna')dir.set(.84,1.35,.35);
  if(o?.zone==='sladovna')dir.set(1,.36,.15);
  if(id==='pivovar'||o?.zone==='pivovar')dir.set(-.42,.84,.83);
  if(o?.model==='walk'){p.box.getCenter(c);dir.set(-.38,1,.48)}
  if(o?.model==='parkPole'){c.y=4.4;dir.set(-.84,.45,.34)}
  if(o?.model==='railCar')dir.set(.92,.56,-.39);
  if(o?.id==='sever-03')p.box.getCenter(c);
  if(o?.model==='periodSconce')dir.set(.04,.21,1);
  if(o?.model==='yardTracks'||o?.model==='yardPole')dir.set(.93,.54,-.68);
  if(id==='nadrazni'){dir.set(-.23,.14,1);c.y=5.55}
  if(o?.model==='awning')dir.set(.04,.31,1);
  if(o?.model==='poleRack')dir.set(-.56,.19,1);
  if(o?.kind==='svetly_pas'||o?.kind==='voda')p.box.getCenter(c);
  if(id==='skolni'||o?.spread)dir.set(-.06,.39,1);
  if(id==='kabatnicka')dir.set(-.62,.45,-1);
  if(o?.model==='slatGate')dir.set(-.58,.44,-1);
  if(o?.zone==='vozy'){
   // At the south end, the station itself hides the view from the square.
   const laneB=(o.track||o.id)==='kolej-B'||o.at[1]>-1230;
   if(o.model==='railCar')dir.set(laneB?-.98:.56,.66,laneB?-.23:.89);
   else dir.set(laneB?-.82:.82,1.35,laneB?-.55:.55);
  }
  if(o?.model==='postLamp')dir.set(-1,.52,.16);
  if(o?.model==='isolators')dir.set(.46,.22,1);
  if(o?.model==='coachLamp')dir.set(-.17,.23,-1);
  if(o?.model==='wireSet')dir.set(-.54,.29,-1);
  if(o?.model==='cobbles')dir.set(o.zone==='skolni'?.17:-.63,1,o.zone==='skolni'?1:-1);
  if(o?.model==='brush'||id==='podkostelem')dir.set(-1,.51,.28);
  if(o?.model==='sidewalk')dir.set(-.55,1,.47);
  if(o?.model==='pram'||o?.model==='bicycle')dir.set(-.83,.64,.65);
  if(o?.model==='flatbed'||o?.model==='saloon')dir.set(.46,.59,1);
  if(id==='muzeum'||o?.zone==='muzeum')dir.set(.46,1,.75);
  if(o?.id==='muzeum-01')dir.set(-.12,.18,1);
  if(o?.id==='muzeum-02'||o?.id==='muzeum-03')dir.set(.485,.78,.829);
  if(o?.id==='muzeum-04')dir.set(-.28,.51,.86);
  if(id==='gymnazium'||o?.zone==='gymnazium')dir.set(1,.42,.26);
  if(o?.model==='schoolFence')dir.set(1,.24,.22);
  if(o?.id==='gymnazium-04'){c.y=4.62;dir.set(.74,.37,.71)}
  if(id==='hnevin'||o?.zone==='hnevin')dir.set(.57,.4,1);
  if(o?.model==='terrace')dir.set(-.27,.295,1);
  if(o?.model==='paleTree')dir.set(1,.43,-.51);
  if(id==='kasarna'||o?.zone==='kasarna')dir.set(-.84,.85,-.13);
  if(o?.canopyPoints)dir.set(.19,1,.45);
  if(id==='jeronym'||o?.zone==='jeronym')dir.set(-.86,.68,.26);
  if(o?.model==='footbridge')dir.set(.78,.86,.61);
  if(o?.model==='quay'||o?.id==='jeronym-07')dir.set(-.87,.87,-.25);
  if(id==='divadlo'||o?.zone==='divadlo')dir.set(-.63,.834,1);
  if(o?.id==='divadlo-08'||o?.id==='divadlo-12')dir.set(.46,1,.65);
  if(id==='sad'||o?.zone==='sad')dir.set(1,.48,.34);
  if(o?.id==='sad-05')dir.set(.34,1,.29);
  if(o?.zone==='sad'&&o?.model==='paleTree')dir.set(.09,1,.28);
  if(o?.id==='sad-06')dir.set(-.76,.72,.24);
  if(o?.rider)dir.set(.35,.235,.89);
  if(o?.model==='perimeterSeat'){
   const a=o.angle*rad;dir.set(-Math.sin(a)+.21*Math.cos(a),.53,Math.cos(a)+.21*Math.sin(a));
  }
  if(o?.model==='oldBasin')dir.set(.58,.66,1);
  if(o?.model==='wallFluor')dir.set(.97,.23,.69);
  if(o?.model==='streetFluor')dir.set(.57,.48,.94);
  if(o?.model==='adlerCanopy')dir.set(1,.29,1.08);
  if(o?.model==='glassKiosk'||o?.model==='metalBins')dir.set(1,.38,.53);
  if(o?.model==='longVehicle')dir.set(-.93,.55,.44);
  // Západní fronta zakrývá stání. Pohled z volného středu náměstí.
  if(o?.zone==='brana'&&o.model==='longVehicle')dir.set(.94,.74,.36);
  if(o?.zone==='brana'&&o.model==='bus'){
   c.set(52.45,1.52,-106.75);
   return [c,c.clone().addScaledVector(V(-.67,.61,1).normalize(),29/Math.min(1,aspect))];
  }
  // U štíhlého sloupu se kamera při zúžení výřezu nesmí posunout dovnitř domu.
  if(o?.id==='sad-13'&&aspect<1)return [c,c.clone().addScaledVector(dir.normalize(),size*1.34)];
  if(o?.id==='siroka-04'||o?.id==='siroka-08'){
   c.set(-20.6,1.6,-244);
   return [c,c.clone().addScaledVector(V(.21,.98,1).normalize(),33.6/Math.min(1,aspect))];
  }
  if(o?.kind==='oval')p.box.getCenter(c);
  if(o?.zone==='siroka'){
   if(o.model==='cobbles'||o.model==='sidewalk'||o.model==='trench')dir.set(.275,.76,.76);
   if(o.model==='rubble')dir.set(.31,.67,1);
   if(o.model==='wireSet'||o.id==='siroka-11')dir.set(-.83,.19,.59);
   if(o.id==='siroka-10')dir.set(.79,.12,1);
  }
  if(id==='uzka'){
   // Cílem je souvislý záběr uličkou mezi stěnami, nikoli pohled skrz střechu.
   c.set(18.14,3.54,-319.96);
   return [c,c.clone().addScaledVector(V(.442,.15,.897).normalize(),aspect<1?15.7:13.9)];
  }
  if(o?.zone==='uzka'){
   const narrow=aspect<1;
   let distance=size*(narrow?1.67:1.28);
   if(o.model==='wall'){dir.set(.651,.11,.866);distance=narrow?7.3:5.82}
   if(o.model==='isolators'){dir.set(-.018,.14,1);distance=narrow?4.7:3.85}
   if(o.model==='cobbles'){dir.set(.456,.56,.905);distance=narrow?14.1:12.9}
   if(o.model==='sidewalk'){dir.set(.62,.67,.851);distance=narrow?10.3:8.4}
   if(o.model==='rubble'){dir.set(.24,.62,.97);distance=narrow?8.3:7.25}
   return [c,c.clone().addScaledVector(dir.normalize(),distance)];
  }
  if(o?.zone==='cukrovar'||id==='cukrovar'){
   if(o?.model==='insetRail')dir.set(.124,1,.95);
   else if(o?.model==='hookPost')dir.set(-.37,.43,1);
   else dir.set(-.48,.76,1);
  }
  if(o?.model==='stairPath')dir.set(.74,1.22,.39);
  if(o?.model==='fanPaving')dir.set(-.69,1,.74);
  if(o?.id==='okruzni-03')dir.set(-.24,1,.78);
  if(['dobrovolcu','rosy','sadyzapad','jablonskeho','ustit'].includes(o?.zone)||o?.id==='mir-49'){
   const a=o.angle*rad;
   dir.set(-Math.sin(a)+.21*Math.cos(a),.38,Math.cos(a)+.21*Math.sin(a));
   if(o.model==='wallFluor')dir.set(-Math.sin(a)+.65*Math.cos(a),.35,Math.cos(a)+.65*Math.sin(a));
   if(o.id==='rosy-01')dir.set(.9,.35,-.68);
   if(o.id==='dobrovolcu-04')dir.set(-.89,.32,-.64);
   if(o.model==='tramShelter')dir.set(.94,.46,-.475);
   if(o.model==='stopTrack')dir.set(.67,1,-.283);
   if(o.model==='yardGrille')dir.set(-.47,.66,-.83);
   if(o.model==='double'||o.model==='gardenLantern'||o.model==='hedge')dir.set(.254,.56,.77);
   if(o.id==='sadyzapad-06'||o.id==='sadyzapad-07'||o.id==='sadyzapad-08')dir.set(.97,.65,-.17);
   if(o.id==='jablonskeho-01')dir.set(-.72,.41,.69);
   if(o.id==='dobrovolcu-05')dir.set(-.24,.93,-.9);
  }
  if(['mir-46','mir-47','mir-48'].includes(o?.id))dir.set(-.54,.59,-.76);
  if(['rosy','dobrovolcu','ustit','sadyzapad','jablonskeho'].includes(o?.zone)||o?.id==='mir-49')return [c,c.clone().addScaledVector(dir.normalize(),Math.min(1.59,1.29/Math.min(1,aspect))*size)];
  const distance=size*(o?.model==='insetRail'?1.68:1.34)/Math.min(1,aspect);
  return [c,c.clone().addScaledVector(dir.normalize(),distance)]
 }
 function pick(ray){
  const h=ray.intersectObjects(batches.filter(b=>b.m.visible).map(b=>b.m),false)[0];
  const stand=stands.pick(ray);
  if(stand&&(!h||stand.distance<h.distance))return stand;
  if(h){const index=batches.find(b=>b.m===h.object).ends.find(e=>e.end>h.faceIndex);if(index)return {id:index.record.id,distance:h.distance}}
  return null;
 }
 return {destination,pick,comparedStreet,configure(next,id,mask,show64){station64=show64;groups=next;selected=id;filter=mask;refresh()},season(next,q){if(next!==mode||q!==quality){mode=next;quality=q;refresh()}},
  inspect:project=>({selected,filter,station64,batches:batches.filter(b=>b.m.visible).length,stands:stands.inspect(),items:[...points].map(([id,p])=>({id,screen:project(p.center),visible:batches.some(b=>b.m.visible&&b.ends.some(e=>e.record.id===id))}))})}
}
