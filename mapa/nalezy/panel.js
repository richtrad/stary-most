const $=id=>document.getElementById(id);
const local=location.hostname==='127.0.0.1'||location.hostname==='localhost';
export async function connect(data){
 let res=await fetch('nalezy/nalezy.json?v=20261223-16',{cache:'no-cache'});
 if(!res.ok)throw Error('Chybí průzkum.');
 const d=await res.json();
 if(d.crs.origin5514.join()!==data.crs.origin5514.join())throw Error('Odlišný počátek GIS.');
 data.survey=d;
 const byStreet=new Map(data.streets.map(x=>[x.id,x]));
 for(const t of d.trees){data.trees.push(t);byStreet.get(t.streetId).trees++}
 const addedStands=d.areas.filter(x=>x.canopyPoints);
 data.vegetationReview.standGroups+=addedStands.length;
 data.vegetationReview.standPolygonParts+=addedStands.reduce((n,x)=>n+x.parts.length,0);
 data.vegetationReview.illustrativeCrowns+=d.stats.illustrative;
 data.vegetationReview.extension={date:d.date,individualAdded:d.stats.trees,standGroups:addedStands.length,completeCityInventory:false};
 // The old woodland fill has no individual evidence. Keep it out of newly traced parcels.
 const reserved=d.areas.filter(x=>x.canopyPoints).flatMap(x=>x.parts);
 data.reservedCanopy=reserved;
}
export function findings(data,choose,ctx){
 if(!data?.survey)return null;
 const d=data.survey, source=d.sources,items=new Map([...d.objects,...d.areas].map(r=>[r.id,r]));
 const allTrees=new Map(d.trees.map(t=>[t.id,{...t,tile:t.view,title:'Koruna · '+t.id,reason:t.readingNote}]));
 const all=new Map([...items,...allTrees]);
 const areas=$('n-area'),select=$('n-item'),sources=$('n-photo'),filter=$('n-filter'),modal=$('n-doc'),img=$('n-original'),caption=$('n-desc'),ref=$('n-ref');
 const row=$('n-panel');row.hidden=false;
 const street=id=>data.streets.find(s=>s.id===id);
 const count=d.stats,groups=Object.entries(d.zones);
 const ord=(a,b)=>a.localeCompare(b,'cs',{numeric:true});
 $('n-summary').textContent='+'+count.trees+' stromů · '+count.photoFeatures+' prvků · '+count.surfaces+' ploch';
 for(const [id,z] of groups)areas.add(new Option(z.name+' ('+d.objects.filter(o=>o.zone===id).length+')',id));
 areas.add(new Option('Zahrady, porosty a plochy ('+d.areas.length+')','krajina'));
 areas.add(new Option('Jednotlivé koruny ('+d.trees.length+')','stromy'));
 const motorOrWheel=new Set(['longVehicle','yardVehicle','railCar','car','van','bus','scooter','tram','heritageTram','bicycle','pram','flatbed','saloon']);
 const vehicles=d.objects.filter(o=>motorOrWheel.has(o.model));
 const vehicleChoice=$('vehicle-select'),vehicleButton=$('vehicle-source');
 function vehicleOptions(){
   const group=document.createElement('optgroup');group.label='Z průzkumu fotografií, plánů a ortofota';
   for(const v of vehicles)group.append(new Option(d.zones[v.zone].name+' · '+v.title,v.id));
   vehicleChoice.append(group);
   $('vehicle-summary').textContent=(data.vehicles?.length||0)+' původní + '+vehicles.length+' nových';
 }
 const byPhoto=Object.values(source).filter(s=>s.items);
 for(const s of byPhoto)sources.add(new Option((s.key==='F20'?'Gymnázium čp. 1360 · kolem 1916':s.key==='F31'?'Městské muzeum čp. 187':s.title)+' · '+s.items.length+(s.localOnly?' · Libuše':s.type==='drawing'?' · kresba':''),s.key));
 $('n-count').textContent='Všech 40 polí z roku 1964 · 14,4 km². '+count.totalNotes+' pozorování ve '+byPhoto.length+' záběrech včetně dvou kreseb. Jedna věc může být na více snímcích.';
 const has=id=>!!(id&&(all.has(id)||Object.hasOwn(d.zones,id)));
 function belongs(r){return r.zone||(r.parts?'krajina':'stromy')}
 function opts(key){
   const rows=key?[...all.values()].filter(r=>belongs(r)===key):[...items.values()];
   const label=key==='stromy'?'Vybrat korunu…':'Vybrat objekt…';
   select.replaceChildren(new Option(label,''));
   for(const r of rows.sort((a,b)=>ord(a.title,b.title))){
     let label=key==='stromy'?r.view+' · '+r.id:key?r.title:(d.zones[r.zone]?.name||r.tile)+' · '+r.title;
     select.add(new Option(label,r.id))
   }
 }
 function go(id){
   const o=all.get(id),z=d.zones[id];if(!o&&!z)return;
   const s=ctx();let mask=s.surveyMask;
   if(z&&mask==='none'||o?.sourceKind==='plan')mask='all';
   if(o&&((mask==='ortho'&&!o.tile)||(mask==='photo'&&o.tile)||mask==='none'))mask='all';
   let groups=s.cityGroups.slice();
   if(o&&motorOrWheel.has(o.model)&&!groups.includes('vozidla'))groups.push('vozidla');
   if(o?.parts){const g=o.kind==='voda'?'voda':o.canopyPoints?'porost':'zahrada';if(!groups.includes(g))groups.push(g)}
   choose({view:'street',street:String(o?.streetId||z.streetId),surveyId:id,surveyMask:mask,cityGroups:groups,astraAbove:false});
 }
 function refresh(s){
   const v=s.surveyId,o=all.get(v),zone=o?belongs(o):v;
   if(!areas.dataset.ready)vehicleOptions();
   if(!areas.dataset.ready||zone!==areas.value){areas.dataset.ready='1';areas.value=zone||'';opts(areas.value)}
   if(o&&vehicles.includes(o)){vehicleChoice.value=o.id;vehicleButton.disabled=false}
   select.value=o?.id||'';filter.value=s.surveyMask;
   $('n-open').disabled=!o;
   for(const b of document.querySelectorAll('[data-n-go]'))b.setAttribute('aria-pressed',String(b.dataset.nGo===zone));
   const road=street(Number(s.street)),features=$('city-features');
   if(road){
    const nearby=[...items.values()].filter(r=>r.streetId===road.id);
    if(features.dataset.surveyStreet!==s.street){
      features.querySelector('optgroup[data-findings]')?.remove();
      if(nearby.length){
       const g=document.createElement('optgroup');g.label='Nálezy z fotografií, plánů a ortofota';g.dataset.findings='1';
       for(const entry of nearby)g.append(new Option(entry.title,entry.id));
       features.append(g);
      }
      const n=features.options.length-1;
      features.options[0].text='Povrchy a prvky ulice ('+n+')';features.disabled=!n;
      features.dataset.surveyStreet=s.street;
    }
    const total=features.options.length-1;
    const counts=['Koruny z městského ortofota '+road.trees,'Fotografie '+road.photos.length,'Povrchy a prvky '+total];
    if(nearby.length)counts.push('z toho nových '+nearby.length);
    $('street-counts').textContent=counts.join(' · ');
   }
   const period=$('n-compare'),sugar=zone==='cukrovar',wide=zone==='siroka',brew=zone==='pivovar',early=(!!o?.comparison||['siroka-01','siroka-02'].includes(v))&&(!brew||['all','photo'].includes(s.surveyMask)),market=zone==='trh',station=zone==='brana',depot=zone==='nadrazi';
   period.hidden=!sugar&&!wide&&!brew&&!depot&&!station&&!market&&zone!=='mir';period.style.display=period.hidden?'none':'flex';
   if(!period.hidden){
     const choices=sugar?[['cukrovar','Bez vybavení'],['cukrovar-01','Vlečka a stožár']]:wide?[['siroka-04','Kolem 1913'],['siroka-08','Při demolici']]:brew?[[ 'pivovar','Porost 1964'],['pivovar-01','Park na fotografii']]:depot?[['nadrazi','Autobusy'],['nadrazi-08','Staré nádraží']]:station?[['brana','Autobusy a okolí'],['brana-14','Tramvaj u Kulové']]:market?[['trh','Trh a okolí'],['trh-28','Starší doprava']]:[['mir','Smíšený pohled'],['mir-31','Starší dlažba']];
     [...period.querySelectorAll('button')].forEach((el,i)=>{
       el.dataset.nPeriod=choices[i][0];el.textContent=choices[i][1];
       el.setAttribute('aria-pressed',String(early===(i===1)));
     });
   }
   const msg=$('n-help');
   msg.textContent='Nálezy zachycují různá léta. Na model nebo značku fotografie můžete kliknout.';
   if(!v)return;
   row.open=true;
   const title=o?.title||d.zones[v]?.name;if(!title)return;
   $('place').textContent=title;$('street-name').textContent=d.zones[zone]?.name||title;
   const date=o?.tile?'Ortofoto 1964':o?.refs?.length?source[d.notes[o.refs[0]].source].date:null;
   $('scale').textContent=date?(date+' · přibližná rekonstrukce'):'Nálezy z různých let · pracovní rekonstrukce';
   const hidden=(o?.canopyPoints||o?.view||['paleTree','sapling','fir','crown','pollard','hedge','shrub','brush'].includes(o?.model))&&(s.vegetation==='off'||s.quality==='distinct');
   msg.textContent=hidden?'Zeleň skrývá nastavení stromů. Zapněte koruny a vypněte filtr „Jen zřetelné stromy“.':o?.reason||o?.note||d.zones[v]?.note||'';
   if(wide){
     $('scale').textContent=early?'Při demolici · rok neznámý':'Kolem roku 1913 · podle pohlednice';
     msg.textContent+=' Přepnutí mění povrch, strom a vybavení u čp. 174. Okolní domy zůstávají ve zvolené vrstvě.';
   }else if(sugar){
     $('scale').textContent=early?'Cukrovar · odhad podle nedatované fotografie':'Cukrovar · společná zástavba podle plánu';
     if(early)msg.textContent+=' Volba Bez vybavení skryje tři prvky staršího dvora.';
   }else if(o?.sourceKind==='plan'){
     $('scale').textContent='Podle plánu z roku 1938 · nízký reliéf';
   }else if(early){
     $('scale').textContent=brew?'Nedatovaná fotografie · cesty podle plánu 1938':depot?'Staré nádraží · dva nedatované pohledy':station?'III. náměstí · odhad podle nedatovaného snímku':market?'Starší doprava · odhad podle dvou záběrů':'Starší dlažba a osvětlení · odhad podle snímků';
     msg.textContent+=brew?' Dočasně se skryje pouze výplň porostu v parku. Tlačítko Porost 1964 ji vrátí.':depot?' Pohled spojuje průčelí a vzdálenější kolejiště ze dvou nedatovaných snímků. Autobusy a mladší vybavení se dočasně skryjí.':station?' V tomto pohledu se dočasně skryje mladší autobusové stanoviště, jiné vozy a výlep na náměstí.':market?' Pohled spojuje dvě nedatované fotografie. Stánky a vozy tržnice z roku 1975 jsou skryté.':' Srovnání mění dlažbu, stožáry a dopravu. Budovy zůstávají ve zvolené vrstvě.';
   }
   if(brew&&!early){
    $('scale').textContent='Park u pivovaru · porost podle ortofota 1964';
    if(o?.comparison)msg.textContent='Pro zobrazení starší úpravy zvolte Park na fotografii.';
    if(!s.cityGroups.includes('porost')||s.vegetation==='off'||s.quality==='distinct')msg.textContent+=' Zobrazení porostu závisí na nastavení zeleně a filtru stromů.';
   }
   if(o?.streetDistance>50)msg.textContent+=' Nejbližší evidovaná ulice je asi '+Math.round(o.streetDistance)+' m daleko.';
 }
 function parse(p,view){
   const key=p.get('nalez'),mask=p.get('nalezy');
   return {surveyId:view==='street'&&has(key)?key:null,surveyMask:['photo','ortho','none'].includes(mask)?mask:'all'};
 }
 const fields=Object.values(source).filter(s=>s.corner).sort((a,b)=>a.corner[1]-b.corner[1]||a.corner[0]-b.corner[0]);
 const fieldRecords=new Map();
 for(const s of fields){
  const found=[...all.values()].filter(r=>r.tile===s.key);
  const extra=[...all.values()].filter(r=>r.alsoTiles?.includes(s.key));
  // A vehicle is selectable even inside the footprint of a road or track bundle.
  fieldRecords.set(s.key,found.concat(extra).sort((a,b)=>Number(motorOrWheel.has(b.model))-Number(motorOrWheel.has(a.model))));
  const el=document.createElement('button');el.type='button';el.dataset.field=s.key;
  const n=document.createElement('small');n.textContent=String(found.length);
  el.textContent=s.key;el.append(n);
  el.setAttribute('aria-label','Ortofoto '+s.key+' · počet nových zákresů '+found.length);
  if(extra.length){
    const hint='Navíc přesah z vedlejšího pole · '+extra.map(a=>a.title).join(', ');
    el.title=hint;el.setAttribute('aria-label',el.getAttribute('aria-label')+' · '+hint);
  }
  el.classList.toggle('has-data',found.length+extra.length>0);
  el.onclick=()=>show(s.key);$('n-matrix').append(el);
 }
 let current=null;
 function show(input){
   const rec=all.get(input),photo=source[input];if(!rec&&!photo)return;
   const choices=[];
   const compare=()=>{for(const key of rec?.compareMaps||[])choices.push({s:source[key],label:source[key].title})};
   if(rec?.tile)compare();
   if(rec?.tile)choices.push({s:source[rec.tile],label:'Ortofoto 1964 · '+rec.tile});
   for(const key of (rec?.refs||photo?.items||[])){
    const n=d.notes[key],s=source[n.source];
    choices.push({s,n,key,label:(rec?.tile?'Dobové srovnání · ':'')+s.title+' · '+n.kind+' · '+n.note.slice(0,68)})
   }
   if(!rec?.tile)compare();
   for(const key of rec?.alsoTiles||[])choices.push({s:source[key],label:'Ortofoto 1964 · přesah do '+key});
   if(!choices.length&&photo)choices.push({s:photo,label:photo.title});
   const field=fieldRecords.get(input);
   if(field){
    const extra=field.filter(t=>t.tile!==input).length;
    choices[0].label='Celé pole '+input+' · počet nových zákresů '+(field.length-extra)+(extra?' + přesah '+extra:'');
    for(const entry of field)choices.push({s:photo,entry,label:entry.title+(entry.tile!==input?' · přesah z '+entry.tile:'')});
   }
   ref.replaceChildren(...choices.map((x,i)=>new Option(x.label,String(i))));
   $('n-title').textContent=rec?.title||photo.title;
   $('n-reason').textContent=rec?(rec.reason||rec.note)+' '+(rec.canopyPoints?'Výplň je ilustrační. Počty, druhy a polohy kmenů uvnitř obrysu neznáme.':rec.view?'Střed koruny není zaměřením kmene.':'Rozměry, přesná poloha a materiály jsou pracovní odhad.'):'Rámečky označují detaily na snímku. Pozice značky fotografie neurčuje polohu jednotlivých předmětů.';
   $('n-location').textContent=rec?'S-JTSK · '+(d.crs.origin5514[0]+rec.at[0]).toFixed(1)+' / '+(d.crs.origin5514[1]-rec.at[1]).toFixed(1)+' m · '+rec.id:'V obraze · '+choices.length+' záznamů';
   function draw(){
    const sel=choices[Number(ref.value)],s=sel.s,n=sel.n;
    current=sel;
    const overlay=$('n-mark'),svg=$('n-svg'),frame=$('n-frame'),error=$('n-error');
    let url=s.url;
    const link=$('n-root');
    link.hidden=!url;link.href=url||'#';
    $('n-kicker').textContent=(s.type==='plan'?'PLÁN':s.type==='ortho'?'ORTOFOTO':s.type==='drawing'?'KRESBA':s.localOnly?'FOTOGRAFIE · LIBUŠE':'DOBOVÁ FOTOGRAFIE')+' · '+s.date;
    caption.textContent=n?n.note+' ('+n.confidence+')':s.title;
    if(rec?.refBox&&n)caption.textContent=rec.title+' · vyznačený výřez';
    if(n?.placementNote)caption.textContent+=' '+n.placementNote;
    $('n-credit').textContent=s.credit+' · Zákres a modelování OpenAI · Codex';
    $('n-check').textContent='SHA-256 '+s.sha256;
    const focus=sel.entry||rec;
    const [w,h]=s.size;
    if(field){
     $('n-title').textContent=focus?.title||s.title;
     $('n-reason').textContent=focus?(focus.reason||focus.note):field.length?'Klikněte na zákres nebo vyberte detail ze seznamu. Zobrazují se jen přírůstky z této vrstvy.':'V tomto poli nepřibyly nové zákresy. Starší vrstvy atlasu a nerozlišitelné objekty nejsou v počtu zahrnuty.';
     $('n-location').textContent=focus?'S-JTSK · '+(d.crs.origin5514[0]+focus.at[0]).toFixed(1)+' / '+(d.crs.origin5514[1]-focus.at[1]).toFixed(1)+' m · '+focus.id:'Pole '+s.key+' · 600 × 600 m · sever nahoře';
     caption.textContent=focus?'Výřez pole '+s.key+' · odhad polohy':'Jednotlivé koruny '+field.filter(r=>r.view).length+' · plochy '+field.filter(r=>r.parts).length+' · drobné prvky '+field.filter(r=>r.zone).length;
    }
    if(s.bounds)caption.textContent+=' · '+(rec.sourceKind==='plan'?'zákres podle plánu z roku 1938':rec.tile?'zákres podle snímku z roku 1964':'orientační umístění podle dobové fotografie');
    const origin=s.corner||s.bounds,scale=s.scale||2.4;
    const project=p=>[(p[0]-origin[0])*scale,(p[1]-origin[1])*scale];
    const mark=r=>{
     const rings=r.measured||(r.footprint?[r.footprint]:[]);
     if(rings.length)return rings.map(ring=>'M'+ring.map(project).map(p=>p.join(' ')).join('L')+'Z').join('');
     const [a,b]=project(r.at),rad=Math.max(7,(r.diameter||6)*1.2);
     return 'M'+(a-rad)+' '+b+'a'+rad+' '+rad+' 0 1 0 '+(rad*2)+' 0a'+rad+' '+rad+' 0 1 0 '+(-rad*2)+' 0';
    };
    const selectable=field?.length&&!focus;
    frame.style.cursor=selectable?'zoom-in':'';
    frame.onclick=!selectable?null:e=>{
     const rect=frame.getBoundingClientRect(),a=(e.clientX-rect.left)*w/rect.width,b=(e.clientY-rect.top)*h/rect.height;
     let closest=34*w/rect.width,index=-1;
     const inside=verts=>{
      let yes=false;
      for(let i=0,j=verts.length-1;i<verts.length;j=i++){
       const [x,y]=verts[i],[u,v]=verts[j];
       if((y>b)!==(v>b)&&a<(u-x)*(b-y)/(v-y)+x)yes=!yes;
      }
      return yes;
     };
     const exact=field.findIndex(t=>{
      const rings=t.measured||(t.footprint?[t.footprint]:[]);
      if(rings.length)return inside(rings[0].map(project))&&!rings.slice(1).some(ring=>inside(ring.map(project)));
      const [x,y]=project(t.at);
      return Math.hypot(a-x,b-y)<=Math.max(7,(t.diameter||6)*1.2);
     });
     // At full-tile scale a car is only one CSS pixel wide. Allow for pointer rounding over the road or track bundle.
     if(exact<0||field[exact].parts||field[exact].model==='yardTracks'){
      let radius=Math.min(5*w/rect.width,5.8*scale);
      for(const [i,t] of field.entries()){
       if(!motorOrWheel.has(t.model))continue;
       const [x,y]=project(t.at),dist=Math.hypot(x-a,y-b);
       if(dist<radius){index=i;radius=dist}
      }
     }
     if(index<0&&exact>=0)index=exact;
     if(index<0)for(const [i,t] of field.entries()){
      const [x,y]=project(t.at),dist=Math.hypot(a-x,b-y);
      if(dist<closest){index=i;closest=dist}
     }
     if(index>=0){ref.value=String(index+1);draw()}
    };
    frame.style.aspectRatio=w+'/'+h;
    let x=0,y=0,width=w,height=h,path='';
    if(n){const [l,t,r,b]=rec?.refBox||n.box;path='M'+l+' '+t+'H'+r+'V'+b+'H'+l+'Z'}
    else if(field&&!focus)path=field.map(mark).join('');
    else if(focus&&s.bounds){
      path=mark(focus);
      if(!focus.tile||motorOrWheel.has(focus.model)){
       const [a,b]=project(focus.at),k=23;
       path+='M'+(a-k)+' '+b+'h12m22 0h12M'+a+' '+(b-k)+'v12m0 22v12';
      }
    }
    else if(focus&&s.corner){
      const convert=project,p=convert(focus.at),verts=focus.measured||[focus.footprint||[]];
      path=mark(focus);
      const pts=verts.flat().map(convert),xs=pts.map(a=>a[0]),ys=pts.map(a=>a[1]);
      const X=Math.min(w,Math.max(...xs,p[0])),Y=Math.min(h,Math.max(...ys,p[1])),a=Math.max(0,Math.min(...xs,p[0])),b=Math.max(0,Math.min(...ys,p[1]));
      width=Math.min(w,Math.max(145,(X-a)*1.32,(Y-b)*1.8));height=Math.min(h,Math.max(width*.69,(Y-b)*1.24));
      x=Math.max(0,Math.min(w-width,(a+X-width)*.5));y=Math.max(0,Math.min(h-height,(b+Y-height)*.5));
      frame.style.aspectRatio=width+'/'+height;
    }
    frame.style.width='min(100%,'+(48*width/height)+'dvh)';frame.style.height='auto';frame.style.maxHeight='none';
    overlay.setAttribute('fill-rule','evenodd');overlay.setAttribute('d',path);overlay.style.display=$('n-toggle').checked?'':'none';
    svg.setAttribute('viewBox',[x,y,width,height].join(' '));
    img.style.width=w/width*100+'%';img.style.left=-x/width*100+'%';img.style.top=-y/height*100+'%';
    img.alt=s.title;error.hidden=true;frame.hidden=!url;
    img.onerror=()=>{if(current!==sel)return;frame.hidden=true;error.hidden=false;error.textContent='Podklad se nepodařilo načíst. Původní záznam je dostupný přes odkaz níže.'};
    if(url){img.src=url}else{img.removeAttribute('src');error.hidden=false;error.textContent='Archivní snímek je dostupný v místním atlasu. Zde je uveden pouze jeho popis.'}
    const matches=sel.entry?[sel.entry]:sel.key?[...items.values()].filter(o=>o.refs?.includes(sel.key)):[];
    const dest=$('n-locate');dest.hidden=!!rec||!matches.length;
    // The buses on F12 establish appearance, not identity with one particular roof in 1964.
    dest.onclick=()=>{modal.close();go(!sel.entry&&['F12-1','F12-2'].includes(sel.key)?'nadrazi':matches[0].id)};
   }
   // No private scan on the public site. Open its georeferenced plan, keeping the catalogue entry available.
   if(rec&&choices[0]?.s.localOnly&&rec.compareMaps?.length&&!(local&&location.port==='18763')){
    const publicIndex=choices.findIndex(x=>x.s.url);
    if(publicIndex>=0){
     ref.value=String(publicIndex);
     $('n-reason').textContent+=' Zobrazen je veřejný mapový podklad. Archivní fotografii lze otevřít v místním atlasu.';
    }
   }
   ref.onchange=draw;draw();
   if(!modal.open)modal.showModal()
 }
 $('n-toggle').onchange=e=>{$('n-mark').style.display=e.target.checked?'':'none'};
 $('n-close').onclick=()=>modal.close();
 modal.onclose=()=>{
   current=null;sources.value='';img.onerror=null;img.removeAttribute('src');
   for(const id of ['city-features','city-photos'])$(id).value='';
 };
 sources.onchange=()=>show(sources.value);
 areas.onchange=()=>{opts(areas.value);if(d.zones[areas.value])go(areas.value);else if(areas.value)go(select.options[1].value);else choose({view:'city',surveyId:null})};
 select.onchange=()=>{if(select.value)go(select.value)};
 filter.onchange=()=>choose({surveyMask:filter.value,surveyId:null});
 $('n-open').onclick=()=>show(select.value);
 for(const el of document.querySelectorAll('[data-n-period]'))el.onclick=()=>go(el.dataset.nPeriod);
 for(const el of document.querySelectorAll('[data-n-go]'))el.onclick=()=>go(el.dataset.nGo);
 return {parse,show,refresh,has,go,photo:id=>byPhoto.find(p=>p.mapId===id)?.key};
}
