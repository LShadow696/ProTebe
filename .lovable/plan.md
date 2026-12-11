# ProTebe 2.0 – audit, roadmapa a první fáze

## Výchozí stav (ověřeno v projektu)
- Záložky Domů, Momenty, Vzkazy, Přání (+ Sliby, Plány), My dva; živá karta plánu, nálady, denní otázka, vzpomínky, statistiky, srdíčko, pusinky, Kostky lásky s vlastními seznamy.
- Oba partneři sdílejí **jedno přihlášení** a v aplikaci jen volí „kdo drží telefon". Databáze proto partnery nerozliší – „jen autor smí mazat" a „jen pro mě" hlídá jen aplikace, ne server. To je hlavní mezera oproti vizi.
- Realtime a offline cache fungují; neodeslané změny při zavření aplikace offline se ale ztratí (chybí trvalá fronta).
- Upozornění: zařízení i kategorie existují, chybí diskrétní režim a kontrola vypršení na telefonech.
- Kalendář byl dříve na tvé přání odstraněn – vizi ho obsahuje znovu (viz Rozhodnutí).

## Pořadí fází
```text
F0 Audit dokumenty ─► F1 Dvě identity ─► F2 Offline fronta + sync stav
                                     └─► F3 Upozornění (diskrétní, deduplikace)
F4 Design systém (dark výchozí) ─► F5 Domů přizpůsobitelné, cíle, alba
F6 Soukromý prostor 18+ (zámek PIN/Face ID, skryté náhledy, hranice, galerie)
F7 Rozšíření stávajících funkcí   F8 MCP/AI až nakonec
```
F1 je předpoklad pro F3, F6 a skutečné serverové soukromí – proto jde první.

## Fáze 0 – audit (součást první fáze)
Vytvořím `PROTEBE_2_MASTER_AUDIT.md`, `PROTEBE_2_ROADMAP.md`, `PROTEBE_2_CHANGELOG.md`, `PROTEBE_2_TEST_REPORT.md`: architektura, seznam funkcí, technický dluh, rizika, prioritizovaný backlog a testovací plán dvou partnerů.

## Fáze 1 – dvě samostatné identity (ke schválení)
- Každý dostane vlastní účet (František, Michaela) s vlastním kódem; oba jsou členy jednoho společného prostoru. Volba „kdo drží telefon" zmizí a nahradí ji přihlášení.
- Všechna stávající data zůstanou; ke každému záznamu se doplní skutečný autor podle dnešního údaje „kdo".
- Server začne vynucovat: mazat/upravit jen autor, „jen pro mě" a „odhalit později" partner opravdu nevidí.
- Upozornění se váží na účet, ne na volbu v aplikaci.
- Přechodné období: starý společný kód ještě funguje, dokud se oba nepřihlásí novým.
- Testy: dvě okna, František/Michaela, viditelnost, autorství, nepřihlášený nemá přístup.
- Nic nepublikuji bez tvého souhlasu.

## Technické detaily
- Nové auth účty pro oba, `couple_members(user_id, partner)`; doplnění `author_user_id` (nullable, backfill z `by/partner`) do messages, wishes, promises, plans, moments, moods, daily_answers, dice_lists.
- RLS: čtení přes `is_couple_member`, update/delete `author_user_id = auth.uid()`, visibility podmínka v SELECT politikách; sloupce `by` ponechány (deprecated komentář).
- `couple.ts`: identita z session místo localStorage; push upsert podle `auth.uid()`.
- Pouze aditivní migrace, žádné mazání.

## Rozhodnutí, která potřebuji
- Kalendář: vrátit (vize) nebo dál jen Přání/Plány (dřívější volba)?
- Výchozí vzhled: tmavý (vize) nebo dnešní automatický podle telefonu?

## Omezení
- Live Activities a biometrie mimo Face ID odemčení v Safari nejdou; PIN/Face ID řeším přes WebAuthn.
- Obsah sekce 18+ si píšete sami; já stavím zámek, soukromí a ukládání.
