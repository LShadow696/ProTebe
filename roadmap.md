# Roadmap

## Vybrané bezpečnostní opravy
- [ ] Obnova soukromých dat pouze po novém ověření členství — čeká na souhlas s omezením otevírání offline.
- [x] Upozornění sestavovat z ověřených akcí a přiřadit pouze správným telefonům; ověřeno odmítnutí podvrženého textu a zachování chatu se simulovanými zápisy.
- [x] Ověření členství omezit na vlastní přihlášený účet; skutečné přihlášené volání potvrdilo skrytí jiného člena a všech 62 testů prošlo.

## OpenAI date planner
- [x] Add authenticated OpenAI suggestions from explicit budget, time and interests; real generation verified in the preview.
- [x] Let the user choose and edit a suggestion in the existing Plans form; explicit saving and cancellation verified with simulated writes.
- [x] Check input limits, signed-out rejection, generation failures and saving without changing real shared data; 55 tests passed, desktop/mobile browser scenarios passed with simulated writes.

## Aktuální vylepšení
- [x] Společná alba: vytváření, přejmenování, zařazení fotek, zapojení do synchronizace a offline fronty; ověřeno ve dvou oknech se simulovanými daty bez změny skutečných fotek.
- [x] Chat a fotky: opakování neúspěšného načtení, zvětšený náhled fotky, zachování pozice při čtení starších zpráv a tlačítko pro nové zprávy; ověřeno mobilním scénářem simulovaného výpadku.

## Kontrola spolehlivosti (11. 12. 2026)

- [x] Přihlášení prošlo v náhledu i na pwnz.shop; vzkazy, reakce, odpovědi, fotky a Přání ověřeny ve dvou přihlášených oknech; dočasná testovací data uklizena.
- [x] Opravena obnova odkazů na fotky, načtení nejnovějších vzkazů a opakované potvrzování přečtení; tři regresní testy prošly.
- [x] Opraveno přiřazení upozornění při změně držitele telefonu; ověřeno se simulovaným přihlášením k upozorněním a kontrolou chyb.
- [x] Ověřena Přání, zachování čtyř vlastních seznamů kostek, přepínání vzhledu a místní simulovaná odezva; žádná funkce ani vlastní texty neodebrány.
- [x] Opraveno a ve dvou oknech ověřeno ukončení pulzování srdíčka při přerušeném spojení.
- [x] Uživatel potvrdil zachování pouze Přání; kalendář nevracet.
- [ ] Doručení upozornění a odezva na dvou fyzických telefonech — vyžaduje uživatelovy telefony.

- [x] Trvalá offline fronta pro vzkazy, fotky, reakce, přání, sliby, plány, náladu a otázku dne; ověřeno uložení, restart a automatické odeslání po reconnectu bez vytvoření skutečných testovacích dat.
- [x] Diskrétní oznámení pro každý telefon, ochrana proti duplicitám, vypršení neaktuálních zpráv a potvrzení posledního doručení; 26 testů a mobilní kontrola přepínače prošly.
- [ ] Ověřit diskrétní zobrazení a doručení na iPhone 14 Pro a iPhone 11 Pro po zveřejnění — vyžaduje oba fyzické telefony.

## Hotovo (audit 19. 9. 2026)

- [x] Zámek aplikace společným kódem, volba „kdo drží telefon".
- [x] Počítadlo vztahu s milníky.
- [x] Momenty: fotky z galerie i fotoaparátu, oblíbené, mazání, popisek, místo.
- [x] AI pomoc u fotek — popisek a odhad místa.
- [x] Vzkazy: text, fotky, odpovědi, reakce, přečteno, odznak nepřečtených.
- [x] Přání: samostatný sdílený seznam s detailem, splněno a mazáním.
- [x] Pusinky, objetí a šťouchnutí naživo + kdo je online.
- [x] Upozornění na telefon i při zavřené aplikaci (připomínky událostí).
- [x] Synchronizace mezi telefony v reálném čase, offline režim a obnova dat.
- [x] Vlastní ikona, přidání na plochu, Google Search Console, mapa stránek.

## Úklid a doplnění (19. 9. 2026)

- [x] Nahrávání profilové fotky jen na jednom místě (My dva) — ze Nastavení odebráno.
- [x] Zapínání upozornění jen jedním přepínačem v My dva (odebrán druhý, zavádějící).
- [x] Sjednocena příprava fotek do jedné společné funkce.
- [x] Doplněno pole „detail" u přání (dosud šlo vyplnit jen přes AI asistenta).
- [x] U událostí se zobrazuje druh záznamu a rozumí i záznamům od AI asistenta.
- [x] Chyby při ukládání oblíbených, mazání a popisků fotek se teď zobrazí.
- [x] Když se nepodaří načíst data, ukáže se hlášení s tlačítkem „Zkusit znovu".

- [x] Stará nepoužívaná tabulka vzkazů i s testovacím záznamem smazána.
- [x] Zveřejněna aktuální verze.

## Zbývá

- [x] Jemnější typografie a barevné přelivy; nové srdíčko s efekty hned pod počítadlem; ověřeno podržení, oba vzhledy a omezení animací.

- [x] Přepínání vzhledu, jemné animované přelivy a sjednocení písma i ovládání; ověřeno přepínání, zapamatování, automatický vzhled a omezení animací.

- [x] Vylepšena přehlednost nálad, počet nepřečtených a stabilní ovládání vzkazů i při chybě.
- [x] Jemné rozlišené vibrace, ochrana před opakováním a místní přepínače vibrací i zvuků.
- [x] Přístupné Nastavení, potvrzení uložení a zachování neodeslaného vzkazu.
- [ ] Na obou telefonech znovu zapnout upozornění v My dva (staré přihlášení k upozorněním už neplatí).

## Mobilní úpravy (21. 9. 2026)

- [x] Odstraněn Deník a kalendář; zachována samostatná Přání.
- [x] Větší dotykové plochy a kompaktní spodní nabídka pro ovládání jednou rukou.
- [x] Bezpečné okraje pro iPhone, stabilní výška obrazovky a formuláře bez automatického přiblížení.
- [x] Ověřeny všechny hlavní obrazovky na mobilní šířce a formulář Přání při psaní.
- [x] Vzkazy se posouvají uvnitř konverzace a při otevření neposunou celou stránku.

## Prosinec 2026 – oprávnění, sliby, plány
- [x] Viditelnost (sdílené / odhalit později / jen pro mě) u přání, slibů a plánů
- [x] Mazat smí jen autor
- [x] Upozornění podle typu pro každého partnera
- [x] Sliby a kupóny, plány s připomínkami, živá karta na Domů
- [x] Kostky: vlastní seznamy a ukládání výsledku do plánu
- [ ] Ověřit doručení připomínek plánů na skutečných telefonech
