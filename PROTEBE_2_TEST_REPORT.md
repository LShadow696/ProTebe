# Test report
## F1
- Michaela nemůže vložit záznam jménem Františka – odmítnuto serverem.
- Soukromé přání Michaely František nevidí ani nesmaže; Michaela smaže.
- Nepřihlášený nevidí žádná přání.
## F2
- Automatické testy pokrývají pořadí offline změn, opakování po výpadku, odmítnutí chybného zařazení trvalých chyb, viditelnost, připomínky a načítání vzkazů.
- Playwright ověřil reálný scénář: přání vytvořené offline se zapsalo do IndexedDB, přežilo restart aplikace a po reconnectu bylo odesláno se zachovaným obsahem; testovací požadavek byl nahrazen, takže nevznikla žádná skutečná testovací položka.
- Čekající vzkazy, fotky, přání, sliby, plány, reakce, nálada a odpovědi se ukládají do IndexedDB v telefonu.
