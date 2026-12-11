# Vylepšení spolehlivosti, oprávnění a společného plánování

Nic stávajícího se neodebírá. Kostky lásky zůstávají, jak jsou, jejich obsah se nemění. Přibude jen obecnější úprava vlastních seznamů.

## 1. Oprávnění podle partnera
- **Soukromé vs. sdílené:** u Přání a nových položek (sliby, plány) půjde vybrat viditelnost:
  - „Hned sdílené“,
  - „Odhalit později“ (s datem, kdy se položka partnerovi ukáže),
  - „Jen pro mě“.
- **Kdo smí upravovat:** upravit nebo smazat položku smí jen její autor, partner ji může jen označit jako splněnou. Pravidlo hlídá i server, nejen tlačítka v aplikaci.
- **Upozornění podle typu:** v Nastavení si každý telefon zapne nebo vypne upozornění zvlášť pro vzkazy, fotky, pusinky a srdíčko, přání a sliby, plány, kostky a náladu nebo otázku dne. Nastavení se ukládá pro každého partnera zvlášť a server ho při odesílání respektuje.

## 2. Sliby a kupóny
- Nová sekce v záložce Přání: „Slibuji ti…“ (např. masáž, snídaně do postele).
- Partner slib uplatní, autor ho potom označí jako splněný. Při každé změně přijde upozornění.

## 3. Plánované společné chvíle
- Plán má název, datum a čas, popis a připomínku.
- Do plánu jde přidat Přání, Slib nebo výsledek hodu kostkou (tlačítko „Uložit do plánu“ přímo u výsledku).
- Kalendář jako samostatná záložka se nevrací, plány jsou v záložce Přání.

## 4. Živá karta a průběžná upozornění (náhrada Live Activities)
- Na Domů se během dne plánu zobrazí karta s odpočtem do začátku. Během plánu ukazuje, kdo je právě v aplikaci, poslední hod kostkou a tlačítko „Hotovo“.
- Upozornění chodí 1 den předem, 1 hodinu předem, při začátku plánu a při každém novém hodu kostkou během plánu.

## 5. Kostky: rozšířené vlastní úpravy
- Kromě úpravy stávajících čtyř seznamů půjde přidat vlastní seznam, přejmenovat ho a změnit jeho pořadí.
- Vlastní seznam půjde skrýt. Skrytý seznam se nesmaže.
- Stávající texty a seznamy zůstávají beze změny.

## 6. Spolehlivost
- Ve frontě odeslání se uchovají vzkazy a změny pořízené offline a odešlou se po návratu připojení.
- Neúspěšné upozornění server zkusí poslat znovu. Neplatná zařízení se automaticky vyřadí.
- V Nastavení bude kontrola stavu: připojení, upozornění zapnutá a poslední doručené upozornění.

## Technické detaily
- Nové tabulky s RLS přes `is_couple_member` a `(select auth.uid())`:
  - `promises` (title, note, author, status open/claimed/done, claimed_at, done_at, visibility, reveal_at),
  - `plans` (title, notes, starts_at, remind_minutes, reminded_at, author, visibility, reveal_at),
  - `plan_items` (plan_id, kind wish/promise/dice, ref_id, text),
  - `notification_prefs` (partner, category, enabled).
- K `wishes` se přidají sloupce `visibility` (výchozí hodnota `shared`) a `reveal_at`. Stávající data zůstanou sdílená.
- Položky „jen pro mě“ a dosud neodhalené položky filtruje server-side view nebo trigger, aby je partner nedostal ani přes API. Pravidlo „upravit smí jen autor“ hlídá trigger, který porovná `author` s partnerem přiřazeným k přihlášení.
- `dice_lists` dostane sloupce `label`, `position` a `hidden`, stávající klíče zůstanou.
- Odesílání push (`pushToPartner` a cron `event-reminders`) zkontroluje `notification_prefs`. Cron se rozšíří o `plans`.
- Realtime se zapne pro nové tabulky.
- Pro pravidla viditelnosti, oprávnění autora a filtr upozornění přibudou regresní testy v `tests/`.
