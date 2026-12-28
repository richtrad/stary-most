import {connect,findings} from './nalezy/panel.js?v=20261223-19';
import {stationContext,stationControls,stationApron,onPlatform} from './stanoviste.js?v=20261228-1';
let surveyUI;
const stationObjects = new Map();
function syncStation(s) {
  const item = stationObjects.get(s.surveyId);
  stationContext(s,item,furnitureUI?.get(s.furnitureFocus));
  if ((s.station64 || s.stationTram) && onPlatform(furnitureUI?.get(s.furnitureFocus))) {
    s.furnitureFocus = s.furnitureDoc = null;
  }
  return s;
}
import {loadRoofData} from './strechy/modely.js?v=20261120-schema2';
import {roofInterface} from './strechy/ovladani.js?v=20261121-fronty';
import {furnitureInterface} from './mobiliar/ovladani.js?v=20261228-stani1';
import {cityInterface,cityGroups} from './mesto/ovladani.js?v=20261111-mosty2';
import {normalizeCity} from './public-client.js';
import {publicInterface} from './prostor/ovladani.js?v=20261120-vzhled';
import {treeInterface} from './stromy/ovladani.js?v=20261111-mosty2';
import {showArchiveRecord} from './archive-access.js';
const q=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const canvas=q('#scene'), dialog=q('#archive'), scan=q('#scan');
const defaultVegetation='crowns';
const state={roofFocus:null,roofContext:true,furnitureEpoch:"1957-58",furnitureKinds:[],furnitureAuthor:"all",furnitureEnabled:true,furnitureFocus:null,furnitureDoc:null,detailFocus:null,detailSector:null,vehicleFocus:null,street:'24',cityItem:null,cityPlan:true,cityGroups:[...cityGroups],cp:'262',layer:'claude',view:'city',surface:'original',type:null,page:0,vegetation:defaultVegetation,autumn:false,quality:'all',area:'all',tree:null,treeDoc:false,zone:'P',landGroups:[],landId:null,landDoc:false};
let roofData,roofUI;
let houses,map,treeUI,catalog,landUI,landCatalog,cityUI,cityData,furnitureUI,furnitureCatalog;
const status=t=>q('#map-status').textContent=t;
function parse() {
  const p=new URLSearchParams(location.search);
  const appearance=p.get('styl')==='atlas'?'atlas':'minimapa';
  const cp=Object.hasOwn(houses,p.get('cp'))?p.get('cp'):'262';
  const layer=p.get('layer')==='claude'?'claude':'gpt';
  const view=['city','street','facade',...(treeUI?['trees']:[]),...(landUI?['prostor']:[])].includes(p.get('view'))?p.get('view'):'city';
  const type=['photos','plans'].includes(p.get('doc'))?p.get('doc'):null;
  const page=type?Math.min(houses[cp][type].length-1,Math.max(0,parseInt(p.get('page'),10)||0)):0;
  const surface=p.get('surface')==='materials'?'materials':'original';
  const levels=roofData?.schema?['hmota','schema','pruceli','relief','detail']:['hmota','pruceli','relief','detail'];
  const defaultLevel=surface==='materials'?'detail':'pruceli';
  const houseLevel=levels.includes(p.get('domy'))?p.get('domy'):defaultLevel;
  const vegetation=['off','branches','crowns','autumn'].includes(p.get('vegetation'))?p.get('vegetation'):defaultVegetation;
  const autumn=vegetation==='autumn' || (vegetation==='off' && p.get('season')==='autumn');
  const quality=p.get('quality')==='distinct'?'distinct':'all';
  let tree=p.get('tree');
  if(!treeUI?.has(tree) || view!=='trees' || (quality==='distinct' && treeUI.get(tree).confidence!=='distinct'))tree=null;
  const area=tree?treeUI.get(tree).area:Object.hasOwn(catalog?.metadata.areas||{},p.get('area'))?p.get('area'):'all';
  const allGroups=landUI?.groups||[],keys=p.has('plochy')?p.get('plochy').split(','):allGroups;
  const landGroups=allGroups.filter(k=>keys.includes(k));
  let landId=view==='prostor'?p.get('prvek'):null;
  const rec=landUI?.items.get(landId);
  if(!rec || !landGroups.includes(rec.group))landId=null;
  const zone=landId?rec.zone:(p.get('oblast')==='all'||Object.hasOwn(landUI?.meta.zones||{},p.get('oblast'))?p.get('oblast'):'P');
  const detail=view==='street'?cityData?.details?.find(r=>r.id===p.get('detail')):null;
  const detailFocus=detail?.id||null;
  const detailSector=view==='street'?(detail?.sector||cityData?.detailCatalog?.sectors.find(s=>s.id===p.get('sektor'))?.id||null):null;
  const focus=cityData?.vehicles?.find(v=>v.id===p.get('vozidlo'));
  const vehicleFocus=view==='street'&&focus&&!detailFocus&&!detailSector?focus.id:null;
  const sectorStreet=detailSector?cityData.details.find(r=>r.sector===detailSector)?.streetId:null;
  const street=detailFocus?String(detail.streetId):sectorStreet&&!p.has('street')?String(sectorStreet):vehicleFocus?String(focus.streetId):cityUI?.streets.has(p.get('street'))?p.get('street'):'24';
  const cityItem=cityUI?.has(p.get('element'))?p.get('element'):null;
  const enabled=p.has('mesto')?p.get('mesto').split(','):cityGroups;
  return syncStation({station64:p.get('stanoviste')==='1964'||(!p.has('stanoviste')&&p.get('nalezy')==='ortho'),...surveyUI?.parse(p,view),appearance,houseLevel,roofFocus:roofUI?.has(p.get('roof'))?p.get('roof'):null,roofContext:p.get('roofcontext')!=='0',...furnitureUI?.parse(p,view),detailFocus,detailSector,vehicleFocus,street,cityItem,cityPlan:p.get('plan50')!=='0',cityGroups:cityGroups.filter(g=>enabled.includes(g)),landGroups,landId,zone,landDoc:!!landId&&!type&&p.get('pramen')==='1',cp,layer,view,surface,type,page,vegetation,autumn,quality,area,tree,treeDoc:!!tree && !type && p.get('pramen')==='1'});
}
function writeLink() {
  const url=new URL(location.href),capture=url.searchParams.get('capture')==='1';
  url.search='';
  syncStation(state);
  if(state.station64)url.searchParams.set('stanoviste','1964');
  else if(state.surveyMask==='ortho')url.searchParams.set('stanoviste','1957');
  if(state.surveyId)url.searchParams.set('nalez',state.surveyId);
  if(state.surveyMask&&state.surveyMask!=='all')url.searchParams.set('nalezy',state.surveyMask);
  if(capture)url.searchParams.set('capture','1');
  url.searchParams.set('styl',state.appearance);
  url.searchParams.set('domy',state.houseLevel);
  if(state.roofFocus)url.searchParams.set('roof',state.roofFocus);
  if(!state.roofContext)url.searchParams.set('roofcontext','0');
  for(const k of ['cp','layer','view']) url.searchParams.set(k,state[k]);
  if(state.street!=='24')url.searchParams.set('street',state.street);
  if(state.vehicleFocus)url.searchParams.set('vozidlo',state.vehicleFocus);
  if(state.furnitureEpoch!=='1957-58')url.searchParams.set('obdobi',state.furnitureEpoch);
  if(state.furnitureFocus)url.searchParams.set('mobiliar',state.furnitureFocus);
  if(state.furnitureDoc)url.searchParams.set('doklad','1');
  if(!state.furnitureEnabled)url.searchParams.set('mobiliarvid','0');
  if(state.furnitureAuthor!=='all')url.searchParams.set('autorprvku',state.furnitureAuthor);
  if(furnitureUI&&state.furnitureKinds.length!==furnitureUI.kinds.length)url.searchParams.set('mobiliardruhy',state.furnitureKinds.join(','));
  if(state.detailFocus)url.searchParams.set('detail',state.detailFocus);
  if(state.detailSector)url.searchParams.set('sektor',state.detailSector);
  if(state.cityItem)url.searchParams.set('element',state.cityItem);
  if(!state.cityPlan)url.searchParams.set('plan50','0');
  if(state.cityGroups.length!==cityGroups.length)url.searchParams.set('mesto',state.cityGroups.join(','));
  if(state.surface==='materials')url.searchParams.set('surface','materials');
  if(state.vegetation!==defaultVegetation)url.searchParams.set('vegetation',state.vegetation);
  if(state.vegetation==='off' && state.autumn)url.searchParams.set('season','autumn');
  if(state.quality!=='all')url.searchParams.set('quality',state.quality);
  if(state.view==='trees' && state.area!=='all')url.searchParams.set('area',state.area);
  if(state.view==='trees' && state.tree)url.searchParams.set('tree',state.tree);
  if(landUI && state.landGroups.length!==landUI.groups.length)url.searchParams.set('plochy',state.landGroups.join(','));
  if(state.view==='prostor' && state.zone!=='P')url.searchParams.set('oblast',state.zone);
  if(state.view==='prostor' && state.landId)url.searchParams.set('prvek',state.landId);
  if(state.landDoc)url.searchParams.set('pramen','1');
  if(state.treeDoc)url.searchParams.set('pramen','1');
  if(state.type){url.searchParams.set('doc',state.type);if(state.page)url.searchParams.set('page',state.page)}
  if(url.href!==location.href)history.pushState(null,'',url);
}
function updateAppearance() {
  for(const b of all('[data-appearance]'))b.setAttribute('aria-pressed',String(b.dataset.appearance===state.appearance));
  q('#appearance-note').hidden=state.appearance!=='minimapa';
  map?.setAppearance(state.appearance);
}
function focusedSchematicHouse(){
  return state.houseLevel==='schema' && state.view==='street' && roofData?.schema?.houses[state.roofFocus] ? state.roofFocus : null;
}
function openHouseSource(type,code=focusedSchematicHouse()||state.cp){
  if(houses[code])openDoc(type,code);
  else roofUI?.show({cp:code,kind:type==='photos'?'schematic-front':'roof',sourceType:type==='photos'?'photo':'plan'});
}
function update(instant=false,preserve=false) {
  updateAppearance();
  const pilotUrl=new URL('front-lod/',location.href);
  pilotUrl.searchParams.set('layer',state.layer);
  pilotUrl.searchParams.set('lod',state.houseLevel==='schema'||state.houseLevel==='relief'?'relief':'foto');
  pilotUrl.searchParams.set('street',state.street);
  if(state.roofFocus)pilotUrl.searchParams.set('cp',state.roofFocus);
  else if(state.street==='24'||state.view==='facade')pilotUrl.searchParams.set('cp',state.cp);
  const pilotLink=q('#front-lod-link');
  if(pilotLink)pilotLink.href=pilotUrl.href;
  const {cp,layer,view}=state, h=houses[cp], v=h.variants[layer];
  const address=focusedSchematicHouse()||cp;
  for(const [key,selected] of Object.entries({cp:address,layer,view,surface:state.surface})){
    all('[data-'+key+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===selected)));
  }
  const note=q('#surface-note');
  q('#house-level').value=state.houseLevel;
  const schema=roofData?.schema, schematic=state.houseLevel==='schema';
  q('#house-level option[value="schema"]').disabled=!schema;
  q('#schema-controls').hidden=!schematic||!schema;
  const focused=state.roofFocus || (view==='facade'?cp:null);
  q('#schema-focus').value=focused&&schema?.houses[focused]?focused:'';
  q('#schema-source').disabled=!q('#schema-focus').value;
  q('#full-surface').hidden=state.houseLevel!=='detail';
  note.hidden=state.houseLevel!=='detail'||state.surface!=='materials'||view==='city';
  note.textContent=Object.keys(v.textureSwatches||{}).length ? 'Texturované plochy mají v tomto pohledu jeden odstín.' : 'Tato verze domu už používá jen materiály.';
  const front=h.frontModel, massing=front?.variants[layer], full=state.houseLevel==='detail';
  q('#front-measurements').hidden=full||!massing;
  q('#front-measurements a').href=schematic&&schema?new URL('domy.json',schema.base).href:'pruceli/mereni.json';
  if(full){
    q('#credit strong').textContent=v.maker+' · '+v.revision;
    q('#credit>p').textContent=v.credit;
    q('.scope').textContent=v.scope;
    q('#credit code').textContent='SHA-256 '+v.sha256;
  }else if(schematic&&schema?.houses[address]){
    const house=schema.houses[address], rec=house.layers[layer];
    q('#credit strong').textContent='Schematické průčelí · '+schema.author;
    q('#credit>p').textContent='Čp. '+address+' · hmota a střecha · '+(layer==='claude'?'Claude · Opus 5.5':'OpenAI · rodina GPT-6')+' · '+rec.roofRevision;
    q('.scope').textContent=(houses[address]?.frontModel.scope || schema.sources[house.source].note)+' Podklad pro rozmístění otvorů · '+house.openingMeasurementAuthor+'. '+schema.interpretation;
    q('#credit code').textContent='SHA-256 '+schema.assets[layer].sha256;
  }else{
    q('#credit strong').textContent=state.houseLevel==='pruceli'?'Fotografický FRONT':massing&&state.houseLevel==='relief'?'Prostorové průčelí · '+front.maker:'Hmota domu';
    q('#credit>p').textContent=massing?'Hmota a střecha · '+massing.roofAuthor+' · '+massing.roofRevision:'Průčelí tohoto domu čeká na zaměření.';
    q('.scope').textContent=massing?front.scope+' Odstíny materiálů a hloubky profilu jsou odhady.':h.placement;
    q('#credit code').textContent=massing?'SHA-256 '+massing.sha256:'';
  }
  q('#registration').textContent=h.identity+'. '+h.placement+' Azimut průčelí '+h.trueBearing.toLocaleString('cs-CZ')+'° od zeměpisného severu.';
  q('#plan').textContent='Plán parcely '+h.parcel1937;
  q('#address').textContent='Čp. '+cp+' · '+h.address;
  q('#registration-detail').hidden=schematic;
  if(schematic&&schema?.houses[address]&&!houses[address]){
    const house=schema.houses[address], rec=house.layers[layer];
    q('#address').textContent='Čp. '+address+' · Kulová';
    q('#plan').textContent='Stavební plány';
    q('#registration').textContent='Uliční stěna sleduje hranu půdorysu vybrané autorské verze. Šířka stěny v modelu je '+rec.width.toLocaleString('cs-CZ',{maximumFractionDigits:2})+' m. '+schema.sources[house.source].note;
  }
  q('#place').textContent=view==='city'?'Starý Most':view==='street'?'Kulová a okolí':'Čp. '+cp;
  q('#scale').textContent=view==='city'?'Městský půdorys · 1 400 domů':view==='street'?'Severní fronta a nároží náměstí':h.address+' · '+(full?v.maker:schematic?'Schematické průčelí':state.houseLevel==='pruceli'?'Fotografický FRONT':state.houseLevel==='relief'?'Prostorové průčelí':'Hmota domu');
  if(view==='trees' && catalog){
    q('#place').textContent=state.tree?'Strom '+state.tree:(catalog.metadata.areas[state.area]||'Stromy kolem Kulové');
    q('#scale').textContent=state.tree&&!treeUI.get(state.tree)?.city_reading?'Starý Most · letecký snímek z 16. dubna 1964':'Starý Most · ortofoto 1964';
    note.hidden=true;
  }
  if(view==='prostor' && landUI){
    q('#place').textContent=landUI.items.get(state.landId)?.title||landUI.meta.zones[state.zone]||'Veřejný prostor';
    q('#scale').textContent='Povrchy a uliční prvky · duben 1964';note.hidden=true;
  }
  cityUI?.update(state);
  landUI?.update(state);
  treeUI?.update(state);
  stationControls(state,!!furnitureUI && stationObjects.has('brana-24'));
  furnitureUI?.update(state);
  roofUI?.update(state);
  const inStreet=view==='street'&&!state.detailFocus&&!state.detailSector&&!state.vehicleFocus&&!state.furnitureFocus;
  const corner=inStreet&&state.street==='112'&&state.roofFocus==='267';
  const fullStreet=inStreet&&state.street==='24'&&!state.roofFocus;
  q('[data-shot="street"]').setAttribute('aria-pressed',String(fullStreet));
  q('[data-shot="corner"]').setAttribute('aria-pressed',String(corner));
  if(corner){q('#place').textContent='Šmeralovo náměstí';q('#scale').textContent='Ústí Kulové · nárožní dům čp. 267'}
  if(fullStreet){q('#place').textContent='Kulová';q('#scale').textContent='Severní fronta a ústí do Šmeralova náměstí'}
  surveyUI?.refresh(state);
  if(map){map.setFindings(state.surveyId,state.surveyMask,state.cityGroups,state.station64);map.setRoofs(state.roofFocus,state.roofContext);map.setFurniture({station64:state.station64,epoch:state.furnitureEpoch,enabled:state.furnitureEnabled,kinds:state.furnitureKinds,author:state.furnitureAuthor},state.furnitureFocus);map.setCity(state.street,state.cityGroups,state.cityPlan,state.view,state.vehicleFocus,state.detailFocus,state.detailSector);map.setSpace(state.landGroups,state.zone,state.landId);map.setSurface(state.surface);map.setTrees(state.vegetation,state.quality,state.area,state.tree,state.autumn);map.setHouse(cp,layer,view,instant,preserve,state.houseLevel)}
}
function choose(change) {
  if((change.view||change.street)&&!('surveyId' in change))change.surveyId=null;
  if(change.surveyMask==='ortho'&&!change.view&&!onPlatform(furnitureUI?.get(state.furnitureFocus)))change.station64=true;
  const onlyLayer=Object.keys(change).length===1&&'layer' in change;
  if((change.view||change.street)&&!('roofFocus' in change))change.roofFocus=null;
  if((change.view||change.street)&&!('furnitureFocus' in change))change.furnitureFocus=null;
  if(!('detailFocus' in change)&&(change.view||change.street))change.detailFocus=null;
  if(!('detailSector' in change)&&(change.view||change.street))change.detailSector=null;
  if(!('vehicleFocus' in change)&&(change.view||change.street))change.vehicleFocus=null;
  if(change.view && change.view!=='trees'){change.tree=null;change.area='all'}
  if(change.view && change.view!=='prostor')change.landId=null;
  Object.assign(state,change,{type:null,page:0,treeDoc:false,landDoc:false,cityItem:null,furnitureDoc:null});
  writeLink();update(false,onlyLayer||Object.hasOwn(change,'surveyMask')&&!change.view);renderDoc();
}
function renderDoc() {
  furnitureUI?.show(!state.type&&!state.cityItem&&!state.landDoc&&!state.treeDoc?state.furnitureDoc:null);
  cityUI?.show(state.cityItem);
  landUI?.show(state.landDoc?state.landId:null);
  treeUI?.show(state.treeDoc?state.tree:null);
  if(!state.type){if(dialog.open)dialog.close();return}
  const list=houses[state.cp][state.type], rec=list[state.page];
  q('#doc-kind').textContent=(state.type==='photos'?'FOTOGRAFIE':'STAVEBNÍ PRAMEN')+' · ČP. '+state.cp;
  q('#doc-title').textContent=rec.title;
  q('#doc-note').textContent=rec.note;
  showArchiveRecord(rec);
  q('#doc-switch').replaceChildren(...list.map((entry,i)=>{
    const b=document.createElement('button');b.textContent=entry.short||entry.title;
    b.setAttribute('aria-pressed',String(i===state.page));
    b.onclick=()=>{state.page=i;writeLink();renderDoc()};return b;
  }));
  if(!dialog.open)dialog.showModal();
}
function openDoc(type,code=state.cp) {
  if(state.cp!==code){state.cp=code;update(false,true)}
  state.cityItem=null;state.landDoc=false;state.treeDoc=false;state.type=type;
  state.page=type==='photos' && state.houseLevel!=='detail'?(houses[code].frontModel?.photo??0):0;
  writeLink();renderDoc();
}
function dismiss(){state.type=null;state.page=0;writeLink();renderDoc()}
q('#close-doc').onclick=dismiss;
dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}});
function selectTree(id,open=true){
  const p=treeUI?.get(id);if(!p)return;
  if(open&&surveyUI?.has(id)){surveyUI.show(id);return}
  state.surveyId=null;
  Object.assign(state,{detailFocus:null,detailSector:null,vehicleFocus:null,cityItem:null,view:'trees',landId:null,landDoc:false,area:p.area,tree:id,treeDoc:open,type:null,page:0});
  writeLink();update();renderDoc();
}
function selectLand(id,open){
  state.surveyId=null;
  const p=landUI?.items.get(id);if(!p)return;
  Object.assign(state,{detailFocus:null,detailSector:null,vehicleFocus:null,cityItem:null,view:'prostor',zone:p.zone,landId:id,landDoc:open,type:null,page:0,tree:null,treeDoc:false});
  if(!state.landGroups.includes(p.group))state.landGroups=[...state.landGroups,p.group];
  writeLink();update();renderDoc();
}
function selectCity(id){
  if(surveyUI?.has(id)){surveyUI.show(id);return}
  const shot=surveyUI?.photo(id);if(shot){surveyUI.show(shot);return}
  if(!cityUI?.has(id))return;
  Object.assign(state,{cityItem:id,type:null,treeDoc:false,landDoc:false});
  writeLink();renderDoc();
}
function selectFurniture(id,open=true){
  state.surveyId=null;
  const r=furnitureUI?.get(id);
  if(!r){state.furnitureFocus=null;state.furnitureDoc=null;writeLink();update();renderDoc();return}
  Object.assign(state,{roofFocus:null,furnitureFocus:id,furnitureDoc:open?id:null,furnitureEnabled:true,furnitureEpoch:r.epoch,view:'street',street:'24',detailFocus:null,detailSector:null,vehicleFocus:null,cityItem:null,type:null,treeDoc:false,landDoc:false});
  if(!state.furnitureKinds.includes(r.category))state.furnitureKinds.push(r.category);
  if(state.furnitureAuthor!=='all'&&state.furnitureAuthor!==r.author.key)state.furnitureAuthor='all';
  writeLink();update(false,open);renderDoc();
}
function filterFurniture(change){
  Object.assign(state,change);
  const r=furnitureUI?.get(state.furnitureFocus);
  if(r&&(!state.furnitureEnabled||!state.furnitureKinds.includes(r.category)||(state.furnitureAuthor!=='all'&&state.furnitureAuthor!==r.author.key)))state.furnitureFocus=null;
  state.furnitureDoc=null;writeLink();update(false,true);renderDoc();
}
async function boot(){
  const res=await fetch('pilot.json',{cache:'no-cache'});
  if(!res.ok)throw Error('Nelze načíst katalog modelů.');
  houses=await res.json();
  try{
    roofData=await loadRoofData();
    roofUI=roofInterface(roofData,{
      select:cp=>choose({roofFocus:cp,view:'street',street:String(roofData.gpt.buildings.find(b=>b.cp===cp)?.streetId||24)}),
      context:enabled=>{state.roofContext=enabled;writeLink();update(false,true)}
    });
    const facadeSelect=q('#schema-focus');
    for(const code of Object.keys(roofData.schema?.houses||{}))facadeSelect.add(new Option('Čp. '+code,code));
    facadeSelect.onchange=()=>{
      const code=facadeSelect.value;
      choose({view:'street',street:'24',roofFocus:code||null,...(houses[code]?{cp:code}:{})});
    };
    q('#schema-source').onclick=()=>{if(facadeSelect.value)openHouseSource('photos',facadeSelect.value)};
  }catch(e){q('#roof-controls').hidden=true;console.warn('Střechy nejsou dostupné.',e)}

  try{
    const res=await fetch('mobiliar/mobiliar.json?v=20261228-stani1',{cache:'no-cache'});
    if(!res.ok)throw Error('Katalog mobiliáře není dostupný.');
    furnitureCatalog=await res.json();
    furnitureUI=furnitureInterface(furnitureCatalog,{
      select:selectFurniture,
      epoch:epoch=>choose({...(epoch==='1957-58'?{station64:false}:{}),furnitureEpoch:epoch,furnitureEnabled:true,furnitureFocus:null,furnitureAuthor:'all',furnitureKinds:furnitureUI.kinds.slice(),view:'street',street:'24'}),
      filter:kinds=>filterFurniture({furnitureKinds:kinds}),
      enable:enabled=>filterFurniture({furnitureEnabled:enabled}),
      author:author=>filterFurniture({furnitureAuthor:author}),
      close:()=>{state.furnitureDoc=null;writeLink();renderDoc()}
    });
  }catch(e){q('#furniture-controls').hidden=true;console.warn('Mobiliář Kulové se nenačetl.',e)}
  try {
    const response=await fetch('mesto/pruzkum.json',{cache:'no-cache'});
    if(!response.ok)throw Error('Celoměstský soupis není dostupný.');
    cityData=await response.json();
    cityData.vehicles=[];
    try{
      const response=await fetch('vozidla/vozidla.json',{cache:'no-cache'});
      if(!response.ok)throw Error('Katalog vozidel není dostupný.');
      cityData.vehicles=(await response.json()).vehicles;
    }catch(e){console.warn('Vrstva vozidel se nenačetla.',e)}
    cityData.details=[];
    try{
      const r=await fetch('prvky/prvky.json',{cache:'no-cache'});
      if(!r.ok)throw Error('Katalog drobných prvků není dostupný.');
      cityData.detailCatalog=await r.json();cityData.details=cityData.detailCatalog.features;
    }catch(e){console.warn('Drobné prvky se nenačetly.',e)}
    try{
      await connect(cityData);
      // Explicitly illustrative liveries for the eastern pair only. Preserve source records in GIS.
      for(const r of cityData.survey.objects){
        if(!['brana-01','brana-02'].includes(r.id))continue;
        const line=r.id==='brana-01';
        r.color=line?'#538faf':'#ac433a';
        r.reason+=' Model ukazuje jednu z možných kombinací, '+(line?'modrou a krémovou jako u linkových vozů ČSAD.':'červenou a krémovou jako u městských vozů.')+' Nátěr, provozovatel a linka tohoto vozu nejsou doloženy.';
      }
      surveyUI=findings(cityData,choose,()=>state);
      for(const r of cityData.survey.objects)if(r.zone==='brana')stationObjects.set(r.id,r);
    }
    catch(e){console.warn('Průzkum z fotografií není dostupný.',e)}
    cityUI=cityInterface(cityData,{
      street:id=>choose({street:id,view:'street'}),
      bridge:b=>{choose({street:String(b.streetId),view:'street',cityPlan:true,cityGroups:[...new Set([...state.cityGroups,'most'])]});map?.focusBridge(b.id);selectCity(b.id)},
      sector:id=>{const first=cityData.details.find(r=>r.sector===id);choose({detailSector:id||null,detailFocus:null,view:'street',...(first?{street:String(first.streetId)}:{})})},
      detail:id=>{const r=cityData.details.find(r=>r.id===id);if(r)choose({detailFocus:id,detailSector:r.sector,street:String(r.streetId),view:'street',cityGroups:[...new Set([...state.cityGroups,r.kind])]});else if(!id)choose({detailFocus:null,detailSector:state.detailSector,view:'street'})},
      open:selectCity,
      vehicle:id=>{if(surveyUI?.has(id)){surveyUI.go(id);return}const v=cityData.vehicles.find(v=>v.id===id);if(v)choose({vehicleFocus:id,street:String(v.streetId),view:'street',cityGroups:[...new Set([...state.cityGroups,'vozidla'])]});else if(!id)choose({vehicleFocus:null,view:'street'})},
      close:()=>{state.cityItem=null;writeLink();renderDoc()},
      filter:(groups,plan)=>{state.cityGroups=groups;state.cityPlan=plan;writeLink();update(false,true)}
    });
  } catch(e){
    document.querySelector('.city-streets').hidden=true;q('#city-controls').hidden=true;
    console.warn('Celoměstská vrstva se nenačetla.',e);
  }
  try{
    const result=await fetch('stromy/stromy.geojson',{cache:'no-cache'});
    if(!result.ok)throw Error('Chybí inventura stromů.');
    catalog=await result.json();
    if(cityUI)cityUI.mergeTrees(catalog);
    treeUI=treeInterface(catalog,{
      selectTree:id=>selectTree(id,false), showTree:id=>selectTree(id,true),
      close:()=>{state.treeDoc=false;writeLink();renderDoc()},
      area:area=>choose({view:'trees',area,tree:null}),
      style:mode=>{
        state.vegetation=mode;
        if(mode==='off'){state.tree=null;state.treeDoc=false}
        else state.autumn=mode==='autumn';
        writeLink();update(false,true);renderDoc();
      },
      quality:quality=>{state.quality=quality;if(state.tree && quality==='distinct' && treeUI.get(state.tree).confidence!=='distinct'){state.tree=null;state.treeDoc=false}writeLink();update(false,true);renderDoc()}
    });
  }catch(e){
    q('#tree-controls').hidden=true;q('[data-view="trees"]').hidden=true;
    console.warn('Vrstva stromů není dostupná.',e);
  }
  try {
    const resp=await fetch('prostor/prostor.geojson',{cache:'no-cache'});if(!resp.ok)throw Error('Chybí inventura ploch.');
    landCatalog=await resp.json();
    stationApron(landCatalog);
    landUI=publicInterface(landCatalog,{
      select:selectLand,zone:zone=>choose({view:'prostor',zone,landId:null}),
      close:()=>{state.landDoc=false;writeLink();renderDoc()},
      filter:groups=>{
        state.landGroups=groups;
        if(state.landId && !groups.includes(landUI.items.get(state.landId).group)){state.landId=null;state.landDoc=false}
        writeLink();update(false,true);renderDoc();
      }
    });
  }catch(e){q('#land-controls').hidden=true;q('[data-view="prostor"]').hidden=true;console.warn('Veřejný prostor není dostupný.',e)}
  Object.assign(state,parse());
  all('[data-appearance]').forEach(button=>button.onclick=()=>{
    if(state.appearance===button.dataset.appearance)return;
    state.appearance=button.dataset.appearance;
    updateAppearance();writeLink();
  });
  if(q('#station')){
    q('#station-57').onclick=()=>selectFurniture('autobus-257',false);
    q('#station-64').onclick=()=>surveyUI.go('brana-24');
    q('#station-east').onclick=()=>surveyUI.go('brana-01');
  }
  q('[data-shot="street"]').onclick=()=>choose({view:'street',street:'24',cp:'262'});
  q('[data-shot="corner"]').onclick=()=>choose({view:'street',street:'112',cp:'267',roofFocus:'267'});
  all('[data-cp]').forEach(b=>b.onclick=()=>choose({cp:b.dataset.cp,view:'facade'}));
  all('[data-view]').forEach(b=>b.onclick=()=>choose({view:b.dataset.view}));
  all('[data-layer]').forEach(b=>b.onclick=()=>choose({layer:b.dataset.layer}));
  q('#house-level').onchange=e=>{state.houseLevel=e.target.value;writeLink();update(false,true)};
  all('[data-surface]').forEach(b=>b.onclick=()=>{
    if(state.surface===b.dataset.surface)return;
    state.surface=b.dataset.surface;
    writeLink();update(false,true);
  });
  q('#photo').onclick=()=>openHouseSource('photos');q('#plan').onclick=()=>openHouseSource('plans');
  window.addEventListener('popstate',()=>{
    const oldNalez=state.surveyId,oldRoof=state.roofFocus,oldFurniture=state.furnitureFocus,oldDetail=state.detailFocus,oldSector=state.detailSector,oldVehicle=state.vehicleFocus,oldStreet=state.street,oldArea=state.area,oldTree=state.tree,oldZone=state.zone,oldLand=state.landId;
    Object.assign(state,parse());update(false,oldNalez===state.surveyId && oldRoof===state.roofFocus && oldFurniture===state.furnitureFocus && oldDetail===state.detailFocus && oldSector===state.detailSector && oldVehicle===state.vehicleFocus && oldStreet===state.street && oldArea===state.area && oldTree===state.tree && oldZone===state.zone && oldLand===state.landId);renderDoc();
  });
  update(true);renderDoc();
  const [scene,resp,heights]=await Promise.all([import('./scena.js?v=20261228-stani1&koruny=1'),fetch('strechy/city.json'),fetch('front-lod/vysky.json').then(r=>r.ok?r.json():{}).catch(()=>({}))]);
  if(!resp.ok)throw Error('Chybí městský půdorys.');
  const cityDataGIS=await resp.json(),changes=new Map();
  for(const building of cityDataGIS.buildings){
    const registration=heights[building.id];
    const eave=typeof registration==='number'?registration:registration?.eave;
    if(!Number.isFinite(eave))continue;
    changes.set(building.id,eave-building.heightM);building.heightM=eave;
  }
  for(const roof of roofData?.context?.buildings||[]){
    const replacement=heights[roof.id]?.roof;
    if(Array.isArray(replacement)&&replacement.length){roof.positions=replacement;continue}
    const delta=changes.get(roof.id);
    if(delta)for(let j=1;j<roof.positions.length;j+=3)roof.positions[j]+=delta;
  }
  const city=normalizeCity(cityDataGIS);
  map=scene.buildMap(canvas,city,houses,catalog,(cp,view,street)=>choose({cp,view,...(street?{street}: {})}),(cp)=>openDoc('photos',cp),id=>selectTree(id),status,landCatalog,id=>selectLand(id,true),cityData,selectCity,furnitureCatalog,selectFurniture,roofData,hit=>roofUI?.show(hit));
  q('#zoom-in').onclick=()=>map.zoom(.72);q('#zoom-out').onclick=()=>map.zoom(1.39);
  update(true);
  Object.defineProperty(window,'__MOST_VIEW__',{value:()=>map.inspect()});
}
boot().catch(e=>{status('3D mapu se nepodařilo načíst. Zkontrolujte podporu WebGL v prohlížeči. Archivní prameny najdete v kartě domu.');console.error(e)});
