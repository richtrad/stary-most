import * as T from 'three';
import {autumnLeaves, hasCrowns} from '../vzhled.js?v=20261120-podzim';

const Y = new T.Vector3(0,1,0);
const summerLeaves = {
  atlas: [0x658249,0x758b50,0x59794b,0x728849,0x68875b,0x829454],
  minimapa: [0x6c9e47,0x97b945,0x4c874b,0x82a344,0x579259,0xa0b455]
};
function noise(id) {
  let n=2166136261;
  for(const c of id)n=Math.imul(n ^ c.charCodeAt(0),16777619);
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
}

// Odhad tvaru koruny u fasády. Těžiště porostu, kmen a původní označení pramene
// se v katalogu nemění. Pro jiný odečet polohy či průměru se návrh nepoužije.
// X,Z,průměr | dvě diagonály a společný nediagonální člen změny tvaru a posun X,Z.
const crownFits = new Map([
  ["K02",[-48.394,-87.977,4,0.9945246,-0.0489213,0.5710299,0.1243813,0.566051]],
  ["K04",[-132.794,-103.277,6,0.9939938,-0.0594452,0.4120429,-0.038867,-0.1996569]],
  ["M-J-04",[221.58,-627.67,7,0.9238837,-0.1637169,0.6531432,-0.5765796,-1.0095094]],
  ["M-fine_Hrbitov-13",[11.25,452.25,8,0.7274358,-0.0261666,0.9974897,-0.7795046,-0.1596128]],
  ["M-fine_Hriste-04",[568.5,-1337,8,0.9645758,-0.0775328,0.8321059,-0.1306602,-0.7203969]],
  ["T64-3C-012",[-104.167,-720,9,0.7523607,-0.1396858,0.9202537,-1.0720973,-0.5263674]],
  ["T64-3C-023",[142.083,-350,7,0.9862401,-0.0538998,0.7902494,0.1381239,0.5848522]],
  ["T64-3D-001",[426.25,-515.833,8,0.9535474,-0.1284147,0.6451459,-0.4454127,-1.2061103]],
  ["T64-3D-003",[435,-485.417,8,0.956431,-0.0495363,0.9436942,-0.1933084,-0.2234681]],
  ["T64-4C-002",[164.167,-230.417,8,0.6388944,0.1310765,0.9533686,-1.269735,0.2655768]],
  ["T64-4C-008",[150.417,-79.583,8,0.6444669,0.1176123,0.9613613,1.1298182,-0.3257617]],
  ["T64-4C-012",[89.583,174.583,10,0.9864966,0.0456849,0.4652895,-0.4095065,1.998708]],
  ["T64-4C-013",[85.417,161.25,8,0.9915252,-0.0466216,0.7454271,0.0335945,0.1209672]],
  ["T64-4C-014",[75,162.5,8,0.9513486,-0.096495,0.8092282,0.1672703,0.7403668]],
  ["T64-4C-017",[42.5,179.583,7,0.8821893,-0.0981989,0.9181675,-0.4099789,-0.3207606]],
  ["T64-4C-022",[128.75,171.25,8,0.9951409,-0.0217609,0.9026538,0.0605917,0.280155]],
  ["T64-4C-035",[-215.417,169.167,8,0.6846262,-0.1462784,0.9011658,1.15824,0.5914736]],
  ["T64-4D-003",[381.667,-87.5,9,0.9785297,0.0580989,0.8158899,-0.2452348,0.6819199]],
  ["T64-5C-034",[200.417,540,9,0.839699,0.2095907,0.7271728,-1.0682891,1.2281102]],
  ["N64-DVACLAV08",[83,-747,5,0.9986661,0.0131925,0.8696156,0.0388211,-0.2500801]],
  ["N64-R01-3D-35",[533,-746,6,0.9859459,0.0298924,0.9364319,0.0745416,-0.1564043]]
]);
function fitNearWall(tree){
  const fit=crownFits.get(tree.id);
  if(!fit)return;
  const [x,z,d,a,b,c,dx,dz]=fit;
  if(Math.abs(x-tree.center.x)>.002||Math.abs(z-tree.center.z)>.002||Math.abs(d-tree.span)>.002)return;
  const transform=new T.Matrix4().set(
    a,0,b,x+dx-a*x-b*z,
    0,1,0,0,
    b,0,c,z+dz-b*x-c*z,
    0,0,0,1
  );
  tree.crownFit=transform;
}
function fitBranch(tree,point){
  const t=(point.y/tree.height-.41)/.17;
  if(!tree.crownFit||t<=0)return point;
  return point.clone().lerp(point.clone().applyMatrix4(tree.crownFit),Math.min(1,t));
}

export function buildTrees(scene,city,catalog,appearance) {
  const root=new T.Group();root.name='Stromy 1964 · OpenAI Codex (GPT-6)';scene.add(root);
  const [ox,oy]=city.crs.origin5514;
  const trees=catalog.features.map(({id,properties:p})=>{
    const random=noise(id), span=p.diameter_m_approx, height=span*(1.0+.28*random())+1.7;
    return {id,p,center:new T.Vector3(p.sjtsk[0]-ox,0,oy-p.sjtsk[1]),span,height,random};
  });
  trees.forEach(fitNearWall);
  const byId=new Map(trees.map(t=>[t.id,t]));
  const wood=[],tips=[],leaves=[],shadows=[];
  const matrix=new T.Matrix4(),rot=new T.Quaternion(),tmp=new T.Vector3();
  function segment(out,tree,start,end,radius) {
    if(tree.crownFit){start=fitBranch(tree,start);end=fitBranch(tree,end)}
    const axis=end.clone().sub(start);
    rot.setFromUnitVectors(Y,tmp.copy(axis).normalize());
    matrix.compose(start.clone().lerp(end,.5),rot,new T.Vector3(radius,axis.length(),radius));
    out.push({tree,matrix:matrix.clone(),color:'#725a42'});
  }
  function lump(t,x,y,z,sx,sy,sz,yaw) {
    rot.setFromEuler(new T.Euler(.1*t.random(),yaw,.09*t.random()));
    matrix.compose(new T.Vector3(x,y,z),rot,new T.Vector3(sx,sy,sz));
    if(t.crownFit)matrix.premultiply(t.crownFit);
    leaves.push({tree:t,matrix:matrix.clone()});
  }
  for(const t of trees){
    const {center:c,span:d,height:h,random:r}=t;
    const angle=r()*Math.PI*2;
    t.shade=Math.floor(r()*summerLeaves.atlas.length);
    const breadth=.85+r()*.25, asymmetry=.06+r()*.09, lobes=3+Math.floor(r()*3);
    const rise=.65+r()*.12, slope=.17+r()*.06;
    const crotch=c.clone().add(new T.Vector3(.09,h*.41,-.04));
    segment(wood,t,c,crotch,.095+.017*d);
    const top=c.clone().add(new T.Vector3(.06*d,h*.88,.03*d));
    segment(tips,t,crotch,top,.07+.009*d);
    lump(t,c.x+Math.cos(angle)*asymmetry*d,h*rise,c.z+Math.sin(angle)*asymmetry*d,d*.32*breadth,h*(.98-rise),d*.31,angle);
    for(let j=0;j<lobes;j++){
      const a=angle+j*Math.PI*2/lobes+(r()-.5)*.58, dir=new T.Vector3(Math.cos(a),0,Math.sin(a));
      const limb=c.clone().addScaledVector(dir,d*(.18+.035*r()));limb.y=h*(.58+.06*r());
      const fork=c.clone().lerp(crotch,.75+.25*r());
      segment(wood,t,fork,limb,.05+d*.009);
      for(const sign of [-1,1]){
        const twig=limb.clone().addScaledVector(dir,d*(.10+.06*r()));
        twig.x-=sign*dir.z*d*.10;twig.z+=sign*dir.x*d*.10;twig.y+=h*(.16+r()*.09);
        segment(tips,t,limb,twig,.03+d*.0035);
        const end=twig.clone().add(new T.Vector3(-sign*dir.z*.12*d,.09*h,sign*dir.x*.12*d));
        segment(tips,t,twig,end,.021+d*.0017);
      }
      lump(t,limb.x,h*(.59+.12*r()),limb.z,d*(.26+.075*r())*breadth,h*(slope+.055*r()),d*(.25+.065*r()),a);
    }
    matrix.makeRotationX(-Math.PI/2);
    matrix.scale(new T.Vector3(d*.34,d*.27,1));matrix.setPosition(c.x,.008,c.z);
    if(t.crownFit)matrix.premultiply(t.crownFit);
    shadows.push({tree:t,matrix:matrix.clone(),color:'#bcbfa8'});
  }
  const leafMat=new T.MeshLambertMaterial({flatShading:true});
  const woodMat=new T.MeshLambertMaterial({flatShading:true});
  const sm=new T.MeshBasicMaterial({toneMapped:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  function instanced(geometry,mat,items) {
    const mesh=new T.InstancedMesh(geometry,mat,items.length);
    // The vendored renderer shares geometry bounds across instances. The individual instances occupy the full survey area.
    mesh.frustumCulled=false;
    mesh.userData.records=items;mesh.userData.ids=[];
    root.add(mesh);return mesh;
  }
  const crowns=instanced(new T.IcosahedronGeometry(1,1),leafMat,leaves);
  appearance.crowns(crowns);
  const stems=instanced(new T.CylinderGeometry(.68,1,1,6),woodMat,wood);
  const twigs=instanced(new T.CylinderGeometry(.43,1,1,4),woodMat,tips);
  const shade=instanced(new T.CircleGeometry(1,13),sm,shadows);
  const objects=[crowns,stems,twigs,shade], color=new T.Color();
  stems.castShadow=twigs.castShadow=true;
  let style,quality,count,leafTones=summerLeaves.atlas;
  function fill(obj,filter) {
    let i=0;const ids=[];
    for(const b of obj.userData.records){
      if(filter==='distinct' && b.tree.p.confidence!=='distinct')continue;
      const tone=obj===crowns ? leafTones[b.tree.shade] : b.color;
      obj.setMatrixAt(i,b.matrix);obj.setColorAt(i,color.set(tone));ids.push(b.tree.id);i++;
    }
    obj.count=i;obj.userData.ids=ids;obj.instanceMatrix.needsUpdate=true;
    if(obj.instanceColor)obj.instanceColor.needsUpdate=true;
    if(typeof obj.computeBoundingSphere==='function')obj.computeBoundingSphere();
  }
  function configure(mode,filter){
    if(style===mode && quality===filter)return;
    const filterChanged=filter!==quality;
    style=mode;quality=filter;
    const include=t=>filter!=='distinct'||t.p.confidence==='distinct';
    count=mode==='off'?0:trees.filter(include).length;
    root.visible=mode!=='off';
    crowns.visible=hasCrowns(mode);twigs.visible=mode==='branches';shade.visible=crowns.visible&&appearance.name==='atlas';
    if(filterChanged)for(const obj of objects)fill(obj,filter);
  }
  function bounds(area,focus) {
    const picked=byId.get(focus);
    if(picked)return {aim:picked.center.clone().addScaledVector(Y,picked.height*.47),width:Math.max(13,picked.height*1.8),depth:11};
    const local=trees.filter(t=>area==='all'||t.p.area===area);
    const box=new T.Box3();for(const t of local.length?local:trees)box.expandByPoint(t.center);
    const size=box.getSize(new T.Vector3()),aim=box.getCenter(new T.Vector3());aim.y=2.8;
    return {aim,width:size.x+16,depth:size.z+16};
  }
  function pick(ray) {
    if(!root.visible)return null;
    const hit=ray.intersectObjects([stems,crowns.visible?crowns:twigs],false)[0];
    if(!hit)return null;
    return {id:hit.object.userData.ids[hit.instanceId],distance:hit.distance};
  }
  function diagnostic(project){
    return {style,quality,count,examples:trees.filter(t=>quality!=='distinct'||t.p.confidence==='distinct').map(t=>({id:t.id,...project(t.center.clone().addScaledVector(Y,t.height*.72))})).filter(p=>p.visible)};
  }
  configure('crowns','all');
  appearance.onSeason((painted,autumn)=>{
    const tones=autumn?autumnLeaves:summerLeaves;
    leafTones=painted?tones.minimapa:tones.atlas;
    shade.visible=crowns.visible&&!painted;
    crowns.userData.ids.forEach((id,i)=>crowns.setColorAt(i,color.setHex(leafTones[byId.get(id).shade])));
    if(crowns.instanceColor)crowns.instanceColor.needsUpdate=true;
  });
  return {configure,bounds,pick,diagnostic};
}
