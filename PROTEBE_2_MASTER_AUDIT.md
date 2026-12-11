# ProTebe 2.0 – Master audit (11. 12. 2026)

## Architektura
TanStack Start (React, PWA) + Lovable Cloud (databáze, přihlášení, úložiště fotek, realtime). Server funkce pro push, AI u fotek a cron připomínek plánů.

## Funkce (všechny zachovány)
Domů (počítadlo, srdíčko, nálada, denní otázka, vzpomínky, živá karta plánu), Momenty, Vzkazy (reakce, odpovědi, fotky, přečteno), Přání + Sliby + Plány (viditelnost), My dva (statistiky, Kostky lásky s vlastními seznamy, profil), nastavení vzhledu, zvuků, vibrací a upozornění.

## Stav po fázi 1
- Každý partner má vlastní účet; server vynucuje autora nových záznamů, mazání jen autorem a skrytí „jen pro mě"/„odhalit později".
- Starý společný kód funguje přechodně (bez serverového rozlišení).

## Technický dluh / rizika
- Úpravy cizích položek (např. text přání) hlídá jen aplikace; server povoluje úpravy kvůli společným akcím (splněno, oblíbené, reakce).
- Offline změny se ztratí při zavření aplikace (fáze 2).
- Upozornění nemají diskrétní režim ani kontrolu vypršení (fáze 3).
- Po přechodu obou na vlastní účty zrušit společný kód.

## Rozhodnutí
Kalendář se nevrací; vzhled automaticky podle telefonu.
