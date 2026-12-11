# Changelog
## F1 – 11. 12. 2026
- Vlastní účty František a Michaela, výběr „Kdo jsi?" na přihlášení, přepínač držitele skryt u vlastního účtu.
- Serverová pravidla: autor nových záznamů, mazání jen autorem, skrytá přání/sliby/plány.
## F2 – 11. 12. 2026
- Trvalá offline fronta v IndexedDB pro vzkazy, fotky, reakce, přečtení, přání, sliby, plány, náladu, otázku dne a nastavení upozornění.
- Fotky čekají v telefonu včetně obrazových dat a zůstávají viditelné před nahráním; čekající změny přežijí zavření aplikace.
- Automatické odeslání po reconnectu, stav synchronizace a ruční opakování; push partnerovi se posílá až po uložení změny.
- Ověřeno 17 automatickými testy a prohlížečovým scénářem offline → restart → reconnect bez skutečných testovacích dat.
