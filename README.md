# Sight words s obrázky

Webová aplikace pro prvňáčky na procvičování anglických *sight words*, tedy krátkých častých slov,
která se dítě učí poznat na první pohled. Ke každému slovu patří obrázek, ukázková věta a krátký tip.
Ovládání je česky i anglicky. Aplikace jde nainstalovat na plochu telefonu a funguje i bez internetu.

Vznikla pro spolužáky z jedné třídy. Sady slov proto odpovídají tomu, kdy se slova probírala ve škole.

## Co aplikace umí

Vzhled je ve stylu iPhonu (iOS), ve světlém i tmavém režimu. Dole je tlačítko **Začít** a přepínač
**Hrát / Karty**.

- **Hrát (hlavní obrazovka):** shora výběr hry (tři barevné dlaždice), pak sady slov (kapsle,
  pod nimi slova, která budou ve hře) a nastavení: počet slov na kolo, obrázek hned, zvuky.
- **Karty:** mřížka všech slov z vybraných sad. Po klepnutí na kartu zařízení slovo přečte nahlas.
- **Tři hry:**
  1. **Čtení s rodičem:** dítě čte slovo a dospělý označí „Umí“ nebo „Ještě ne“. Obrázek se ukáže
     hned, nebo až po klepnutí (volba „Obrázek ukázat hned“).
  2. **Najdi slovo:** zařízení slovo řekne a dítě ho najde mezi třemi. Když zařízení neumí mluvit
     nebo je zapnutý obrázek, hledá se slovo k obrázku. Dítě to zvládne samo.
  3. **Pexeso:** hledají se dvojice slovo + obrázek, nejvýš 6 dvojic. Hrát může 1 až 4 hráči
     (nastavení „Hráči“, ukáže se jen u pexesa). Při 2 a více hráčích se pod tím objeví políčka
     na jména; prázdné políčko = „Hráč 1“ atd. Kdo najde dvojici, hraje znovu, jinak je na tahu
     další. Nahoře je tabulka skóre se zvýrazněným hráčem na tahu a při každé
     změně hráče se na chvíli ukáže velké oznámení „Na tahu: Hráč 2“ v jeho barvě. Na konci se
     vyhlásí vítěz nebo remíza. Nastavení „Ukázat karty na“ (1–4 s, výchozí 1 s) určuje, jak dlouho
     zůstanou otočené karty, které k sobě nepatří; menší děti potřebují víc času. Každá otočená karta
     se slovem se přečte nahlas.
     **Proti robotovi:** v nastavení „Hráči“ je tlačítko s robotem. Dítě pak hraje proti robotovi,
     který tahá sám (dítě mezitím nemůže klepat). Robot má 4 úrovně (posuvník; kartičky pod ním ukazují, kolik si pamatuje) podle toho, kolik si pamatuje
     z otočených karet (svých i dítěte): Lehký 1 z 5, Střední 1 ze 4, Pokročilý 1 ze 3, Nejlepší 2 ze 3.
     Zná-li obě karty dvojice, otočí je; jinak otočí kartu, kterou nezná, a pokud k ní zná pár,
     otočí ho. Hvězdičky: výhra 3, remíza 2, prohra 1. Jméno se zadává jen pro dítě.
     **Šílený robot (pro rodiče):** pod posuvníkem robota je nenápadný odkaz „🔒 Pro rodiče“. Po správné
     odpovědi na příklad z násobilky (např. 8 × 3) se odemkne 5. úroveň **Šílený**, který si pamatuje každou
     otočenou kartu, takže porazit se dá jen se štěstím. Odemčení se uloží (`sw_opt.insane`) a stejným
     odkazem („Skrýt šíleného robota“) jde zase schovat. Výhra nad Šíleným dává kód pokladu stejně jako
     nad Nejlepším.
- **Překvapení (nic se nepočítá ani nehodnotí):**
  - **Zlatá dvojice v pexesu:** zhruba v každé dvacáté hře je jedna dvojice zlatá. Pozná se až po
    otočení (rub je obyčejný). Kdo ji najde, uvidí zlaté konfety a „Zlatá karta!“.
  - **Včelka na konci kola:** po klepnutí pokaždé udělá něco jiného (otočka, poskok, bzučení, salto)
    nebo řekne a v bublině ukáže slovo z právě dohraného kola.
  - **Schovaný robot se slovem dne:** asi při každém druhém otevření aplikace vykoukne zpoza nadpisu
    „Hra“ nebo „Nastavení“. Po klepnutí ukáže slovo dne (celý den stejné, vybrané z vybraných sad),
    jeho obrázek a vtipnou anglickou větu a přečte je. Vtipy jsou v `WOTD_JOKES`; slovo bez vtipu použije
    svou ukázkovou větu.
  - **Sezóny:** Vánoce (1. 12.–6. 1.) sníh místo konfet a čepice včelce i robotovi; Halloween
    (25. 10.–2. 11.) netopýři a dýně, čarodějnický klobouk; jaro (20. 3.–31. 5.) motýli a kytičky,
    věneček; léto (15. 6.–31. 8.) sluneční brýle. Funkce `season()`.
  - V testech (`?test`) se překvapení zapínají jen parametry `?gold`, `?robot` a `?season=xmas|spring|halloween|summer|none`.
- **Vyslovování slov:** nastavení „Vyslovovat slova“ (výchozí zapnuté). Když se vypne, aplikace
  slova nečte nahlas nikde a „Najdi slovo“ se hraje podle obrázku. Hodí se, když už dítě slova umí.
- **Slovní sudoku** (4. hra): každé slovo jednou v každém řádku, sloupci a čtverci. Slova se berou
  z vybraných sad, mřížka 4 × 4 nebo 6 × 6 (nastavení „Mřížka“, jen u sudoku). Dítě klepne na slovo
  a pak na políčko, nebo slovo přetáhne. Špatné slovo se nepoloží, políčko se zatřese a rozsvítí se
  slovo, se kterým se tluče. Žárovka ukáže správné políčko, tlačítko s tvary zapne/vypne barvy
  a tvary (pomoc pro nečtenáře). Kolo má 5 sudoku, každé má víc prázdných políček. Generátor vždy
  vytvoří sudoku s jediným řešením. Podle návrhu „Word Sudoku“.
- **Hodnocení:** na konci kola se ukáže výsledek a dítě dostane hvězdičky. K tomu se objeví konfety
  a včelka. Zvuky se tvoří přímo v prohlížeči a ve výchozím stavu jsou vypnuté.
- **K opakování:** slova, ve kterých dítě chybovalo, se přidají do zvláštní sady „K opakování“.
  Ze sady zmizí, jakmile je dítě přečte správně.

## Soubory

| Soubor | K čemu je |
|---|---|
| `index.html` | Celá aplikace v jednom souboru: HTML, CSS, JavaScript i obrázky (SVG přímo v kódu). Nic se nesestavuje. |
| `worker.js` | Serverová část na Cloudflare: anonymní počítadlo (`/api/e`) a data pro přehled (`/api/stats`). Ostatní adresy obsluhuje Cloudflare přímo jako statické soubory. Na web se jako soubor nenahrává. |
| `stats.html` | Přehled hraní pro správce na adrese `/stats` (chráněný heslem). |
| `sw.js` | Service worker pro offline režim. Když je připojení, načte nejnovější verzi, jinak uloženou kopii. Ukládá si i písmo Andika z Google Fonts. |
| `manifest.webmanifest` | Název, barvy a ikony pro instalaci na plochu (PWA). |
| `icon-*.png`, `apple-touch-icon.png` | Ikony aplikace. |
| `_headers` | Hlavičky pro Cloudflare: `index.html` a `sw.js` se necachují, takže se nová verze projeví hned. |
| `tests/` | Automatické testy (Playwright) a ruční kontrolní seznam. Vlastní `package.json` je schválně ve složce `tests/`, ne v kořeni, aby ho Cloudflare při nasazení neinstaloval. |
| `.github/workflows/test.yml` | Spouští testy na GitHubu po každém pushi. |
| `wrangler.jsonc` | Nastavení nasazení na Cloudflare Workers (web = statické soubory z kořene repa). |
| `.assetsignore` | Co se na web nenahrává: testy, README, nastavení. |

## Jak je `index.html` uspořádaný

Kód je rozdělený komentáři `// ---------- … ----------`. Hlavní části:

| Část | Kde zhruba | Co obsahuje |
|---|---|---|
| CSS | začátek souboru | Barvy jako proměnné v `:root` včetně tmavého režimu, písmo Andika. Na začátku je krátký popis designu. |
| `words` | ř. ~352 (jeden velmi dlouhý řádek) | Seznam všech slov s obrázky. |
| `GROUPS` | hned pod `words` | Sady slov a kdy se probíraly. |
| `store`, `save()` | pod `GROUPS` | Ukládání do `localStorage`. |
| `I18N` | sekce *jazyk / language* | Všechny texty rozhraní anglicky (`en`) a česky (`cs`), včetně českého skloňování (`plural`, `pDvojic`, `pTahu`). |
| nastavení, hvězdičky, zvuky, výslovnost, efekty | další sekce | Výběr sad, počítání hvězdiček, tóny přes Web Audio, předčítání přes `speechSynthesis` (americká angličtina, zpomaleně), konfety a včelka. |
| přepínání obrazovek | `enterStage`, `exitPlay` | Hra se zobrazuje přes celou obrazovku (`stRead`, `stFind`, `stMemo`, `stDone`). |
| hry | sekce *1) čtení s rodičem*, *2) najdi slovo*, *3) pexeso* | Logika jednotlivých her. |
| záchranná síť | první `<script>` | Když aplikace při spuštění spadne, ukáže hlášku a tlačítko „Začít znovu“, které smaže uložená data. |

### Co se ukládá v zařízení

Všechno zůstává jen v prohlížeči daného zařízení (`localStorage`). Žádný server ani účty nejsou.
Při načtení se každá hodnota kontroluje a když nemá očekávaný tvar (stará verze, poškozená data),
použije se výchozí. Když měníš, co se ukládá, počítej s tím, že rodiče mají v telefonu data ze
staré verze.

| Klíč | Obsah |
|---|---|
| `sw_sel` | vybrané sady |
| `sw_n` | počet slov na kolo |
| `sw_miss` | slova k opakování |
| `sw_opt` | nastavení: zvolená hra, obrázek hned, zvukové efekty, vyslovování slov, počet a jména hráčů, doba otočení karet v pexesu, hra proti robotovi a jeho úroveň (`bot`, `robot`, odemčený šílený robot `insane`), velikost sudoku, barvy a tvary v sudoku |
| `sw_stars` | počet nasbíraných hvězdiček |
| `sw_lang` | jazyk rozhraní (`en` / `cs`) |
| `sw_pid` | anonymní náhodné id zařízení (posílá se do počítadla, v aplikaci se neukazuje) |
| `sw_wins` | kódy pokladu za poraženého robota na úrovni Nejlepší (posledních 10) |

## Jak přidat nová slova

To bude nejčastější úprava (každý týden přibývá nová sada).

1. **Přidat slovo do `words`.** Každé slovo je objekt s pěti poli:

   ```js
   {
     "w":  "go",                               // samotné slovo (rozlišují se velká písmena: "a" a "A" jsou dvě karty)
     "s":  "Go!",                              // ukázková věta k obrázku
     "t":  "go = jít, jet. Zelená – jedeme!",  // tip v češtině
     "te": "go – to move or start. Green light: go!", // tip v angličtině (když chybí, použije se český)
     "svg": "<svg viewBox='0 0 200 160' xmlns='http://www.w3.org/2000/svg'>…</svg>"
   }
   ```

   Obrázek je SVG o rozměru `200 × 160`. Pro jednotný vzhled je dobré vzít jako vzor obrázek
   existujícího slova: světlé pozadí se zaoblenými rohy a tmavé obrysy `#2B2B2B`. V SVG používejte
   jednoduché uvozovky, protože celé SVG je uvnitř JSON řetězce v dvojitých uvozovkách. Duplicitní
   `id` uvnitř SVG nevadí, aplikace je při vykreslení přejmenuje (`fixSvg`).

   Nepovinně můžete přidat vtipnou větu pro robota se slovem dne do `WOTD_JOKES`.

2. **Zařadit slovo do sady v `GROUPS`.** Buď do existující sady, nebo do nové:

   ```js
   {id:'s7', n:7, when:{en:'30 Nov – 4 Dec', cs:'30. 11. – 4. 12.'}, words:['go','in']},
   ```

   - `id` musí být unikátní (`s1`, `s2`, …).
   - `n` je číslo sady, zobrazí se jako „7. sada“ / „Set 7“.
   - `when` říká, kdy se slova probírala (česky i anglicky).
   - Sada s `next:true` místo `n` se zobrazí jako „Příští týden“.
   - Sada s `test:true` se zobrazí jako „Test“: slova na blížící se test ve škole (slova se mohou
     opakovat z jiných sad). Po testu ji smažte. Až se slova probírají, změňte ji
     na běžnou sadu s číslem a případně přidejte novou sadu `next:true`.

3. **Výchozí výběr (nepovinné).** Noví uživatelé mají předvybrané sady z řádku
   `let sel = new Set(store.get('sw_sel', [...]))`. Kdo už aplikaci používá, má svůj výběr uložený
   a novou sadu si zaškrtne sám.

Slovo uvedené v `GROUPS`, které v `words` chybí, se tiše přeskočí.

## Další úpravy

- **Texty rozhraní:** v objektu `I18N`. Každý klíč musí být v `en` i `cs`.
- **Barvy:** proměnné v `:root` na začátku CSS. Tmavý režim je definovaný dvakrát: jednou podle
  systému (`prefers-color-scheme`) a jednou pro `data-theme="dark"`.
- **Offline cache:** při větší změně souborů, které ukládá `sw.js` (`CORE`), je dobré zvýšit verzi
  `CACHE = 'sight-words-v1'`. Staré cache se tím smažou. `index.html` se díky strategii
  „nejdřív síť“ aktualizuje i bez toho.

## Počítadlo hraní a poklad za robota

Aplikace posílá do vlastního anonymního počítadla tři druhy událostí: otevření aplikace, začátek hry
a konec kola. U hry posílá, o kterou jde, na konci počet hvězdiček a u pexesa počet hráčů, úroveň robota
a výsledek proti robotovi. Ke každé události patří anonymní id zařízení a id spuštění aplikace (session).
**Neposílají se jména hráčů, slova, IP adresy ani nic dalšího.** Počítá se jen na ostré adrese
`sight-words.krpata66.workers.dev`; zkušební verze a testy nic neposílají (testy jen s `?track`).

- **V aplikaci uživatel žádné výsledky počítadla nevidí** (žádný kód hráče, žebříček ani skóre).
  Jediná výjimka je **poklad**: kdo porazí robota v pexesu na úrovni Nejlepší, uvidí na konci
  „tajný kód pokladu“ (např. `ROBOT-7K3QX`) s prosbou, aby ho rodiče poslali autorovi. Posledních 10 kódů
  zůstane v zařízení v Nastavení (`sw_wins`). Stejný kód se uloží do počítadla spolu s datem, časem
  a hrubým typem zařízení (iPhone / iPad / Android / počítač), takže kód nejde vymyslet a vítěze jde ověřit.
  Žádný fingerprint zařízení se neukládá.
- **Přehled** je na adrese `/stats` (soubor `stats.html`) a vidí ho jen správce s heslem: vítězové nad
  robotem Nejlepší za celou dobu, počet zařízení, otevření, dohraných kol, průměr hvězdiček na kolo
  a na session, nejaktivnější zařízení týdne (anonymní označení jako `LIŠKA-472`, odvozené z id; v aplikaci
  se neukazuje), hry a kola po dnech. Týdny jsou od pondělí do neděle podle českého času.
- Data ukládá `worker.js` do databáze **Cloudflare D1** `sight-words-stats` (tabulka `ev`, vytvoří se sama).
  Z jednoho zařízení se za den uloží nejvýš 500 událostí.

### Nastavení v Cloudflare (jednorázově)

1. **Databáze:** Cloudflare → *Storage & Databases* → *D1* → *Create database*, název
   `sight-words-stats`. Její *Database ID* je ve `wrangler.jsonc`.
2. **Heslo k přehledu:** *Workers & Pages* → `sight-words` → *Settings* → *Variables and Secrets* →
   *Add*, typ **Secret**, název `STATS_KEY`, hodnota = heslo. Bez něj přehled ukáže, že heslo chybí.

## Návštěvnost

Na konci `index.html` je skript **Cloudflare Web Analytics**. Počítá zobrazení stránky a návštěvy,
nepoužívá cookies a nesleduje jednotlivé lidi. Výsledky jsou v Cloudflare dashboardu v části
*Web Analytics* u webu `sight-words.krpata66.workers.dev`. Token ve skriptu není tajný. Automatické
testy požadavky na Cloudflare Web Analytics blokují, aby se nezapočítávaly.

## Testy

Po každém pushi se na GitHubu spustí automatické testy (záložka *Actions*, u commitu a v pull
requestu se ukáže zelená fajfka nebo červený křížek). Testy běží v Chromiu na velikosti počítače
i telefonu a kontrolují:

- **data:** každé slovo ze sad existuje, má větu, tipy a platné SVG, je v nějaké sadě; české
  a anglické texty mají stejné klíče,
- **všechny tři hry** jdou dohrát do konce a připíšou se hvězdičky,
- **„K opakování“:** chybné slovo se uloží, i po načtení stránky, a po správné odpovědi zmizí,
- **jazyk** se přepne a zůstane,
- **poškozená uložená data** aplikaci neshodí a záchranná síť funguje,
- na stránce nejsou **chyby JavaScriptu** a nepřetéká do strany,
- **počítadlo:** aplikace posílá jen povolené anonymní údaje a jen s `?track`; serverová část
  (`tests/worker.spec.js`) ukládá události a správně počítá přehled (místo D1 je SQLite v paměti).

Testy čtou stav hry přes `window.swTest`, který existuje jen s `?test` v adrese.

Spuštění na počítači (potřeba Node.js a Python 3):

```sh
cd tests
npm ci
npx playwright install chromium   # jen poprvé
npx playwright test
```

Hlas, zvuky a skutečné telefony testy nepokryjí. Na to je krátký
[ruční kontrolní seznam](tests/RUCNI-KONTROLA.md).

## Spuštění na počítači

Stačí libovolný statický server ve složce projektu, například:

```sh
python3 -m http.server 8000
```

Pak otevřete <http://localhost:8000>. Soubor otevřený přímo z disku (`file://`) funguje taky, ale
bez service workeru, takže offline režim ani instalace nepůjdou vyzkoušet.

## Nasazení

Cloudflare Workers (Workers Builds napojené na GitHub), Worker `sight-words`:

- produkční větev `main`: každý push se nasadí automaticky,
- ostatní větve: nahraje se zkušební verze (preview),
- nastavení je v `wrangler.jsonc`, nic se nesestavuje, na web jdou soubory z kořene repa kromě
  toho, co je v `.assetsignore`.

Výsledek nasazení je vidět u commitu a v pull requestu jako kontrola „Workers Builds: sight-words“.

## Jak vydávat změny

1. Změna se udělá ve vlastní větvi, ne přímo v `main`.
2. Cloudflare pro každou větev automaticky nahraje **zkušební verzi** (preview) na vlastní
   adrese. Odkaz je u kontroly „Workers Builds“ v pull requestu.
3. Počkat na zelenou fajfku testů a projít [ruční kontrolu](tests/RUCNI-KONTROLA.md) na
   zkušební adrese v telefonu.
4. Sloučit pull request do `main`. Tím se změna dostane k rodičům.
