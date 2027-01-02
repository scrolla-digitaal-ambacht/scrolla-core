# Scrolla Core

Basis-plug-in voor elke website van [Scrolla!](https://www.scrolla.nl). Vervangt ASE en Admin Menu Editor Pro.

| Module | Wat het doet |
|---|---|
| Algemeen | Bedrijfsgegevens op één plek; Elementor dynamic tags (groep Scrolla) en `[scrolla veld="telefoon" link="1"]` |
| Beheeromgeving | Hele beheeromgeving in de huisstijl uit de kit (menu, balk, knoppen, velden, letter, geen focusranden), opgeruimde toolbar, meldingen gebundeld, breder menu, systeemoverzicht, zoekmachinestatus, dupliceren |
| Dashboard | Overzicht bovenaan het dashboard: groet met knoppen, tegels met getallen (formulierberichten, berichttypes, pagina's), laatste berichten, laatst bewerkt, snel naar, hulp. Per site uniek via het filter `scrolla_dashboard` in de siteplug-in; hulpfuncties `Scrolla_Dashboard::inzendingen()`, `::recent()`, `::telling()` |
| Lijsten | Rustige beheerlijsten: Rank Math-kolommen, -filters en "Pilaar inhoud", auteurkolom en het label "Elementor" weg; Elementor-reclame in de hele beheeromgeving weg. Uit per site met `scrolla_lijsten_aan`. In Algemeen staat de shortcode alleen nog als tooltip op het label (Scrolla) |
| Huisstijl | Leest logo, kleuren, fonts en knopradius uit de Elementor-kit; gebruikt door inloggen, mail, onderhoud en beheer. Het beheer krijgt een rustige donkere basis (als de hoofd- of tweede kleur rustig en donker is) of anders een lichte; de merkkleur is alleen accent. Bijsturen met een globale kleur in de kit: "Login achtergrond", "Beheer basis" of "Beheer accent" |
| Inloggen | Inlogpagina in de huisstijl, alleen gebruikersnaam, algemene foutmelding, kolom laatste login |
| Mail | Alle mails (formulieren, wachtwoord, systeem) in een HTML-template in de huisstijl; volledige HTML-mails (WooCommerce) blijven ongemoeid |
| Klantrol | Rol "[Bedrijfsnaam] beheerder" (Redacteur + menu's, met WooCommerce ook winkelbeheer), standaard beperkt via Menu per rol |
| Onnodige onderdelen uit | Gutenberg, reacties, feeds, emoji, oEmbed, jQuery Migrate, Dashicons (voorkant), head-tags |
| Beveiliging | Loginpogingen beperken met log, XML-RPC uit, gebruikers niet op te vragen, applicatiewachtwoorden uit, security-headers met basis-CSP (filters `scrolla_csp`, `scrolla_headers`), security.txt op `/.well-known/security.txt` (filter `scrolla_security_txt`; alleen op de servers van Scrolla, dus na verhuizing van een klant verdwijnt het vanzelf) |
| Telefoon | Telefoonvelden in Elementor-formulieren accepteren spaties (Elementor Pro weigert die op de server) |
| Afbeeldingen | Max. 2400px, jpg/png naar webp (82), revisies max. 10 (uitzondering: bestandsnaam eindigt op `-nr`) |
| Menu per rol | Whitelist per rol, ook URL-toegang geblokkeerd; alleen Scrolla kan het instellen |
| Onderhoud | Onderhoudspagina in de huisstijl tijdens updates (drop-in) en handmatige onderhoudsmodus |
| Bouwen | REST-importpunt (alleen Scrolla) voor Elementor-pagina's, templates, kit en afbeeldingen |
| Rank Math | Maakt ontbrekende tabellen van actieve modules (omleidingen, 404-monitor, linkteller) vanzelf aan; bestaande tabellen blijven ongemoeid |
| Berichttypes | Eenvoudige CPT's met velden (ook galerij), als dynamic tags in Elementor; optie `intern` voor beheerdata zonder eigen pagina's (reviews, klantlogo's) |

Instellingen zijn alleen zichtbaar voor Scrolla-beheerders (beheerder met @scrolla.nl-adres of gebruiker "Scrolla").

## Updates

Sites controleren één keer per week op een nieuwe GitHub-release en werken automatisch bij. Direct bijwerken: WP Toolkit > Alles bijwerken, of Dashboard > Updates > Opnieuw controleren.

Release maken: verhoog `Version` en `SCROLLA_CORE_VERSION`, push, en publiceer een GitHub-release met tag `vX.Y.Z`. De broncode-zip van de release wordt automatisch gebruikt.

## Updates

Alle plug-ins en thema's werken automatisch bij. Uitzondering per site via het filter `scrolla_geen_autoupdate` (lijst met slugs).

## Geteste updates

bp.scrolla.dev staat in kanariemodus (`scrolla_kanarie` = `bp.scrolla.dev`; geldt alleen op die host, klonen erven het dus niet) en werkt alles direct bij. Scrolla test de blueprint en zet de geteste versies in `onderhoud.json`. Elke site haalt dat bestand dagelijks op en werkt de stack automatisch bij tot en met die versies. `terugdraaien` (plug-in of thema van wordpress.org, optioneel per site) zet een versie terug. Status: `GET /wp-json/scrolla/v1/status`.

## Animaties (motion)

Standaard uit; per site aanzetten met `POST /wp-json/scrolla/v1/motion` en `{"aan":true,"stand":"rustig"}`.

- **rustig** (standaard): eigen script zonder bibliotheek. Koppen gaan van onder naar boven open, tekst en kaarten schuiven 16px omhoog, foto's openen als een venster, 80ms na elkaar. Alleen wat onder de vouw staat, één keer. Klassen: `m-up`, `m-split`, `m-stagger`, `m-steps`, `m-clip`, `m-lijn` (lijn tekent zich), `m-count`, `m-marquee` (`data-speed`), `m-parallax`, `m-none`.
- **rijk**: GSAP 3.15 met ScrollTrigger en SplitText, zelf gehost. Paginaovergang, cursor, tilt en gordijnen, voor een site waar het ontwerp erom vraagt. Extra klassen: zie `includes/modules/motion.php`. Een site die al animaties had zonder stand, blijft op rijk.

Bij `prefers-reduced-motion` en in de editor: niets.

## Slider

Eigen slider, zonder bibliotheek. Core regelt het gedrag, het uiterlijk komt per site uit het ontwerp. Zet klasse `s-slider` op een container of loop grid; elk direct kind is een kaart. Het script laadt alleen als er een slider op de pagina staat.

- Instellen in CSS op de slider: `--s-per` (kaarten in beeld, ook 2.2 of 1.15) en `--s-gap`, per breekpunt.
- Klassen op de slider: `s-geen-loop` (stopt aan het eind, uitgelijnd op de rand), `s-open` (kaarten mogen buiten het venster doorlopen; zet dan `overflow: clip` op de sectie).
- In dezelfde sectie (of binnen `s-vak` bij meerdere sliders in één sectie): `s-vorige` en `s-volgende` op een knop of icoon, `s-bolletjes` op een lege container, `s-voortgang` krijgt `--s-p` van 0 tot 1.
- Staten om op te maken: `is-actief` (kaart en bolletje), `is-uit` (pijl aan het eind), `s-vast` (alles past in beeld), `is-sleept`.

Bij `prefers-reduced-motion` springt hij direct. In de editor staat de rij stil.

## Afscherming

Core is alleen zichtbaar en te beheren voor beheerders met een adres op het domein scrolla.nl. Andere beheerders zien hem niet bij Plug-ins en Updates, kunnen hem niet uitzetten, geen account met zo'n adres maken en Scrolla-accounts niet wijzigen. Geldt alleen op servers van Scrolla (filter `scrolla_afscherming`); verhuist een klant, dan vervalt dit.
