# Test report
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
