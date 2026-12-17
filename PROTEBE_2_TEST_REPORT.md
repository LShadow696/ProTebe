# Test report
## Alba, chat a fotky – 17. 12. 2026
- 49 automatických testů: validace názvu alba, kombinace filtrů, zachování původních momentů, pravidlo posouvání chatu a dřívější regresní testy včetně ochrany veřejného kódu.
- Dvě přihlášená okna, mobilní 393 × 852 a desktop 1280 × 1800: vytvoření a přejmenování alba, zařazení fotky, odebrání zařazení bez smazání a stejné údaje po obnovení druhého okna. Všechny čtené a zapisované testovací momenty/alba byly simulované; skutečná data se neměnila.
- Offline vytvoření alba, zápis do fronty a automatické odeslání po připojení ověřeny s nahrazenými síťovými zápisy.
- Simulovaný výpadek fotek: detail v Momentech i chat nabídly opakování a obrázek se po obnovení načetl. Zvětšení fotky, Escape a obnova zaměření ověřeny.
- Příchozí zpráva při čtení nahoře zachovala pozici; tlačítko nových zpráv vedlo na konec. Žádné chyby stránky ani vodorovný přesah na 393 px.
- Skutečné doručení synchronizace alb mezi fyzickými telefony a chování na iPhonech po zveřejnění zatím neověřeno.
## F1
- Michaela nemůže vložit záznam jménem Františka – odmítnuto serverem.
- Soukromé přání Michaely František nevidí ani nesmaže; Michaela smaže.
- Nepřihlášený nevidí žádná přání.
## F2
- Automatické testy pokrývají pořadí offline změn, opakování po výpadku, odmítnutí chybného zařazení trvalých chyb, viditelnost, připomínky a načítání vzkazů.
- Playwright ověřil reálný scénář: přání vytvořené offline se zapsalo do IndexedDB, přežilo restart aplikace a po reconnectu bylo odesláno se zachovaným obsahem; testovací požadavek byl nahrazen, takže nevznikla žádná skutečná testovací položka.
- Čekající vzkazy, fotky, přání, sliby, plány, reakce, nálada a odpovědi se ukládají do IndexedDB v telefonu.

## F3
- Diskrétní zařízení obdrží pouze neutrální titulek a text; původní soukromý obsah v datové části není.
- Běžné zařízení zůstává beze změny a offline změna má stabilní označení proti duplicitě.
- Testováno opakování po dočasné chybě služby, odstranění neplatného přihlášení a hodnoty vypršení pro jednotlivé typy upozornění.
- Playwright ověřil v mobilním náhledu zapnutí a vypnutí diskrétního režimu včetně uložení obou hodnot; požadavky na přihlášení telefonu byly nahrazené, bez skutečných testovacích dat a push zpráv.
- Celkem 26 automatických testů prošlo. Skutečné doručení a zobrazení na iPhone 14 Pro a iPhone 11 Pro zůstává k ověření po zveřejnění.
