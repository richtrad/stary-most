# Kulová: mobiliář z původních fotografií

Kulová a ústí do Šmeralova náměstí mají **19 objektů podle sedmi původních snímků Libuše**. Kliknutí na objekt otevře kartu fotografie, na které je vidět. Výběr fotografické scény odděluje 1957–58, nedatovaný pohled dolů Kulovou, přibližně 1968, březen 1969 a přibližně 1900–1910.

Přepínač mění pouze tento mobiliář a vozidla. Budovy a okolní terén jsou kontext z více pramenů, zejména z roku 1964; nejde o kompletní rekonstrukci města ke každému datu.

## Autorství

| Autor geometrie | Počet | Rozsah |
| --- | ---: | --- |
| Anthropic · Claude Opus 5.5, deklarované ID `claude-opus-5-5` | 5 | dvě popelnice, lavička, ochranný sloupek, plakátovací sloup kolem 1900 |
| OpenAI · Codex, rodina GPT-6 | 14 | zábradlí, schodišťová podnož, tři lampy, elektrický sloup a konzola, plakátovací sloup, dvě lavičky, dva dopravní prvky, autobus a užitkové vozidlo |

Přesné backendové ID tohoto běhu Codexu není dostupné. Usazení, příjem Claudeových geometrií, nové čtení pramenů a webovou integraci provedl Codex 11. 11. 2026. Autorství je také u každého jednotlivého objektu v `mobiliar.json` a GeoJSON.

Pět Claudeových GLB vzniklo bezeztrátovým výběrem původních uzlů, bez přetvarování geometrie. Každý obsahuje původní SHA-256 a prefix uzlů. Ve scéně se pouze usazuje k povrchu; geometrie zůstává Claudeova. Příjem se týká jen těchto pěti objektů, nikoli všech domů úkolu `KULOVA_CLAUDE_CLOSURE_20261105_01`.

Souhrnný manifest Claudeovy dávky nesouhlasil s dříve deklarovaným hashem. Oba jednotlivé zdrojové GLB souhlasily; přejímka je proto omezena na jejich samostatně ověřené bajty. Původní rozpracované varianty se nemažou.

## Co fotografie skutečně dokládají

- S01: plakátovací sloup na rohu u čp. 266; přibližná datace 1900–1910.
- S02: elektrické sloupy, malá lampa a ochranný sloupek; na kartě III. 1969.
- S03: popelnice, lavička a zákaz vjezdu; na kartě **1957–58**, opraveno starší neurčité označení „1960s“.
- S11: oboustranné zábradlí a lampa schodiště za školou; na kartě ~1968.
- S16: dlouhé nástěnné svítidlo, elektrická konzola a světlé užitkové vozidlo. Rok a typ vozidla nejsou doložené. Plán potvrdil lampu na **čp. 260**, nikoli 262; protější nároží je čp. 259.
- S27: autobus, střešní nosič, plakátovací sloup, nízké zábradlí, lavičky a označník stanoviště; na kartě **1957–58**.
- S27L zachycuje pokračování stanoviště před čp. 256 směrem ke kostelu. Jsou vidět lavička s dítětem, označník, přerušovaná pole zábradlí a obruba.

Úplná archivní ID, názvy, počty bajtů a SHA-256 jsou v katalogu. Barevné nebo generované odvozeniny se nepoužily jako důkaz původní podoby mobiliáře.

Autobus je interpretován jako **pravděpodobná Škoda 706 RO**. Rozměrovou analogii poskytuje [Technické muzeum v Brně](https://expozicemhd.cz/exponaty/autobusy/skoda-706-ro/); muzejní vůz není identitou vozu na mostecké fotografii. Stávající RTO v jiné městské vrstvě zůstávají samostatné.

## Poloha a nejistota

Před modelováním byly otevřeny situační plány bloků 260–263 a 256–257 a porovnány s původními fotografiemi a publikovanými GIS půdorysy. Plány zde určují sousednost a uliční orientaci, nikoli neznámé metrické rozměry mobiliáře.

Živé API při aktuálním ověření odmítalo TCP spojení. Rozsah hledání a datum použitých místních snapshotů (17. 10. a 5. 11. 2026) uvádí `plan_search.json`. Nedostupnost API neznamená, že další podklady neexistují.

Poloha je odečet z vazeb na fasády, běžně s odhadovanou nejistotou ±1 až ±4 m, u vzdáleného vozidla ±8 m. Výšky, nedoložené boky, barvy a skryté detaily jsou modelové hypotézy (`provisional`, `locked:false`). Barva není určena černobílým snímkem. Nečitelné plakáty, SPZ, linková čísla a loga se nevymýšlejí.

Při opravě 20. listopadu 2026 byly oba pohledy na stanoviště propojeny podle překryvu u čp. 256. Lavička s mužem před čp. 257 a lavička s dítětem blíže ke kostelu stojí na čekacím ostrůvku opěradly k zábradlí. Mezery mezi poli odpovídají viditelným koncům příček. GIS poloha má odhadovanou nejistotu ±4 m. Zaoblení u Kulové je vidět na fotografii, rozsah ostrůvku za jižním okrajem zobrazeného úseku zůstává otevřený. Ostrůvek se zobrazuje s mobiliářem z let 1957–58.

Schodiště je orientační podnož doloženého zábradlí: neznáme přesný výškový profil ani počet stupňů. Nadhled ukazuje úzký koridor podél školy; okolní půdorysy zahrnují i objekty z jiného období.

## Otevření původního snímku

Soukromé archivní skeny nejsou součástí veřejného repozitáře. V panelu **Připojit vlastní archivní snímky** lze vybrat více originálů naráz. Prohlížeč ověří velikost a SHA-256, soubory neodesílá na server. Následné kliknutí na objekt otevře připojený originál. Bez místní kopie karta nabídne evidenci Libuše a přesnou identitu souboru.

Dočasný soukromý náhled může stejné soubory poskytovat pouze na localhostu; tato funkce nepublikuje skeny ani přístupový token.

## Technická podoba

- `mobiliar.json`: jednotlivé objekty, epochy, autoři, zdroje a nejistoty.
- `mobiliar.geojson` obsahuje v EPSG:5514 bodové kotvy, jednotlivé úseky zábradlí a polygon čekacího ostrůvku. Souřadnice stanoviště jsou fotografický odhad.
- `modely.js`: editovatelné procedurální geometrie GPT/Codexu.
- `modely/*.glb`: pět vybraných původních Claudeových geometrií.
- Dosednutí se vypočítává z existujících výškových rovin chodníků. Fasády zůstávají beze změny.
- Ovládání obsahuje volbu epochy, druhu objektu a autora, vypnutí vrstvy, přiblížení jednotlivého prvku a kliknutí na jeho pramen.

Vizuální QA a pracovní originály jsou uchovány odděleně od veřejných souborů na E a F. Technické načtení není historickým schválením; nejistoty zůstávají viditelné.

## Autobusové stanoviště na Šmeralově náměstí

V záběru ulice použijte na řádku **Stání** dvě volby. Rok se týká místní dopravy a čekacího ostrůvku u čp. 257. Ostatní ulice a domy mají vlastní datování.

- [Fotografie z let 1957–58](https://richtrad.github.io/stary-most/mapa/?view=street&street=24&mobiliar=autobus-257) zachycují ostrůvek, zábradlí a vůz s jedněmi skládacími dveřmi na viditelném boku, střešním nosičem a žebříkem. Karty 78-C2 a 78-C1 se překrývají. Znak je podobný označení ČSAD. Určení linkové Škody 706 RO je pravděpodobné. ČSAD odebírala především jednodveřové linkové provedení. Městská verze měla na pravém boku dvoje dveře. [SAD Zvolen, fotografie linkových vozů](https://sadzv.sk/zaujimavosti-zo-sveta-autobusovej-dopravy/skoda-706-ro-car-v-sluzbach-csad-fotogaleria-daniela-gresa/), [Technické muzeum v Brně](https://expozicemhd.cz/exponaty/autobusy/skoda-706-ro/)
- [Ortofoto z roku 1964](https://richtrad.github.io/stary-most/mapa/?view=street&street=112&nalez=brana-24) dokládá světlé stopy dlouhých vozidel. V západní části zůstávají polohy brana-23 až brana-25 beze změny. Půdorys brana-24 překrývá přibližně ze 48 % dřívější odhad ostrůvku. Obě časové vrstvy se proto zobrazují odděleně. Zda ostrůvek do té doby zanikl, posunul se nebo je nepřesné usazení snímků, zůstává otevřené. Okraje pojízdné plochy E01 u čp. 257 a 240 jsou ve 3D doplněny odhadem. Původní GIS zůstává zachován.

### Jak číst nátěry

U staršího vozu je olivová se světle šedou pracovní rekonstrukcí podle vozů ČSAD. Novější modrá s krémovou se prosazovala postupně. Podkladem je také fotogalerie dějin ČSAD na Citybus.cz. Při kontrole 28. prosince 2026 měl tento archiv neplatný certifikát. Zelenokrémové provedení RO popisuje i [pamětník provozu v Žamberku](https://www.k-report.net/diskuse/messages/2484/323073.html#POST4211262). Jde o analogii z jiného města.

[Dvojice na protější straně](https://richtrad.github.io/stary-most/mapa/?view=street&street=112&nalez=brana-01) ukazuje typové modely Škoda 706 RTO s příklady městského a linkového nátěru. Jednotlivé vozy, jejich provedení, dopravce ani linky z ortofota určit nelze. Červenokrémový nátěr se mohl objevit i na voze linkového provedení. [Československý Dopravák](https://www.cs-dopravak.cz/2019-6-6-krtk-vzpomnka-na-koick-autobusy-rto/)

Samotný provoz RTO ve starém Mostě potvrzuje záběr z **I. náměstí**. [Společnost pro veřejnou dopravu](https://www.archiv.spvd.cz/index.php/most-litvinov/autobusy)
