import {addObservations} from './nalezy/modely.js?v=20261228-stani1';
import {roofModels} from './strechy/modely.js?v=20261120-schema2';
import {placeFront, schematicFronts} from './pruceli/model.js?v=20261120-schema2';
import {buildFurniture} from './mobiliar/modely.js?v=20261228-stani1';
import {cityEnvironment} from './mesto/scena.js?v=20261222-11';
import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {publicSpace} from './prostor/scena.js?v=20261120-podzim';
import {buildTrees} from './stromy/stromy.js?v=20261222-koruny1';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {cityFacadeLayer,facadeURL} from './front-lod/vrstva.js?v=20261121-barevne';
import {mapAppearance, roofTones, wallTones, toneFor} from './vzhled.js?v=20261120-podzim';

const vec = (a,b,c) => new T.Vector3(a,b,c);
const rad = T.MathUtils.degToRad;
const ground = 0.04;
const LAYERS = ['claude','gpt'];
export function buildMap(canvas, city, houses, catalog, onHouse, onPhoto, onTree, message, landData, onLand, cityData, onCityItem, furnitureCatalog, onFurniture, roofData, onRoof) {
  // Keep centimetre-separated ground layers stable from facade to city scale.
  // Retain the rendered frame only for explicit source/visual QA captures.
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false, logarithmicDepthBuffer:true, powerPreference:'high-performance',preserveDrawingBuffer:new URLSearchParams(location.search).get('capture')==='1'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
  T.ColorManagement.legacyMode = false;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.physicallyCorrectLights = true;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.localClippingEnabled = true;
  const scene = new T.Scene();
  scene.background = new T.Color(0xe9e8db);
  const camera = new T.PerspectiveCamera(40,1,0.15,15000);
  const controls = new OrbitControls(camera,canvas);
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 1.25;
  controls.maxDistance = 10000;
  controls.enableDamping = true;
  controls.dampingFactor = 0.14;
  controls.zoomSpeed = 1.12;
  const sky = new T.HemisphereLight(0xfffbef,0xc7c1aa,1.45);
  scene.add(sky);
  const sun = new T.DirectionalLight(0xfff7e5,2.1);
  sun.position.set(-350,640,320);
  scene.add(sun);
  const appearance = mapAppearance(renderer, scene, sky, sun);
  // Two 40 km triangles can occlude centimetre-high water at shallow mobile angles.
  // Limit interpolation to 625 m cells while retaining one draw call and the original ground level.
  const floor = new T.Mesh(new T.PlaneGeometry(40000,40000,64,64),new T.MeshBasicMaterial({color:0xe9e8db,toneMapped:false}));
  floor.rotation.x = -Math.PI/2;
  floor.position.y = -0.06;
  appearance.ground(floor, 0xe6dcc1);
  scene.add(floor);

  const environment=cityData?cityEnvironment(scene,cityData,()=>{needsRender=true},appearance):null;
  const survey=addObservations(scene,cityData?.survey,appearance,()=>{needsRender=true});
  let surveyFocus=null;
  function setFindings(id,filter,groups,station64){
    surveyFocus=id;survey?.configure(groups,id,filter||'all',station64);
  }
  let selectedStreet='24',vehicleFocus=null,detailFocus=null,detailSector=null;
  function setCity(id,groups,plan,mode,focus,detail,sector){
    detailFocus=mode==='street'?cityData?.details?.find(r=>r.id===detail):null;
    detailSector=mode==='street'?cityData?.detailCatalog?.sectors.find(r=>r.id===sector):null;
    environment?.focusDetail(detailFocus?.id);
    vehicleFocus=mode==='street'?cityData?.vehicles?.find(v=>v.id===focus):null;
    selectedStreet=String(id);environment?.configure(groups,plan,survey?.comparedStreet());environment?.setStreet(id,mode==='street'&&!survey?.comparedStreet());
    if(environment)backgroundRoads.visible=groups.includes('ulice');
  }
  const vegetation=catalog?buildTrees(scene,city,catalog,appearance):null;
  let treeArea='all',treeFocus=null,treeMode='crowns';
  function setTrees(mode,quality,area,id,autumn) {
    appearance.setAutumn(autumn);survey?.season(mode,quality);
    vegetation?.configure(mode,quality);environment?.treeStyle(mode,quality);
    treeArea=area;treeFocus=id;treeMode=mode;needsRender=true;
  }

  const land=landData?publicSpace(scene,landData,()=>{needsRender=true},appearance):null;
  let landZone='P',landFocus=null;
  function setSpace(categories,zone,id) {
    land?.configure(categories);landZone=zone;landFocus=id;
  }
  function shell(parts,height) {
    const shapes = [];
    for (const [outer,holes] of parts) {
      if (outer.length < 3) continue;
      const path = ring => ring.map(([x,z]) => new T.Vector2(x,-z));
      const s = new T.Shape(path(outer));
      for (const ring of holes) if (ring.length >= 3) s.holes.push(new T.Path(path(ring)));
      shapes.push(s);
    }
    return new T.ExtrudeGeometry(shapes,{depth:height,bevelEnabled:false,curveSegments:1}).rotateX(-Math.PI/2);
  }
  // A reconstructed house can occupy multiple GIS footprints (e.g. čp. 228).
  const roofIds=new Set(roofData?.gpt.buildings.flatMap(b=>b.footprintIds||[b.id])||[]);
  const contextPositions = [], contextNormals = [], contextColors = [], topLines = [], pilots = {};
  const warmColors = [];
  const byId = Object.fromEntries(Object.values(houses).map(h=>[h.id,h.cp]));
  const palette = [0x9ba797,0xb4b8a2,0x929e91,0xa3ac99].map(n=>new T.Color(n));
  const wall = new T.Color(0xbcb5a5);
  const proxyMat = new T.MeshLambertMaterial({color:0x9f795d});
  const plinthMat = new T.MeshLambertMaterial({color:0x9e9a88});
  appearance.tint(proxyMat, 0xcba47d);
  appearance.tint(plinthMat, 0xb7a78c);
  for (const [id,height,parts] of city.buildings) {
    const geo = shell(parts,height);
    if (byId[id]) {
      const cp = byId[id];
      const proxy = new T.Mesh(geo,proxyMat);
      proxy.castShadow=proxy.receiveShadow=true;
      proxy.userData.cp = cp;
      scene.add(proxy);
      const plinth = new T.Mesh(shell(parts,Math.max(0.01,houses[cp].position[1])),plinthMat);
      plinth.receiveShadow=true;
      scene.add(plinth);
      pilots[cp] = {proxy, plinth, anchor:vec(...houses[cp].position), models:{}, fronts:{}, active:null};
      continue;
    }
    if(roofIds.has(id)){geo.dispose();continue}
    for(const [outer,holes] of parts)for(const ring of [outer,...holes])for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      topLines.push(a[0],height+.03,a[1],b[0],height+.03,b[1]);
    }
    const pos=geo.getAttribute('position'), norm=geo.getAttribute('normal');
    const warmRoof=new T.Color(toneFor(roofTones,id)), warmWall=new T.Color(toneFor(wallTones,id));
    for (let i=0;i<pos.count;i++) {
      contextPositions.push(pos.getX(i),pos.getY(i),pos.getZ(i));
      contextNormals.push(norm.getX(i),norm.getY(i),norm.getZ(i));
      const color=norm.getY(i)>0.6?palette[id%palette.length]:wall;
      contextColors.push(color.r,color.g,color.b);
      const warm=norm.getY(i)>0.6?warmRoof:warmWall;
      warmColors.push(warm.r,warm.g,warm.b);
    }
    geo.dispose();
  }
  const combined = new T.BufferGeometry();
  combined.setAttribute('position',new T.Float32BufferAttribute(contextPositions,3));
  combined.setAttribute('normal',new T.Float32BufferAttribute(contextNormals,3));
  const atlasColors = new T.Float32BufferAttribute(contextColors,3);
  const dioramaColors = new T.Float32BufferAttribute(warmColors,3);
  appearance.onChange(active => combined.setAttribute('color', active ? dioramaColors : atlasColors));
  const contextMat = new T.MeshStandardMaterial({vertexColors:true,roughness:1});
  const outlineGeo=new T.BufferGeometry();
  outlineGeo.setAttribute('position',new T.Float32BufferAttribute(topLines,3));
  const outlineMat=new T.LineBasicMaterial({color:0x627464,transparent:true,opacity:.48,depthWrite:false,toneMapped:false});
  appearance.onChange(active=>{outlineMat.opacity = active ? 0.19 : 0.48});
  scene.add(new T.LineSegments(outlineGeo,outlineMat));
  const cityMesh = new T.Mesh(combined,contextMat);
  cityMesh.castShadow=cityMesh.receiveShadow=true;
  scene.add(cityMesh);
  const roads = [], kulovaRoad = [];
  for (const [pathId,path] of city.streets.entries()) for(let i=1;i<path.length;i++) {
    const [ax,az]=path[i-1],[bx,bz]=path[i];
    const len=Math.hypot(bx-ax,bz-az);
    if(!len) continue;
    const x=-(bz-az)*1.85/len, z=(bx-ax)*1.85/len;
    (city.detailedRoadIndices.includes(pathId)?kulovaRoad:roads).push(ax+x,ground,az+z,bx-x,ground,bz-z,ax-x,ground,az-z, ax+x,ground,az+z,bx+x,ground,bz+z,bx-x,ground,bz-z);
  }
  const roadMat=new T.MeshBasicMaterial({color:0xc5c3ad,side:T.DoubleSide,toneMapped:false});
  function roadMesh(vertices){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,roadMat);appearance.ground(mesh,0xc3b8a2);scene.add(mesh);return mesh;
  }
  const backgroundRoads=roadMesh(roads);
  const coarseKulova=roadMesh(kulovaRoad);
  const streetGround=new T.Group();scene.add(streetGround);
  let surfaceState='idle';
  const groups = Object.fromEntries(LAYERS.map(key=>{const g=new T.Group();g.name=key;scene.add(g);return [key,g]}));
  const loader=new GLTFLoader(), ray=new T.Raycaster();
  const axisY=vec(0,1,0);
  const pending=new Map(), failures=new Set();
  let cp='262',layer='claude',view='city',houseLevel='schema',flight=null,handMoved=false,usingDetails=false,dirty=false;
  let injectedStatus='', lastStatus='', needsRender=true;
  const roofs=roofData?roofModels(scene,roofData,city,()=>{needsRender=true},appearance,roofIds):null;
  const schematic=schematicFronts(scene,loader,roofData?.schema,appearance,()=>{dirty=true;needsRender=true;updateLevel()});
  const streetFronts=cityFacadeLayer(scene,()=>{needsRender=true});
  let otherFronts=new Set();
  let roofFocus=null,roofContext=true;
  function setRoofs(cp,context){roofFocus=cp;roofContext=context;roofs?.setFocus(cp);dirty=true}
  const furniture=furnitureCatalog?buildFurniture(scene,furnitureCatalog,()=>{needsRender=true;appearance.changed()},landData):null;
  let furnitureFocus=null;
  function setFurniture(settings,focus){furnitureFocus=focus;furniture?.configure({...settings,tramSquare:survey?.comparedStreet()===112},focus)}
  let surface='original';
  const surfaceBindings=[];
  controls.addEventListener('change',()=>{needsRender=true});
  const localToCity=(p,h)=>p.clone().applyAxisAngle(axisY,rad(h.yaw)).add(vec(...h.position));
  function face(h) {
    const [[x1,z1],[x2,z2]]=h.edge;
    const len=Math.hypot(x2-x1,z2-z1);
    const direction=vec((x2-x1)/len,0,(z2-z1)/len);
    const normal=vec(-direction.z,0,direction.x);
    const center=localToCity(vec((x1+x2)/2,h.eyeHeight,(z1+z2)/2),h);
    return {center,normal:normal.applyAxisAngle(axisY,rad(h.yaw)),len};
  }
  function status() {
    const key=modelKey(cp,layer), item=pilots[cp].active;
    if(houseLevel==='schema' && usingDetails && (view==='street'||view==='facade')){
      const unavailable=schematic.inspect().failed.includes(layer);
      const text=unavailable?'Schematická průčelí se nepodařilo načíst. Mapu můžete obnovit.':'Kliknutím na schematické průčelí otevřete dobovou fotografii.';
      if(text!==lastStatus){message(text);lastStatus=text}
      return;
    }
    if(view==='facade' && houseLevel==='pruceli'){
      const text='Kliknutím na fotografické průčelí otevřete jeho archivní předlohu.';
      if(text!==lastStatus){message(text);lastStatus=text}
      return;
    }
    if(view==='facade' && houseLevel!=='detail' && !houses[cp].frontModel?.variants[layer]){
      const s='Průčelí tohoto domu čeká na zaměření. Kliknutím otevřete dostupný pramen.';
      if(s!==lastStatus){message(s);lastStatus=s}
      return;
    }
    const s=injectedStatus || (view==='facade' && usingDetails ? (failures.has(key) ? 'Model se nepodařilo načíst. Znovu otevřete vrstvu.' : item ? 'Kliknutím na doložené průčelí otevřete původní fotografii.' : 'Načítám model domu…') : view==='prostor'?(land?.status()==='error'?'3D povrchy se nepodařilo načíst. Otevřete mapu na ortofotu.':'Kliknutím na cestu, trávník nebo uliční prvek otevřete jeho pramen.'):view==='trees'?(treeMode==='off'?'Vrstva stromů je skrytá.':'Kliknutím na strom otevřete jeho letecký pramen.'):view==='street'?'Kliknutím na povrch, strom nebo značku fotografie otevřete pramen.':'Tažení otáčí pohled. Kolečkem nebo dvěma prsty změníte měřítko.');
    if(s!==lastStatus){message(s);lastStatus=s}
  }
  function registerMaterials(model,swatches) {
    const plainBySource=new Map();
    function makePlain(source) {
      if(plainBySource.has(source))return plainBySource.get(source);
      const slots=Object.keys(source).filter(slot=>source[slot]?.isTexture && slot!=='envMap');
      if(!slots.length){plainBySource.set(source,source);return source}
      const plain=source.clone();
      const tint=swatches?.[source.name];
      if(source.map && tint && plain.color)plain.color.multiply(new T.Color(tint));
      for(const slot of slots)plain[slot]=null;
      plainBySource.set(source,plain);
      return plain;
    }
    model.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const original=mesh.material;
      const plain=Array.isArray(original)?original.map(makePlain):makePlain(original);
      if(plain===original)return;
      surfaceBindings.push({mesh,original,plain});
      if(surface==='materials')mesh.material=plain;
    });
  }
  function setSurface(next) {
    if(surface===next)return;
    surface=next;
    for(const binding of surfaceBindings)
      binding.mesh.material=next==='materials'?binding.plain:binding.original;
    needsRender=true;
  }
  function modelKey(code,key) {return code+'-'+key+(houseLevel==='detail'?'':'-pruceli')}
  async function loadModel(code,key) {
    const data=houses[code], p=pilots[code], token=modelKey(code,key);
    const full=houseLevel==='detail', variant=full?data.variants[key]:data.frontModel?.variants[key];
    if(!variant)return;
    if((full?p.models[key]:p.fronts[key]) || pending.has(token) || failures.has(token)) return;
    pending.set(token,true);
    try {
      const file=await loader.loadAsync(variant.url);
      if(!full){
        const result=placeFront(file,data,variant,appearance);
        groups[key].add(result.group);
        result.group.updateMatrixWorld(true);
        p.fronts[key]=result;
        return;
      }
      const group=new T.Group();
      group.position.copy(p.anchor);
      group.rotation.y=rad(data.yaw);
      group.name='cp'+code;
      group.add(file.scene);
      registerMaterials(group,data.variants[key].textureSwatches);
      group.traverse(o=>{if(o.isMesh){o.userData.cp=code;o.castShadow=o.receiveShadow=true}});
      groups[key].add(group);
      group.updateMatrixWorld(true);
      p.models[key]=group;
    } catch(err) {
      failures.add(token);
      console.error('Model '+token,err);
    } finally {pending.delete(token);needsRender=true;dirty=true;updateLevel();status()}
  }
  async function loadGround() {
    if(!city.streetSurfaceModels.length || surfaceState!=='idle')return;
    surfaceState='loading';
    try{
      const files=await Promise.all(city.streetSurfaceModels.map(url=>loader.loadAsync(url)));
      for(const file of files)streetGround.add(file.scene);
      land?.bindStreet(streetGround);
      surfaceState='ready';
    }catch(e){surfaceState='error';console.error('Povrch ulice',e)}
    dirty=true;needsRender=true;updateLevel();
  }
  function updateLevel() {
    const target=controls.target;
    const distance=camera.position.distanceTo(target);
    const full=houseLevel==='detail';
    const inPilot=Math.hypot(target.x+27,target.z+120)<235;
    const near=inPilot && distance<(full?350:720);
    if(near===usingDetails && !dirty) return;
    dirty=false;usingDetails=near;
    appearance.changed();
    if(near&&full)loadGround();
    streetGround.visible=near&&full&&surfaceState==='ready';coarseKulova.visible=!streetGround.visible;
    land?.setNear(streetGround.visible);
    const schema=houseLevel==='schema';
    for(const key of LAYERS) groups[key].visible=near && !schema && key===layer;
    const hidden=schematic.configure(near&&schema,layer,contextMat.clippingPlanes);
    for(const [code,p] of Object.entries(pilots)) {
      if(near&&!schema) loadModel(code,layer);
      p.active=near&&!schema?(full?p.models[layer]:p.fronts[layer]?.group):null;
      for(const model of Object.values(p.models))model.visible=model===p.active;
      for(const front of Object.values(p.fronts)){
        front.group.visible=front.group===p.active;
        if(front.group.visible)front.setLevel(houseLevel==='relief'?'pruceli':'hmota');
      }
      p.plinth.visible=!!p.active;
      p.proxy.visible=!p.active && !roofs?.has(code);
      if(p.active)hidden.add(code);
    }
    roofs?.configure(layer,hidden,contextMat.clippingPlanes,roofContext);
    otherFronts=houseLevel==='pruceli'?new Set([...hidden].filter(code=>!pilots[code])):hidden;
    status();
  }
  function pilotDestination(cornerOnly) {
    const street = cityData?.streets.find(s => String(s.id) === '24');
    const square = cityData?.streets.find(s => String(s.id) === '112');
    if (!street || !square) return null;
    const corner = face(houses['267']).center;
    const squareCenter = vec(square.at[0], 0, square.at[1]);
    const streetPoints = street.paths.flat().map(([x,z]) => vec(x,0,z));
    const points = cornerOnly
      ? [streetPoints[streetPoints.length-1], corner, squareCenter]
      : [...streetPoints, ...Object.values(houses).map(h => face(h).center), corner.clone().lerp(squareCenter,.35)];
    const bounds = new T.Box3().setFromPoints(points).expandByVector(vec(9,0,9));
    const target = bounds.getCenter(new T.Vector3());
    target.y = 5;
    const direction = (cornerOnly ? vec(.76,1.23,1) : vec(.36,1.16,1)).normalize();
    const right = axisY.clone().cross(direction).normalize(), up = direction.clone().cross(right);
    const tanY = Math.tan(rad(camera.fov/2)), tanX = tanY * camera.aspect;
    let distance = 55;
    for (const x of [bounds.min.x,bounds.max.x]) for (const z of [bounds.min.z,bounds.max.z]) {
      for (const y of [0,18]) {
        const offset = vec(x,y,z).sub(target);
        distance = Math.max(distance, offset.dot(direction) + 1.04 * Math.max(Math.abs(offset.dot(right))/tanX, Math.abs(offset.dot(up))/tanY));
      }
    }
    return [target, target.clone().addScaledVector(direction,distance)];
  }
  // Check only on selection. A nearby roof can hide the entire tree in a narrow yard.
  function clearTreeView(aim,eye) {
    const offset=eye.clone().sub(aim),radius=offset.length(),edges=[];
    const reach=Math.hypot(offset.x,offset.z)+1;
    for(const [,height,parts] of city.buildings)for(const [outer,holes] of parts) {
      for(const ring of [outer,...holes])for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const x=ring[j][0]-aim.x,z=ring[j][1]-aim.z,u=ring[i][0]-aim.x,v=ring[i][1]-aim.z;
        if(Math.min(x,u)>reach||Math.max(x,u)<-reach||Math.min(z,v)>reach||Math.max(z,v)<-reach)continue;
        // Allow for sloped roofs above the GIS wall height.
        edges.push([x,z,u-x,v-z,height+6-aim.y]);
      }
    }
    function blocked(dir) {
      return edges.some(([x,z,dx,dz,top])=>{
        const det=dir.x*dz-dir.z*dx;
        if(Math.abs(det)<1e-8)return false;
        const t=(x*dz-z*dx)/det,along=(x*dir.z-z*dir.x)/det;
        return along>=0&&along<=1&&t>0&&t<1&&t*dir.y<top;
      });
    }
    if(!blocked(offset))return [aim,eye];
    for(const degrees of [60,-60,120,-120,180]) {
      const dir=offset.clone().applyAxisAngle(axisY,rad(degrees));
      if(!blocked(dir))return [aim,aim.clone().add(dir)];
    }
    return [aim,aim.clone().addScaledVector(vec(.012,1,.022).normalize(),radius)];
  }
  function destinations(mode) {
    if(mode==='street'&&surveyFocus){const place=survey?.destination(surveyFocus,camera.aspect);if(place)return cityData.survey.trees.some(t=>t.id===surveyFocus)?clearTreeView(...place):place}
    if(mode==='street' && selectedStreet==='112' && roofFocus==='267'){
      const corner=pilotDestination(true);if(corner)return corner;
    }
    if(mode==='street' && roofFocus && houseLevel==='schema'){
      const f=schematic.face(roofFocus,layer);
      if(f){
        const distance=Math.max(f.height*.85,f.width*.73/camera.aspect,7)/Math.tan(rad(camera.fov/2));
        const side=vec(f.normal.z,0,-f.normal.x);
        return [f.center,f.center.clone().addScaledVector(f.normal,distance).addScaledVector(side,distance*.10).add(vec(0,distance*.14,0))];
      }
    }
    if(mode==='street'&&roofFocus){const d=roofs?.destination(roofFocus,camera.aspect);if(d)return d}
    if(mode==='street'&&furnitureFocus){const d=furniture?.destination(furnitureFocus,camera.aspect);if(d)return d}
    if(mode==='facade') {
      const {center,normal,len}=face(houses[cp]);
      const h=houses[cp], dist=Math.max(h.height*.76/Math.tan(rad(20)),len*.72/(Math.tan(rad(20))*camera.aspect),17);
      const aim=center.clone().add(vec(0,1.3,0));
      return [aim,aim.clone().addScaledVector(normal,dist).add(vec(0,1.8,0))];
    }
    if(mode==='prostor' && land) {
      const box=land.bounds(landZone,landFocus);
      const t=box.getCenter(new T.Vector3());
      const dir=vec(.08,.94,.43).normalize(),right=axisY.clone().cross(dir).normalize(),up=dir.clone().cross(right);
      const tanY=Math.tan(rad(camera.fov/2)),tanX=tanY*camera.aspect;
      let distance=landFocus?26:65;
      for(const x of [box.min.x,box.max.x])for(const z of [box.min.z,box.max.z]){
        const offset=vec(x,0,z).sub(t);
        distance=Math.max(distance,offset.dot(dir)+1.15*Math.max(Math.abs(offset.dot(right))/tanX,Math.abs(offset.dot(up))/tanY));
      }
      return [t,t.clone().addScaledVector(dir,distance)];
    }
    if(mode==='trees' && vegetation) {
      const {aim,width,depth}=vegetation.bounds(treeArea,treeFocus);
      const dist=Math.max(treeFocus?16:32,(width*.60+depth*.20)/camera.aspect,depth*.64+width*.10)/Math.tan(rad(20));
      const dir=vec(.33,.85,.72).normalize();
      const eye=aim.clone().addScaledVector(dir,dist);
      return treeFocus?clearTreeView(aim,eye):[aim,eye];
    }
    if(mode==='street' && (detailFocus||detailSector)){
      const [x,z,X,Z]=(detailFocus||detailSector).bounds;
      const t=vec((x+X)/2,1,(z+Z)/2);
      const dir=(detailFocus?.kind==='stavba'?vec(.015,1,.02):detailFocus?vec(.12,1,.22):vec(.15,1,.65)).normalize();
      const right=axisY.clone().cross(dir).normalize(),up=dir.clone().cross(right);
      const tanY=Math.tan(rad(camera.fov/2)),tanX=tanY*camera.aspect;
      let distance=detailFocus?28:160;
      for(const a of [x-5,X+5])for(const b of [z-5,Z+5]){
        const offset=vec(a,0,b).sub(t);
        distance=Math.max(distance,offset.dot(dir)+1.22*Math.max(Math.abs(offset.dot(right))/tanX,Math.abs(offset.dot(up))/tanY));
      }
      return [t,t.clone().addScaledVector(dir,distance)];
    }
    if(mode==='street' && vehicleFocus){
      const v=vehicleFocus,t=vec(v.at[0],1.2,v.at[1]);
      const dir=vec(1,.9,-1.1).normalize().applyAxisAngle(axisY,-rad(v.bearingGridDeg));
      const distance=Math.max(v.model==='skoda-706-rto'?25:13,18/camera.aspect);
      return [t,t.clone().addScaledVector(dir,distance)];
    }
    if(mode==='street' && cityData && selectedStreet!=='24'){
      const s=cityData.streets.find(s=>String(s.id)===selectedStreet);
      if(s){
        const [x,z,X,Z]=s.bounds;
        const t=vec((x+X)/2,3,(z+Z)/2),dir=vec(.16,.94,.66).normalize();
        const right=axisY.clone().cross(dir).normalize(),up=dir.clone().cross(right);
        const tanY=Math.tan(rad(camera.fov/2)),tanX=tanY*camera.aspect;
        let distance=85;
        for(const a of [x-25,X+25])for(const b of [z-25,Z+25]){
          const offset=vec(a,0,b).sub(t);
          distance=Math.max(distance,offset.dot(dir)+1.17*Math.max(Math.abs(offset.dot(right))/tanX,Math.abs(offset.dot(up))/tanY));
        }
        return [t,t.clone().addScaledVector(dir,distance)];
      }
    }
    if(mode==='street') {
      const pilot=pilotDestination(false);if(pilot)return pilot;
      const t=vec(-28,3,-121), k=Math.max(1,1.24/camera.aspect);
      return [t,t.clone().addScaledVector(vec(5,90,109),k)];
    }
    const t=vec(0,0,0);

    const dir=vec(0.23,1.38,0.78).normalize();
    const right=axisY.clone().cross(dir).normalize();
    const up=dir.clone().cross(right);
    const tanV=Math.tan(rad(camera.fov/2)), tanH=tanV*camera.aspect;
    let dist=0;
    for(const [,,parts] of city.buildings) for(const [outer] of parts) for(const [x,z] of outer){
      const v=vec(x,0,z);
      dist=Math.max(dist,v.dot(dir)+Math.max(Math.abs(v.dot(right))/tanH,Math.abs(v.dot(up))/tanV)*1.065);
    }
    return [t,t.clone().addScaledVector(dir,dist)];
  }
  function setHouse(code,key,mode,instant=false,preserve=false,nextLevel=houseLevel) {
    const prev=cp, prevMode=view, oldLayer=layer;
    if(houseLevel!==nextLevel || oldLayer!==key) failures.delete(code+'-'+key+(nextLevel==='detail'?'':'-pruceli'));
    houseLevel=nextLevel;
    cp=code;layer=key;view=mode;injectedStatus='';
    if(oldLayer!==layer && failures.has(cp+'-'+layer)) failures.delete(cp+'-'+layer);
    const h=houses[cp], f=face(h);
    const framed=mode==='facade'?f:mode==='street' && houseLevel==='schema' && roofFocus && !(selectedStreet==='112'&&roofFocus==='267')?schematic.face(roofFocus,layer):null;
    contextMat.clippingPlanes=framed?[new T.Plane().setFromNormalAndCoplanarPoint(framed.normal.clone().negate(),framed.center.clone().addScaledVector(framed.normal,2.5))]:[];
    outlineMat.clippingPlanes=contextMat.clippingPlanes;
    outlineMat.needsUpdate=true;contextMat.needsUpdate=true;
    needsRender=true;
    if(!preserve || prev!==cp || prevMode!==view) {
      handMoved=false;
      const [target,pos]=destinations(mode);
      if(instant || matchMedia('(prefers-reduced-motion:reduce)').matches){flight=null;controls.target.copy(target);camera.position.copy(pos);controls.update()}
      else {
        const f0=camera.position.clone().sub(controls.target), f1=pos.clone().sub(target);
        flight={start:performance.now(),t0:controls.target.clone(),t1:target,d0:f0.length(),d1:f1.length(),dir0:f0.normalize(),dir1:f1.normalize()};
      }
    }
    dirty=true;updateLevel();status();
  }
  controls.addEventListener('start',()=>{flight=null;handMoved=true});
  function focusBridge(id) {
    const b=cityData?.surfaces.find(r=>r.id===id&&r.kind==='most');
    if(!b)return;
    const target=vec(b.at[0],.5,b.at[1]),dir=vec(.32,1,.75).normalize();
    const distance=Math.max(78,(b.length+b.width)*1.5/Math.min(1,camera.aspect));
    const f0=camera.position.clone().sub(controls.target);
    flight={start:performance.now(),t0:controls.target.clone(),t1:target,d0:f0.length(),d1:distance,dir0:f0.normalize(),dir1:dir};
    handMoved=true;needsRender=true;dirty=true;
  }
  function zoom(factor) {
    flight=null;handMoved=true;
    const delta=camera.position.clone().sub(controls.target);
    delta.setLength(T.MathUtils.clamp(delta.length()*factor,controls.minDistance,controls.maxDistance));
    camera.position.copy(controls.target).add(delta);controls.update();dirty=true;
  }
  let wheelAnchor=null;
  canvas.addEventListener('wheel',e=>{
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),camera);
    const p=ray.ray.intersectPlane(new T.Plane(axisY, -controls.target.y),new T.Vector3());
    wheelAnchor=p?{p,dist:camera.position.distanceTo(controls.target)}:null;
  },{capture:true,passive:true});
  canvas.addEventListener('wheel',()=>{
    if(!wheelAnchor)return;
    const ratio=camera.position.distanceTo(controls.target)/wheelAnchor.dist;
    const offset=wheelAnchor.p.sub(controls.target).multiplyScalar(1-ratio);
    controls.target.add(offset);camera.position.add(offset);wheelAnchor=null;
    controls.update();needsRender=true;
  },{passive:true});
  function resize() {
    const r=canvas.getBoundingClientRect();
    if(!r.width || !r.height)return;
    needsRender=true;camera.aspect=r.width/r.height;camera.updateProjectionMatrix();renderer.setSize(r.width,r.height,false);
    if(!handMoved) setHouse(cp,layer,view,true);
  }
  const sizeObserver=new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  const pinsEl=document.querySelector('#pins');
  const buttons={};
  for(const code of ['street',...Object.keys(houses)]){
    const b=document.createElement('button');b.className='pin';b.textContent=code==='street'?'Kulová':'čp. '+code;
    b.onclick=()=>onHouse(code==='street'?cp:code,code==='street'?'street':'facade',code==='street'?'24':undefined);
    pinsEl.append(b);buttons[code]=b;
  }
  function pointScreen(p) {
    const v=p.clone().project(camera),r=canvas.getBoundingClientRect();
    return {x:(v.x+1)*r.width/2,y:(1-v.y)*r.height/2,visible:v.z>=-1&&v.z<=1&&Math.abs(v.x)<0.96&&Math.abs(v.y)<0.94};
  }
  function pinLayout() {
    const d=camera.position.distanceTo(controls.target);
    const labels=[];
    for(const [key,b] of Object.entries(buttons)){
      const all=key==='street', h=houses[key];
      const show=(all?d>340:d<=340&&d>38) && !flight;
      if(!show){b.hidden=true;continue}
      const p=all?vec(-24,8,-123):face(h).center.clone().add(vec(0,h.height*.5+2,0));
      const s=pointScreen(p);b.hidden=!s.visible;
      if(s.visible){
        const width=b.offsetWidth, height=b.offsetHeight, row=height+5;
        const left=s.x-width/2, right=s.x+width/2;
        const offset=[0,-row,row,-2*row,2*row].find(step=>{
          const top=s.y+step-height, bottom=s.y+step;
          return top>=0 && bottom<=canvas.clientHeight && labels.every(box=>right+3<box.left || box.right+3<left || bottom+3<box.top || box.bottom+3<top);
        }) ?? 0;
        labels.push({left,right,top:s.y+offset-height,bottom:s.y+offset});
        b.style.left=s.x+'px';b.style.top=(s.y+offset)+'px';
        b.style.setProperty('--pin-rise',Math.max(0,-offset)+'px');
        b.classList.toggle('active',key===cp);
      }
    }
  }
  function hitFace(code,hits) {
    if(hits.object.userData.photoFront===false)return false;
    const h=houses[code];
    const anchor=pilots[code].anchor.clone();
    if(!pilots[code].active)anchor.y=0;
    const toLocal=p=>p.clone().sub(anchor).applyAxisAngle(axisY,-rad(h.yaw));
    const [[ax,az],[bx,bz]]=h.edge, dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
    const localCamera=toLocal(camera.position);
    if((-(localCamera.x-ax)*dz+(localCamera.z-az)*dx)/len<=0.1) return false;
    const worldNormal=hits.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(hits.object.matrixWorld));
    if(worldNormal.y>.65 && !hits.object.userData.photoFront)return false;
    const p=toLocal(hits.point);
    const along=((p.x-ax)*dx+(p.z-az)*dz)/len;
    const depth=(-(p.x-ax)*dz+(p.z-az)*dx)/len;
    return along>=-0.16 && along<=len+0.16 && Math.abs(depth)<1.3 && p.y>0.08 && p.y<h.height;
  }
  let pointer=null;
  canvas.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)pointer=[e.clientX,e.clientY,e.pointerId]});
  canvas.addEventListener('pointercancel',()=>pointer=null);
  canvas.addEventListener('pointerup',e=>{
    if(!pointer || pointer[2]!==e.pointerId)return;
    const start=pointer;pointer=null;
    if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),camera);
    const targets=[];
    for(const p of Object.values(pilots)){
      if(p.proxy.visible)targets.push(p.proxy);
      else p.active?.traverseVisible(o=>{if(o.isMesh)targets.push(o)});
    }
    const hit=ray.intersectObjects(targets,false)[0];
    const findHit=survey?.pick(ray);
    const tree=vegetation?.pick(ray);
    const item=land?.pick(ray);
    const cityHit=environment?.pick(ray);
    const furnitureHit=furniture?.pick(ray);
    const roof=roofs?.pick(ray), front=schematic.pick(ray);
    const roofHit=front && (!roof || front.distance<roof.distance+.015) ? front : roof;
    const clip=contextMat.clippingPlanes;
    const frontHit=streetFronts.pick(ray,clip);
    if(!hit && !tree && !item && !cityHit && !furnitureHit && !roofHit && !frontHit && !findHit)return;
    const block=ray.intersectObject(cityMesh).find(i=>!clip?.length||clip.every(plane=>plane.distanceToPoint(i.point)>=0));
    if(findHit&&[hit,tree,item,cityHit,furnitureHit,roofHit,frontHit,block].every(h=>!h||findHit.distance<=h.distance+.015)){onCityItem(findHit.id);return}
    if(frontHit && [hit,tree,item,cityHit,furnitureHit,roofHit,block].every(h=>!h||frontHit.distance<=h.distance+.025)){
      const f=frontHit.object.userData.front;
      location.assign(facadeURL(f.id,layer,f.side,true));return;
    }
    if(roofHit && [hit,tree,item,cityHit,furnitureHit,block].every(h=>!h||roofHit.distance<h.distance+.03)){
      if(roofHit.kind==='schematic-front' && pilots[roofHit.cp])onPhoto(roofHit.cp);
      else if(roofHit.kind==='walls' && pilots[roofHit.cp] && hitFace(roofHit.cp,roofHit.intersection))onPhoto(roofHit.cp);
      else onRoof?.(roofHit);
      return;
    }
    if(furnitureHit && (!hit||furnitureHit.distance<hit.distance+.02) && (!tree||furnitureHit.distance<tree.distance+.02) && (!item||furnitureHit.distance<item.distance+.02) && (!block||furnitureHit.distance<block.distance+.06)){onFurniture(furnitureHit.id);return}
    if(cityHit?.isPhoto){onCityItem(cityHit.id);return}
    if(cityHit && (!hit||cityHit.distance<hit.distance-.02) && (!tree||cityHit.distance<tree.distance-.02) && (!item||cityHit.distance<item.distance-.02) && (!block||cityHit.distance<block.distance+.04)){onCityItem(cityHit.id);return}
    if(item && (!hit || item.distance<hit.distance-.03) && (!tree || item.distance<tree.distance-.03) && (!block || item.distance<block.distance+.04)){
      onLand(item.id);return;
    }
    if(tree && (!hit || tree.distance<hit.distance) && (!block || tree.distance<block.distance+.08)){
      onTree(tree.id);return;
    }
    if(!hit || (block && block.distance<hit.distance-.1))return;
    const code=hit.object.userData.cp;
    if(!pilots[code].proxy.visible && hitFace(code,hit)){if(cp!==code || view!=='facade')onHouse(code,'facade');onPhoto(code);return}
    if(pilots[code].proxy.visible || view==='city' || view==='street' || view==='prostor' || view==='trees'){onHouse(code,'facade');return}
    injectedStatus='Tato plocha nemá přiřazenou fotografii. Doložené průčelí zobrazí tlačítko Fasáda.';status();
  });
  const scaleBar=document.querySelector('#distance'),north=document.querySelector('#north i');
  function cartography(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const mpp=2*camera.position.distanceTo(controls.target)*Math.tan(rad(camera.fov/2))/Math.max(1,h);
    const n=Math.pow(10,Math.floor(Math.log10(mpp*85)));
    const unit=[5,2,1].map(i=>i*n).find(i=>i/mpp<=100) || n*.5;
    scaleBar.style.width=(unit/mpp)+'px';scaleBar.textContent=unit>=1000?(unit/1000)+' km':unit+' m';
    const a=pointScreen(controls.target), b=pointScreen(controls.target.clone().add(vec(0,0,-Math.min(10,mpp*10))));
    if(w>0)north.style.transform='rotate('+Math.atan2(b.x-a.x,a.y-b.y)+'rad)';
  }
  const step=()=>{
    if(flight){
      const t=Math.min(1,(performance.now()-flight.start)/760), s=t*t*(3-2*t);
      controls.target.lerpVectors(flight.t0,flight.t1,s);
      const dir=flight.dir0.clone().lerp(flight.dir1,s).normalize();
      const d=Math.exp(Math.log(flight.d0)*(1-s)+Math.log(flight.d1)*s);
      camera.position.copy(controls.target).addScaledVector(dir,d);
      if(t>=1){flight=null;needsRender=true}
    }
    controls.update();updateLevel();
    if(needsRender || flight){
      needsRender=false;
      camera.updateMatrixWorld();
      const distance=camera.position.distanceTo(controls.target);
      const drawFronts=(houseLevel==='pruceli'||surface!=='materials')&&houseLevel!=='hmota'&&['city','street','facade'].includes(view);
      const frontMode=drawFronts?(['schema','relief'].includes(houseLevel)?'sketch':'photo'):null;
      streetFronts.frame(camera,distance,layer,frontMode,contextMat.clippingPlanes,otherFronts);
      environment?.frame(controls.target,distance,canvas.clientHeight,camera.fov);
      appearance.frame(controls.target,distance);
      pinLayout();cartography();renderer.render(scene,camera);
    }
    requestAnimationFrame(step);
  };
  resize();requestAnimationFrame(step);
  function setAppearance(name){
    if (name === appearance.name) return;
    appearance.set(name);
    needsRender = true;
  }
  return {setAppearance,focusBridge,setRoofs,setFurniture,setCity,setHouse,setSurface,setTrees,setSpace,zoom,setFindings,inspect:()=>({survey:survey?.inspect(pointScreen),appearance:appearance.name,streetFronts:streetFronts.inspect(),schematic:schematic.inspect(),roofs:roofs?.inspect(),furniture:furniture?.inspect(pointScreen),street:selectedStreet,environment:environment?.inspect(pointScreen),cp,layer,view,houseLevel,activeHouses:Object.keys(pilots).filter(code=>pilots[code].active),frontReady:Object.fromEntries(Object.entries(pilots).map(([code,p])=>[code,Object.keys(p.fronts)])),surface,trees:vegetation?.diagnostic(pointScreen),publicSpace:land?.status(),landFocus,landZone,flying:!!flight,surfaces:surfaceState,detail:usingDetails,ready:Object.fromEntries(Object.entries(pilots).map(([key,p])=>[key,Object.keys(p.models)])),failures:[...failures],draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,cityCount:city.buildings.length,screen:pointScreen(face(houses[cp]).center),camera:camera.position.toArray(),target:controls.target.toArray()})};
}
