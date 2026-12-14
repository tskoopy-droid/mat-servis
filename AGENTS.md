# Pokyny pro AI agenty (Codex, Claude a další)

Web autoservisu **M&T Servis** (mat-servis.cz) – statické stránky na GitHub Pages, větev `main`
je ostrý web. Rezervace, nacenění a další logika běží v Google Apps Scriptu (adresa v `GAS_URL`
jednotlivých stránek).

- **Do `main` nic nepushuj bez výslovného pokynu majitele.** Změny dělej ve vlastní větvi.
- Texty česky, krátce a normální řečí. Web se dělá hlavně pro telefon (šířka ~375 px).
- Menu a kontakt jsou jen v `menu.js`. Normy olejů v `normy-oleju.js` neměň bez pokynu.
- Navazuj na stávající vzhled (Inter, modrá `#2563eb`, bílé karty, úzký sloupec); celkový
  vzhled nepředělávej po svém.
- Do repozitáře nepatří jména zákazníků, ceny z nákupních zdrojů ani přístupové údaje.
- Commity pod identitou `tskoopy-droid <tskoopy-droid@users.noreply.github.com>`.

Podrobný kontext projektu (data, Apps Script, rozpracované věci) je v soukromém repozitáři
majitele `tskoopy-droid/claude-code-respository` (`KONTEXT.md`, `CLAUDE.md`).
