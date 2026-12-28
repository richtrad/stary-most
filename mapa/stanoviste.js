// Šmeralovo náměstí. The 1957–58 kerb is a photo-relative estimate (±4 m).
// Never put the 1964 roof traces on that kerb or move their measured centres.
export const onPlatform = r => r?.platform === 'ostruvek-257' || r?.adjacentPlatform === 'ostruvek-257';
export const aerialTransport = r => r?.zone === 'brana' && !!r.tile && ['bus','longVehicle','car'].includes(r.model);

export function stationContext(s, object, furniture) {
  // A deep link to an actual observation wins over an older period parameter.
  if (aerialTransport(object)) s.station64 = true;
  else if (onPlatform(furniture)) s.station64 = false;
  s.stationTram = object?.comparison === 'tramvaj-treti' && ['all','photo'].includes(s.surveyMask);
}

export function stationControls(s, available) {
  const panel = document.getElementById('station');
  if (!panel) return;
  panel.hidden = !available || s.view !== 'street' || !['24','112'].includes(s.street);
  if (panel.hidden) return;
  const aerial = s.station64;
  for (const b of panel.querySelectorAll('#station-57, #station-64')) {
    b.setAttribute('aria-pressed',String(!s.stationTram && (b.id === 'station-64') === aerial));
  }
  const hidden = aerial
    ? !s.cityGroups.includes('vozidla') || ['photo','none'].includes(s.surveyMask)
    : !s.furnitureEnabled || s.furnitureEpoch !== '1957-58' || !s.furnitureKinds.includes('vozidla') || s.furnitureAuthor === 'claude';
  const east = ['brana-01','brana-02'].includes(s.surveyId);
  document.getElementById('station-livery').hidden = !aerial || hidden || s.stationTram || east;
  document.getElementById('station-note').textContent = s.stationTram
    ? 'Starší tramvajová trať. Pro návrat k autobusům vyberte rok.'
    : hidden ? 'Vozidla stanoviště skrývá filtr. Výběrem roku je zobrazíte.'
    : east ? 'Oba vozy typu 706 RTO jsou ilustrativní. Červená s krémovou představuje běžný městský nátěr, modrá s krémovou linkový nátěr ČSAD. Na snímku jsou vidět jen střechy.'
    : aerial ? 'U čp. 257 jsou ze vzduchu vidět střechy dlouhých vozů. Typ ani barvu neznáme. Poloha tehdejšího ostrůvku je nejistá.'
    : 'U čp. 257 stála nejspíš linková Škoda 706 RO. Olivový spodek a světlý vršek jsou odhadem podle vozů ČSAD.';
}

// Render-only infill at the two edges of E01. The interpreted open-area
// polygon ended through the bus lane. The original surveyed geometry stays in GIS.
export function stationApron(data) {
  const road = data.features.find(f=>f.id==='E01')?.properties;
  const edges = road?.local?.coordinates?.[0];
  const i = edges?.findIndex(([x,z])=>x===1.116 && z===-98.997);
  if (!(i>0)) return;
  const ring = edges.slice();
  ring.splice(i,1,[-9.15,-112.2],[-5.65,-95.6],[-4.45,-90]);
  if (ring[2]?.[0]===57.036 && ring[2][1]===-110.227) ring.splice(2,1,[61.9,-101.7],[56.9,-114.62],[44.2,-112.74]);
  road.local = {...road.local,coordinates:[ring,...road.local.coordinates.slice(1)]};
  road.reading += ' Okraje pojízdné plochy u čp. 257 a 240 jsou v modelu doplněny odhadem podle stání na ortofotu z roku 1964. Přesná poloha obruby není známa.';
}
