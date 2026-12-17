# Changelog
## Alba a spolehlivost chatu – 17. 12. 2026
- Společná alba v Momentech: vytváření a přejmenování, filtr všech fotek / bez alba / vybrané album, zařazení v detailu fotky a při nahrávání.
- Zařazení není mazání; původní fotky a oprávnění jejich autora zůstávají zachované. Alba využívají stávající synchronizaci a trvalou offline frontu.
- Po výpadku načítání lze fotku znovu načíst v detailu i v chatu místo nekonečného indikátoru.
- Fotku ve vzkazu lze zvětšit v přístupném okně; Escape jej zavře a vrátí ovládání na původní tlačítko.
- Nová zpráva neposune chat při čtení starších vzkazů; tlačítko nových zpráv vede na konec konverzace.
## F1 – 11. 12. 2026
- Vlastní účty František a Michaela, výběr „Kdo jsi?" na přihlášení, přepínač držitele skryt u vlastního účtu.
- Serverová pravidla: autor nových záznamů, mazání jen autorem, skrytá přání/sliby/plány.
## F2 – 11. 12. 2026
- Trvalá offline fronta v IndexedDB pro vzkazy, fotky, reakce, přečtení, přání, sliby, plány, náladu, otázku dne a nastavení upozornění.
- Fotky čekají v telefonu včetně obrazových dat a zůstávají viditelné před nahráním; čekající změny přežijí zavření aplikace.
- Automatické odeslání po reconnectu, stav synchronizace a ruční opakování; push partnerovi se posílá až po uložení změny.
- Ověřeno 17 automatickými testy a prohlížečovým scénářem offline → restart → reconnect bez skutečných testovacích dat.

## F3 – 11. 12. 2026
- Diskrétní oznámení pro každý telefon zvlášť: na zamčené obrazovce jen neutrální text bez názvu a obsahu.
- Krátkodobá upozornění vyprší po pěti minutách, vzkazy a další novinky po šesti hodinách a připomínky plánů po třech hodinách.
- Připomínky a opakované odeslání offline změny mají jedinečné označení, takže se stejné upozornění nezobrazí dvakrát.
- Dočasné selhání služby se opakuje jednou; neplatná přihlášení telefonu se odstraní a neodeslané připomínky se neoznačí jako hotové.
- Kontrola stavu ukazuje čas posledního potvrzeného doručení pro aktuální telefon.
- Ověřeno 26 automatickými testy a mobilním scénářem zapnutí i vypnutí diskrétního režimu bez skutečného upozornění.
