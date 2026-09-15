# Deník a přehled výročí

## Cíl
Rozšířit stávající záložku **Plán** na společný **Deník**, který zachová kalendář i přání a přidá přehled vztahu a chronologickou historii páru.

## Co přibude
- Horní přehled s datem začátku vztahu, dobou spolu, nejbližším výročím a odpočtem.
- Souhrn společných aktivit: momenty, vzkazy, reakce, události a pusinky.
- Chronologická osa, která spojí:
  - události a připomínky,
  - fotografie a jejich popisky/místa,
  - vzkazy včetně odpovědí a reakcí,
  - poslané pusinky,
  - výroční milníky od začátku vztahu.
- Přepínání **Deník / Kalendář / Přání**, aby všechny současné funkce zůstaly dostupné.
- Vyhledávání v deníku a filtry podle typu obsahu; položky budou seskupené podle měsíců.
- Fotografie a citované odpovědi se zobrazí přímo v časové ose.
- Prázdné, načítací a chybové stavy v češtině.

## Vzhled
- Pokračovat v současném stylu noční růže, ale deník pojmout jako elegantní editoriální časovou osu.
- Jemné průsvitné vrstvy, zlaté datumové značky, barevné rozlišení partnerů a kompaktní mobilní ovládání.
- Zachovat čitelnost na iPhonu a nezvětšovat spodní navigaci; položka **Plán** se přejmenuje na **Deník**.
- Animace budou střídmé a vypnou se při nastavení omezeného pohybu.

## Technické provedení
- Vytvořit samostatnou komponentu přehledu a časové osy, napojenou na již synchronizovaná data.
- Rozšířit dotazy tak, aby deník nebyl omezen jen na posledních 30 pusinek nebo 500 vzkazů.
- Sloučit data do jednotného seřazeného modelu bez vytváření duplicitních záznamů v databázi.
- Použít existující podepsané odkazy pro soukromé fotografie a zachovat pravidla přístupu páru.
- Upravit hlavní obrazovku a spodní navigaci; kalendář, přání, reakce i odpovědi zůstanou funkční.
- Ověřit načtení, filtrování, fotografie a synchronizaci deníku ve dvou souběžných relacích na mobilní šířce.
