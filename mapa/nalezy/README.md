# Nálezy v ortofotu a dobových snímcích Mostu

Vydání z 19. prosince 2026 přidává do 3D atlasu 283 záznamů. Zákres a schematické modely zpracoval OpenAI · Codex. Autoři a původ obrazových podkladů jsou uvedeni u jednotlivých pramenů. Soubor zachycuje různé roky. Například tržiště na II. náměstí vychází z fotografie z roku 1975, zatímco tramvaj u Fučíkových sadů vychází z pohledu kolem roku 1950.

## Použití v atlasu

V nabídce **Nálezy z fotografií** lze vybrat místo a předmět. Tlačítko **Pramen** zobrazí výřez ortofota nebo dobovou fotografii. Žlutý zákres lze vypnout. U společného záběru umožňuje rozbalovací seznam přejít na další detail. Kliknutí na objekt ve scéně otevře stejný pramen. Jednotlivé koruny se řídí také nastavením ve skupině **Stromy** a vozidla mají společný seznam v části **Dobová vozidla**.

- [I. náměstí](https://richtrad.github.io/stary-most/mapa/?view=street&street=110&nalez=mir)
- [Skútr u tržiště](https://richtrad.github.io/stary-most/mapa/?view=street&street=111&nalez=trh-02)
- [Šmeralovo náměstí](https://richtrad.github.io/stary-most/mapa/?view=street&street=112&nalez=brana)
- [Výsadba na východě](https://richtrad.github.io/stary-most/mapa/?view=street&street=118&nalez=N64-P04)

V nabídce **Prohlédnout ortofoto 1964** je mřížka osmi řad a pěti sloupců. Ve 22 polích je celkem 181 nových zákresů přímo z leteckého snímku. Kliknutím na zákres nebo výběrem ze seznamu otevřete zvětšený výřez. Tlačítko **Přiblížit v mapě** vrátí pohled ke stejnému objektu ve 3D. Číslo v poli udává počet přírůstků z této dávky.

## Co bylo možné rozlišit

| Podklad | Přírůstek | Význam |
| --- | ---: | --- |
| Městské ortofoto 1964 | 161 | Pravděpodobné středy jednotlivých korun. Stín a koruna mohou splývat. |
| Městské ortofoto 1964 | 15 | Tři souvislé porosty, čtyři sady a osm zahradních či upravených ploch. |
| Fotografie a ortofoto | 107 | Schematické objekty ve 12 lokalitách. Pět objektů má přímý odkaz na letecký podklad. |

U jednotlivých korun stoupl počet z 300 na 461. Sedm nových obrysů porostů a sadů obsahuje 2 196 ilustračních korun. Do inventury jednotlivých stromů nevstupují. Mimo ni jsou také jednotlivé stromy a řady zachycené pouze z ulice. Některé mohou být na snímcích z různých let totožné.

Inventura vychází ze 40 polí městského ortofota o straně 600 metrů, celkem 14,4 km². Každý výřez má 1 440 × 1 440 pixelů. Hustota exportu neurčuje přesnost měření ani rozlišení původního negativu. Rozsah prohlídky nezaručuje úplnost nálezů. Obrysy ploch pro scénu jsou místy zkrácené podle průběhu zástavby a cest. Ulice je orientační vazba podle blízkosti. Zejména v krajině může být vzdálená.

V 46 fotografiích a dvou kresbách je 121 označených pozorování. Pro prostorové objekty se podařilo použít 54 pozorování z 23 fotografií. Jeden záběr může dokládat celou řadu předmětů a více záběrů stejný předmět. Ostatní pozorování jsou dostupná v nabídce snímků, včetně duplicit, kreseb a detailů s nejasnou polohou. Poloha fotoaparátu se do mapy nepřenáší jako poloha předmětu. U šesti archivních snímků je veřejně k dispozici jen popis. Ostatní obrazy se načítají z městského GIS.

Přesné rozestupy, výšky, typy vozidel, výtvarné zjednodušení a barvy jsou odhady. Totéž platí pro podobu dočasného vybavení trhu. Obrázek autobusu typu 706 RTO vyjadřuje možnou podobu vozidla. Jeho typ nelze určit ze světlé siluety na leteckém snímku. U čp. 400 je rozpor v identifikaci parcely popsán přímo v kartě stromu.

## Data pro další práci

Soubor [gis-5514.geojson](gis-5514.geojson) používá projektované souřadnice S-JTSK / Krovak East North v metrech, EPSG 5514. V GIS při importu zvolte tento souřadnicový systém. Pro webovou mapu ve WGS 84 je třeba data nejprve transformovat. Orientační půdorys drobných objektů je v poli `modelFootprint5514`. Všechny položky jsou pracovní a mají `status=provisional`.

Soubor [nalezy.json](nalezy.json) obsahuje lokální souřadnice scény, seznam pramenů, zákresy, původní obrysy a vazby. Identifikátor `id` odpovídá položce v GeoJSON. Z `refs` lze přes `notes` a `source` přejít na `sources`. U stromů vede na podklad klíč `view`, u ostatních leteckých odečtů `tile`. Ověřovací otisk SHA-256 se vztahuje ke konkrétnímu prohlédnutému souboru. Nový export z městského GIS se může lišit. Žádné původní snímky nejsou součástí tohoto adresáře ve veřejném atlasu.
