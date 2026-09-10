# Spolehlivější propojení obou telefonů

## Co upravím
- Zpevním živou synchronizaci všech společných částí: fotek, vzkazů, pusinek, plánu, přání, profilů a přítomnosti.
- Po návratu do aplikace nebo obnovení internetu automaticky načtu nejnovější stav, aby iOS po uspání nezůstal na starých datech.
- Opravím sledování online/offline stavu a doplním viditelný stav synchronizace v horní části aplikace.
- Při přerušení živého spojení aplikace obnoví data a znovu naváže odběr změn.
- Ověřím výměnu změn mezi dvěma současně otevřenými mobilními relacemi.

## Technické detaily
- Rozšířím centrální realtime hook o stav `connecting / synced / offline / error` a obnovu dotazů při `visibilitychange`, `focus`, `online` a znovupřipojení kanálu.
- Zachovám současnou databázi i sdílený účet; nebudu měnit obsah ani odstraňovat funkce.
- Opravím nesprávně vytvořené posluchače připojení v offline upozornění.
