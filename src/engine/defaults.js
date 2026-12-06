// Standaardwaarden voor onderdelen die een World Pack weglaat.
// Een pack hoeft alleen te bevatten wat het anders wil; de rest komt hiervandaan.

export const ENGINE_VERSION = '0.1.0';

export const DEFAULT_FILES = {
  kaart: 'map/kaart.json',
  doctrines: 'actors/doctrines.json',
  resources: 'economy/resources.json',
  gebouwen: 'economy/gebouwen.json',
  model: 'economy/model.json',
  schokken: 'economy/schokken.json',
  landen: 'actors/landen.json',
  blokken: 'actors/blokken.json',
  persoonlijkheden: 'actors/persoonlijkheden.json',
  acties: 'actions/acties.json',
  events: 'events/events.json',
  verhaal: 'story/verhaal.json',
  tutorial: 'story/tutorial.json',
  eenheden: 'military/eenheden.json',
  regimes: 'actors/regimes.json',
  brandhaarden: 'events/brandhaarden.json',
  krant: 'story/krant.json',
  rivalen: 'actors/rivalen.json',
  doorbraken: 'economy/doorbraken.json',
  verdragen: 'diplomatie/verdragen.json',
};

export const TOEGESTANE_LICENTIES = ['CC-BY-4.0', 'CC-BY-SA-4.0', 'CC0-1.0', 'MIT'];
export const CLASSIFICATIES = ['fictief', 'historisch', 'actueel'];
export const VEREISTE_ROLLEN = ['energie', 'voedsel', 'geld', 'tech', 'stabiliteit'];

export const DEFAULT_MODEL = {
  alpha: 0.6,                 // exponent kapitaal in Y = A * K^alpha * L^beta
  beta: 0.4,                  // exponent arbeid
  g: 0.006,                   // groeiparameter technologiefactor (per dag)
  tech_waarde: 10,            // kapitaalwaarde van één eenheid tech-output
  tech_veroudering: 0.0001,   // dagelijkse slijtage van A zonder investering
  kapitaal_basis: 160,
  belasting_start: 0.22,
  belasting_neutraal: 0.2,
  verdeling_start: 0.1,
  energie_per_productie: 0.07,
  voedsel_per_inwoner: 0.15,
  bevolkingsgroei: 0.0004,
  stab_basis: 58,
  stab_verdeling: 70,
  stab_belasting: 90,
  stab_snelheid: 0.03,
  groei_venster: 30,
  groei_drempel: 0.08,
  groei_straf: 80,
  rente: 0.001,
  kosten_schaal: 0.2,
  prijs_referentie: 120,
  onderhoud_per_gebouw: 0.5,
  max_bouw: 2,
  // C18a "groei loopt door" (alleen met instellingen.groei, dus nieuwe potjes):
  kosten_schaal_grondstof: 0.08, // de bouwgrondstof stijgt per gebouw van dezelfde soort met 8% (het geld blijft op kosten_schaal)
  markt_basis: 9,             // wereldmarkt: prijs in geld van één eenheid bouwgrondstof zonder druk
  markt_diepte: 400,          // de druk stijgt met gekocht / diepte (400 gekocht: prijs ×2)
  markt_herstel: 0.02,        // de druk zakt elke dag met 2%
  markt_max_per_dag: 50,      // hooguit zoveel kopen per dag
  markt_verkoop: 0.1,         // overschot boven het opslagplafond wordt verkocht voor dit deel van markt_basis per eenheid
  rem_geld: 3,                // en geld op 'rem' als je bouwers ruimte hebben en je zoveel keer de prijs van een groeigebouw hebt liggen
  rem_netto: 3,               // de meter toont 'rem' als de bouwgrondstof te laag is voor het volgende groeigebouw en er minder dan dit per dag binnenkomt
  rem_dagen: 15,              // ... of als sparen voor dat gebouw langer duurt dan zoveel dagen
  markt_koop: 50,             // de marktknop op het kaartje koopt zoveel
  bouwrij_max: 8,             // C17c: hooguit zoveel gebouwen in de wachtrij van één gebied ("Bouw zoals thuis")
  bouwrij_buffer: 0.25,       // C17c: de wachtrij laat van elke grondstof minstens dit deel van de voorraad over
  bouwrij_wacht: 60,          // C17c: zo lang wacht een item op geld, daarna vervalt het
  bereik: 5,                  // vakjes rond hoofdstad of depot met vol rendement
  rendement_verlies: 0.1,     // rendementsverlies per vakje verder weg
  min_rendement: 0.4,
  loyaliteit_verval: 0.01,
  diplomatieke_moeheid: 0.4,
  blok_zwaartekracht: 0.012,
  route_trek: 0.008,
  drempel_alignment: 50,
  blok_handelsbonus: 0.012,
  blok_bonus_max: 0.12,
  spanning_verval: 0.05,
  basis_woningen: 1.05,       // woonruimte zonder woonwijken, als factor van de startbevolking
  complot_verspreiding: 0.004,
  complot_verval: 0.03,
  complot_stab: 0.15,
  complot_productie: 0.0015,
  controle_snelheid: 0.02,
  netwerk_trek: 0.002,
  netwerk_verval: 0.02,
  max_training: 3,
  max_eenheden: 40,
  oorlog_moeheid: 4,
  verover_dagen: 2,
  hoofdstad_beleg: 6,
  regime_affiniteit: 0.012,   // dagelijkse trek naar een blok met een leider van hetzelfde regime
  regime_hefboom: 0.15,       // invloed werkt beter bij hetzelfde regime, slechter bij een ander
  revolutie_drempel: 6,
  hervorming: { kosten: 300, stabiliteit: 20, complot: 10, afkoeling: 600 },
  kolonie_straal: 2.2,        // vakjes die een nieuwe kolonie direct claimt
  kolonie_groei: 20,          // elke zoveel dagen groeit een kolonie met één vakje
  ai_kolonie_start: 300,      // vanaf deze dag bouwt de AI een haven om te koloniseren
  ai_max_kolonies: 2,         // meer overzeese kolonies dan dit probeert de AI niet
  ai_oorlog_drempel: 1.8,     // zoveel keer sterker dan het doel moet een AI-blok zijn om oorlog te verklaren
  ai_oorlog_korting: 0.5,     // hoeveel die eis zakt bij de hoogste spanning (spanning 60 of meer)
  ai_oorlog_ver: 80,          // vanaf deze spanning komt ook een rivaal zonder gemeenschappelijke grens in beeld
  ai_oorlog_kans: 0.025,       // kans per beslismoment (elke 10 dagen) dat een AI-blok met overmacht ook echt verklaart
  ai_cyber_spanning: 15,      // vanaf deze spanning (eigen of rivaliserend blok) overweegt een AI-blok een cyberaanval
  ai_cyber_geheugen: 200,     // zo lang (dagen) onthoudt een land een cyberaanval en wil het een cybercentrum
  kolonie_opstand: 0.003,     // dagelijkse kans op opstand als de stabiliteit thuis laag is
  media_trek: 0.002,          // dagelijkse loyaliteitstrek per punt buitenlandse media-invloed
  media_verval: 0.03,
  moraal_basis: 50,           // strijdbereidheid zonder bijzondere factoren
  moraal_snelheid: 0.04,
  brandhaard_max_per_land: 2,   // zoveel brandhaarden kan een land tegelijk hebben
  brandhaard_afkoeling: 120,    // dezelfde soort komt in hetzelfde land pas na zoveel dagen terug
  brandhaard_ai_drempel: 20,    // vanaf deze druk pakt een AI-land een haard aan (vóór de eerste trap op 33)
  brandhaard_stilte: 80,        // na zoveel stille dagen bij de speler (geen haard, gebeurtenis of oorlog) loopt de kans op
  // C18c + adaptief niveau: wie ver voorstaat of snel oprukt wekt wantrouwen en tegenwicht; vreedzame, groeiende
  // blokken stralen aantrekkingskracht uit; technologie kent koploperswrijving en symmetrische kennisverspreiding;
  // na een zware klap volgt een wapenrust. Alles is data-gedreven en begrensd. Zie src/engine/bijsturing.js.
  meegroeiend: {
    rem_vanaf: 0.15, // voorsprong (in voortgang naar de beste winroute) waarboven het wantrouwen begint
    rem_min: 0.5, // de invloed van een leider zakt nooit verder dan dit
    speler_rem_vanaf: 0.15, // de speler als leider: wantrouwen begint vanaf deze voorsprong
    steun_vanaf: 0.15, // achterstand op de leider waarboven de zwevende landen een tegenwicht zoeken
    steun_ai: 1, // schaal voor tegenwicht-steun van achtervolgende AI-blokken (0 = uit, 1 = gelijk aan speler)
    steun_helling: 1.2, // zoveel extra invloed per punt achterstand boven steun_vanaf (tot steun_max)
    trek: 1, // 1: de factor geldt ook voor de vanzelf werkende aantrekkingskracht (buren en blokzwaartekracht)
    stap_per_dag: 0.01, // de factor beweegt hooguit zoveel per dag
    melding_aan: 0.05, // een rem of steun wordt gemeld zodra de factor zoveel van 1 afwijkt
    melding_uit: 0.01, // en losgelaten als hij weer zo dicht bij 1 is
    achter_drempel: 0.1, // ernst 'achter': de beste AI staat zoveel voor ...
    achter_dagen: 10, // ... zoveel dagen op rij
    gevaar_dagen: 90, // ernst 'gevaar': een AI-blok wint naar verwachting binnen zoveel dagen
    gevaar_stab: 15, // of: al een revolutie gehad en de stabiliteit onder deze waarde
    gevaar_oorlog: 0.6, // of: in oorlog en jouw leger is minder dan dit deel van het hunne
    trend_dagen: 60, // over zoveel dagen kijkt de schatting naar de trend en het opmarstempo
    rust_dagen: 60, // zo lang duurt de wapenrust na een zware klap
    rust_interval: 200, // hooguit eens per zoveel dagen
    rust_y_verlies: 0.25, // een zware klap: zoveel van je productie kwijt binnen rust_y_dagen
    rust_y_dagen: 60,
    // Tempo- en drukgevoeligheid (snelle opmars over trend_dagen wekt eerder wantrouwen en tegenwicht):
    tempo_drempel: 0.12, // voortgangsstijging binnen trend_dagen waarboven snelle opmars meetelt
    tempo_gewicht: 0.65, // hoeveel extra effectieve voorsprong snelle opmars geeft
    // Symmetrische tech-koploperswrijving en kennisverspreiding langs handelsroutes:
    tech_rem_vanaf: 0.06, // tech- of algemene voorsprong waarboven pionierswrijving begint
    tech_rem_min: 0.35, // techgroei van een koploper zakt nooit onder dit deel
    tech_steun_max: 1.25, // maximale inhaal-efficiëntie voor actief onderzoekende achterlopers
    tech_diffusie: 0.0032, // dagelijkse kennisverspreiding naar actief groeiende, stabiele landen die achterlopen op maxA
    tech_diffusie_stab: 30, // minimale stabiliteit voor kennisverspreiding
    tech_diffusie_groei: 1.15, // minimale Y/startY om als actief groeiend mee te tellen (stilstand = 0)
    // Symmetrische welvaartsaantrekking: vreedzame, stabiele, groeiende blokken trekken buren langs handelsroutes aan.
    welvaart_trek: 0.30, // maximale dagelijkse loyaliteitstrek op verbonden zwevende landen
    welvaart_groei: 1.32, // minimale groei (Y/startY) van de blokleider voor uitstraling
    welvaart_stab: 38, // minimale stabiliteit van de blokleider
    welvaart_spanning: 20, // vanaf deze blokspanning vervalt de vreedzame aantrekkingskracht
    // Veerkracht bij achterstand (dempt AI-oorlogskans bij aanhoudende achterstand ook zonder zware klap):
    achter_oorlog: 0.60,
    makkelijk: {
      leider_rem: 2.0, speler_rem: 0.25, speler_rem_vanaf: 0.25, steun_max: 1.25, steun_ai: 0.0,
      tech_rem: 2.6, speler_tech_rem: 0.30, tech_rem_min: 0.30, tech_steun_max: 1.30, tech_diffusie: 0.0042,
      welvaart_trek: 0.35, rust_oorlog: 0.2, achter_oorlog: 0.45,
    },
    normaal: {
      leider_rem: 1.9, speler_rem: 0.45, speler_rem_vanaf: 0.24, steun_max: 1.25, steun_ai: 0.0,
      tech_rem: 2.5, speler_tech_rem: 0.65, tech_rem_min: 0.30, tech_steun_max: 1.22, tech_diffusie: 0.0024,
      welvaart_trek: 0.21, rust_oorlog: 0.3, achter_oorlog: 0.58,
    },
    moeilijk: {
      leider_rem: 1.0, speler_rem: 1.35, speler_rem_vanaf: 0.12, steun_max: 1.28, steun_ai: 0.80,
      tech_rem: 1.3, speler_tech_rem: 1.15, tech_rem_min: 0.45, tech_steun_max: 1.12, tech_diffusie: 0.0018,
      welvaart_trek: 0.18, rust_oorlog: 0.6, achter_oorlog: 0.88,
    },
    speelstijlen: {
      rustig: {
        naam: 'Rustig opbouwen',
        uitleg: 'Meer ademruimte voor opbouw; koplopers krijgen sterker tegenwind.',
        leider_rem: 1.3, speler_rem: 0.55, speler_rem_vanaf: 1.35, steun_schaal: 1.15, steun_ai: 0.2,
        tech_rem: 1.3, speler_tech_rem: 0.55, tech_diffusie: 1.25, welvaart_trek: 1.05,
        rust_oorlog: 0.7, achter_oorlog: 0.75,
      },
      meegroeiend: {
        naam: 'Meegroeiend',
        uitleg: 'De wereld stemt zich soepel af op jouw tempo en stand.',
        leider_rem: 1, speler_rem: 1, speler_rem_vanaf: 1, steun_schaal: 1, steun_ai: 1,
        tech_rem: 1, speler_tech_rem: 1, tech_diffusie: 1, welvaart_trek: 1,
        rust_oorlog: 1, achter_oorlog: 1,
      },
      scherp: {
        naam: 'Scherp uitdagen',
        uitleg: 'Alerte rivalen en snellere tegenwind zodra jij voorloopt.',
        leider_rem: 0.65, speler_rem: 1.35, speler_rem_vanaf: 0.75, steun_schaal: 0.9, steun_ai: 1.25,
        tech_rem: 0.65, speler_tech_rem: 1.3, tech_diffusie: 0.7, welvaart_trek: 0.7,
        rust_oorlog: 1.35, achter_oorlog: 1.25,
      },
    },
  },
  // Verbouwen en slopen (C15c). Per niveau (1, 2, 3): effect, verbruik en onderhoud als factor op het gebouw.
  // kosten en bouwtijd per stap (1→2, 2→3) als factor op de bouwkosten en bouwtijd; tijdens = kracht tijdens de verbouwing.
  // sloop_terug: deel van alles wat erin zat dat je terugkrijgt; sloop_oorlog_afstand: vakjes tot een vijandelijke eenheid.
  verbouw: {
    niveau_max: 3, effect: [1, 1.6, 2.3], verbruik: [1, 1.5, 2.0], onderhoud: [1, 1.4, 1.8], kosten: [1.0, 1.6], kosten_schaal: 0.2,
    bouwtijd: [0.8, 1.2], tijdens: 0.5, sloop_terug: 0.35, sloop_dagen: 3, sloop_oorlog_afstand: 3,
    sloop_stabiliteit: { woningen: { waarde: -5, dagen: 60 }, maatschappij: { waarde: -2, dagen: 40 } },
  },
  doorbraak_max: 3,           // maximaal aantal landelijke doorbraken per potje (keuze-identiteit)
  // C21 Slimme AI: data-gedreven langetermijnplannen, gebouw-specialisaties en landelijke doorbraken (alleen actief met instellingen.aiPlannen).
  ai_plannen: {
    herzien_dagen: 60,        // periodieke evaluatie van elk AI-blok
    min_houd_dagen: 40,       // minimale houdduur van een koers tegen geflipper
    verbouw_vanaf_dag: 90,    // vanaf deze dag verbouwen AI-landen ook proactief een passend kerngebouw (1 -> 2)
    verbouw_reserve: 1.5,     // factor bovenop bouwReserve voor proactieve specialisatie-verbouw
    doorbraak_reserve: 120,   // extra geldreserve boven bouwReserve voordat een AI-kernland een doorbraak start
    speler_dreiging: 0.65,    // vanaf deze winroute-voortgang van de speler stuurt de grootste rivaal bij
    noodrem_voorsprong: 0.78, // vanaf deze winroute-voortgang van de speler schakelt een achterblijvende rivaal op noodrem
    noodrem_stab: 42,         // stabiliteit waaronder een AI-blok naar noodrem/verdediging gaat
    noodrem_media: 25,        // vijandige media of complotdruk waarboven een AI-blok zich verdedigt
    maritiem_eilanden: 20,    // minimaal aantal vrije onbewoonde vakjes om maritieme expansie te overwegen
    koersen: {
      economie: {
        naam: 'Economische grootmacht', icoon: '🏭',
        kort: 'Investeert zwaar in industrie, energie en handelsinkomsten.',
        tegenzet: 'Cyberaanval op stroomnet/industrie, economische druk of handel wegtrekken.',
        tech_factor: 0.85, invloed_factor: 0.9, reserve_factor: 0.85, media_factor: 0.85, druk_factor: 0.85,
        hefboom_voorkeur: ['handel', 'kapitaal'],
        doorbraken: ['slim_stroomnet', 'slimme_havens', 'deepfake_filter', 'luchtafweer', 'satelliet_tv'],
        spec_voorkeur: {
          centrale: 'kern', olieveld: 'diepboring', industrie: 'automatisering', zware_industrie: 'automatisering',
          haven: 'handelsknooppunt', woonwijk: 'hoogbouw', omroep: 'onafhankelijk', boerderij: 'intensief', landbouw: 'intensief',
        },
      },
      tech: {
        naam: 'Technologische voorsprong', icoon: '🔬',
        kort: 'Jaagt op chipproductie, onderzoek en snelle technologiegroei.',
        tegenzet: 'Cyberaanval op energie/onderzoek, complotdruk op stabiliteit of zelf tech versnellen.',
        tech_factor: 1.7, invloed_factor: 0.85, reserve_factor: 0.95, media_factor: 0.85, druk_factor: 0.8,
        hefboom_voorkeur: ['technologie', 'kapitaal', 'handel'],
        doorbraken: ['slim_stroomnet', 'deepfake_filter', 'slimme_havens', 'satelliet_tv', 'luchtafweer'],
        spec_voorkeur: {
          centrale: 'kern', olieveld: 'diepboring', industrie: 'automatisering', zware_industrie: 'automatisering',
          haven: 'handelsknooppunt', woonwijk: 'groen', omroep: 'onafhankelijk', boerderij: 'kringloop', landbouw: 'kringloop',
        },
      },
      diplomatie: {
        naam: 'Diplomatiek blok', icoon: '🤝',
        kort: 'Spaart voor invloed, media-aanwezigheid en het binnenhalen van zwevende landen.',
        tegenzet: 'Factcheck, weerbaarheid en tegenbieden in zwevende landen; Satelliet-tv verhoogt hun complotdruk.',
        tech_factor: 0.8, invloed_factor: 1.35, reserve_factor: 1.25, media_factor: 1.4, druk_factor: 1.0,
        hefboom_voorkeur: ['handel', 'kapitaal', 'veiligheid'],
        doorbraken: ['satelliet_tv', 'slimme_havens', 'deepfake_filter', 'slim_stroomnet', 'luchtafweer'],
        spec_voorkeur: {
          centrale: 'gas', olieveld: 'raffinaderij', industrie: 'circulair', zware_industrie: 'circulair',
          haven: 'handelsknooppunt', woonwijk: 'groen', omroep: 'staatszender', boerderij: 'kringloop', landbouw: 'kringloop',
        },
      },
      maritiem: {
        naam: 'Maritieme expansie', icoon: '⚓',
        kort: 'Richt zich op havens, zeehandel en vroege overzeese kolonies.',
        tegenzet: 'Snel zelf eilanden koloniseren, vloot paraat houden en havens met cyber of druk raken.',
        tech_factor: 0.9, invloed_factor: 1.05, reserve_factor: 0.95, media_factor: 0.95, druk_factor: 1.05,
        hefboom_voorkeur: ['handel', 'veiligheid'],
        doorbraken: ['slimme_havens', 'luchtafweer', 'slim_stroomnet', 'satelliet_tv', 'deepfake_filter'],
        spec_voorkeur: {
          centrale: 'gas', olieveld: 'raffinaderij', industrie: 'circulair', zware_industrie: 'circulair',
          haven: 'marinehaven', woonwijk: 'hoogbouw', omroep: 'onafhankelijk', boerderij: 'intensief', landbouw: 'intensief',
        },
      },
      noodrem: {
        naam: 'Verdediging & noodrem', icoon: '🛡',
        kort: 'Versterkt stabiliteit, weerbaarheid, lucht- en cyberverdediging onder druk.',
        tegenzet: 'Economisch uitgroeien en coalitie smeden: deze verdedigingskoers kost hen handel en tempo.',
        tech_factor: 0.75, invloed_factor: 0.85, reserve_factor: 1.15, media_factor: 0.9, druk_factor: 1.15,
        hefboom_voorkeur: ['veiligheid', 'handel'],
        doorbraken: ['deepfake_filter', 'luchtafweer', 'slim_stroomnet', 'satelliet_tv', 'slimme_havens'],
        spec_voorkeur: {
          centrale: 'kern', olieveld: 'diepboring', industrie: 'circulair', zware_industrie: 'circulair',
          haven: 'marinehaven', woonwijk: 'groen', omroep: 'onafhankelijk', boerderij: 'kringloop', landbouw: 'kringloop',
        },
      },
    },
  },
};

export const DEFAULT_REGIMES = {
  democratie: { naam: 'Liberale democratie', icoon: '🗳', bouwstijl: 'democratie', revolutie_naar: 'militair', verkiezingen: 600,
    effecten: { productiviteit: 0.06, handel_bonus: 0.25, tech_groei: 0.00004, oorlog_moeheid: 1.5, complot_gevoeligheid: 1.3, informatiecontrole_max: 45, moraal: -5 },
    beschrijving: 'Vrije markt en vrije pers: meer handel en innovatie. Oorlog is impopulair, de pers laat geruchten vrij circuleren en elke 600 dagen zijn er verkiezingen.' },
  eenpartijstaat: { naam: 'Communistische eenpartijstaat', icoon: '⭐', bouwstijl: 'eenpartijstaat', revolutie_naar: 'democratie',
    effecten: { productiviteit: -0.03, bouw_korting: 0.2, informatiecontrole: 25, weerbaarheid: 6, tech_groei: -0.00002, handel_bonus: -0.15, moraal: 5 },
    beschrijving: 'Planeconomie: 20% goedkoper bouwen en veel grip op informatie, maar minder innovatie en handel.' },
  theocratie: { naam: 'Theocratie', icoon: '🕯', bouwstijl: 'theocratie', revolutie_naar: 'militair',
    effecten: { stabiliteit: 5, weerbaarheid: 8, informatiecontrole: 15, oorlog_moeheid: 0.5, tech_groei: -0.00004, handel_bonus: -0.1, moraal: 12 },
    beschrijving: 'Religieus gezag: stabiel, weerbaar en met brede steun voor oorlog, maar trage technologische vooruitgang en minder handel.' },
  militair: { naam: 'Militair bewind', icoon: '🎖', bouwstijl: 'militair', revolutie_naar: 'democratie', staatsgreep: 0.004,
    effecten: { leger_korting: 0.3, informatiecontrole: 20, stabiliteit: -4, productiviteit: -0.03, oorlog_moeheid: 0.7, moraal: 6 },
    beschrijving: 'Een leger dat 30% goedkoper is en harde controle. Bij onrust ligt een staatsgreep op de loer.' },
  monarchie: { naam: 'Constitutionele monarchie', icoon: '👑', bouwstijl: 'monarchie', revolutie_naar: 'democratie',
    effecten: { stabiliteit: 3, handel_bonus: 0.1, productiviteit: 0.02 },
    beschrijving: 'Gematigd en stabiel: kleine voordelen overal, geen grote zwaktes.' },
};

// C14 De Krant: koppen per soort moment, voor packs zonder story/krant.json. Alleen de weergave (src/ui/krant.js)
// leest dit; de engine niet. Plaatshouders: {land} {blok} {speler} {spelerblok} {leider} {rivaal} {rivaalland}
// {fase} {aandeel} {haard} {jaar}.
export const DEFAULT_KRANT = {
  naam: 'Het Kaartblad',
  koppen: {
    start: { goed: ['{speler} begint aan een nieuw hoofdstuk', 'Nieuwe regering in {speler} aan de slag'], slecht: [],
      sub: ['De buurlanden wachten de eerste besluiten af', 'Wie nu bouwt, oogst later', '{rivaal} van {rivaalland} heeft van de vorige keer geleerd', 'In {rivaalland} wacht {rivaal} op zijn kans'] },
    aansluiting: { goed: ['{land} sluit zich aan bij {spelerblok}', '{spelerblok} groeit: ook {land} doet mee'], slecht: [],
      sub: ['Nieuwe handelsafspraken volgen snel', 'De andere blokken reageren koel'] },
    afvallig: { goed: [], slecht: ['{land} verlaat {spelerblok}', 'Breuk tussen {land} en {spelerblok}'],
      sub: ['Wie het land terugwint, is nog open', 'Ministers spreken van een tegenvaller'] },
    aandeel: { goed: ['{spelerblok} levert nu {aandeel} van de wereldproductie', 'Groei houdt aan: {spelerblok} op {aandeel}'], slecht: [],
      sub: ['De fabrieken draaien op volle toeren', 'Concurrenten kijken met argwaan naar de cijfers'] },
    bijna: { goed: ['Overwicht binnen bereik voor {spelerblok}', 'Nog even en {spelerblok} heeft de overhand'],
      slecht: ['{blok} nadert het overwicht', 'Zorgen in {speler}: {blok} staat op winst'],
      sub: ['De komende maanden zijn beslissend', 'Wie nu aarzelt, raakt achterop'] },
    fase: { goed: ['Een nieuwe tijd breekt aan: {fase}', 'De wereld gaat door naar {fase}'], slecht: [],
      sub: ['Nieuwe kansen, nieuwe risico\'s', 'De blokken zoeken hun plek opnieuw'] },
    oorlog: { goed: [], slecht: ['Oorlog: {speler} in gevecht', '{spelerblok} trekt ten strijde'],
      sub: ['Rekruten melden zich bij de kazernes', 'De handel komt stil te liggen'] },
    vrede: { goed: ['De wapens zwijgen: vrede voor {speler}', 'Vredesakkoord getekend'], slecht: [],
      sub: ['Soldaten keren terug naar huis', 'De wederopbouw kan beginnen'] },
    haard_opgelost: { goed: ['Onrust bezworen: {haard} opgelost', 'Regering van {speler} grijpt op tijd in'], slecht: [],
      sub: ['De rust keert terug in de straten', 'Bewoners zijn opgelucht'] },
    haard_uitgebarsten: { goed: [], slecht: ['Uit de hand gelopen: {haard} in {speler}', 'Te laat: onrust slaat om in chaos'],
      sub: ['De regering staat onder druk', 'Herstel gaat maanden duren'] },
    verkiezing: { goed: ['Verkiezingen gewonnen: nieuw mandaat', 'Kiezers geven {speler} vertrouwen'], slecht: [],
      sub: ['De opkomst was hoog', 'De oppositie belooft scherpe controle'] },
    hervorming: { goed: ['Staatshervorming: {speler} kiest een nieuwe bestuursvorm', 'Nieuwe grondregels voor {speler}'], slecht: [],
      sub: ['Niet iedereen is blij met de koerswijziging', 'Partners vragen om uitleg'] },
    kolonie: { goed: ['Kolonie gesticht: {speler} vestigt zich overzee', 'Eerste kolonisten van {speler} gaan aan land'], slecht: [],
      sub: ['Het nieuwe gebied heeft nog alles nodig', 'Het centrum werkt als nieuw knooppunt'] },
    // C18c Meegroeiend: wie ver voorstaat, wekt wantrouwen; na een zware klap komt er even rust.
    te_machtig: { goed: ['De zwevende landen vinden {blok} te machtig', 'Wantrouwen tegen {blok} groeit'], slecht: [],
      sub: ['Kleine landen houden de boot af', 'Een tegenwicht is welkom'] },
    nerveus: { goed: [], slecht: ['Je buren worden nerveus', 'Zwevende landen houden afstand van {spelerblok}'],
      sub: ['Wie ver voorstaat, krijgt tegenwind', 'Overtuigen kost nu meer moeite'] },
    wapenrust: { goed: ['{blok} houdt zich even koest', 'Adempauze voor {speler}'], slecht: [],
      sub: ['Tijd om de schade te herstellen', 'De rust duurt niet eeuwig'] },
    // C22 Verdragen & landelijke doorbraken: standaardkoppen voor alle werelden.
    verdrag_gesloten: { goed: ['{verdrag} getekend tussen {speler} en {land}', '{speler} en {land} bezegelen {verdrag}'], slecht: [],
      sub: ['Gezanten spreken van een stap richting vertrouwen', 'Voorwaarden blijven streng: wie breekt, betaalt de prijs'] },
    verdrag_breuk: { goed: [], slecht: ['{verdrag} met {land} geklapt', 'Verdragsbreuk: {verdrag} tussen {speler} en {land} voorbij'],
      sub: ['Het vertrouwen aan tafel loopt een zware deuk op', 'Buurlanden noteren wie zijn woord niet houdt'] },
    doorbraak: { goed: ['Doorbraak in {speler}: {doorbraak} voltooid', '{speler} zet nieuwe stap met {doorbraak}'], slecht: [],
      sub: ['Ingenieurs en bestuurders spreken van een keerpunt', 'Elke voorsprong heeft een prijs: rivalen zoeken de zwakke plek'] },
    einde_winst: { goed: ['{spelerblok} wint de strijd om de wereld', 'Historische dag voor {speler}'], slecht: [],
      sub: ['Een tijdperk is ten einde', 'In de hoofdstad wordt gefeest'] },
    einde_verlies: { goed: [], slecht: ['Het spel is uit voor {speler}', 'Nederlaag voor {spelerblok}'],
      sub: ['Een volgende generatie krijgt een nieuwe kans', 'De lessen worden al opgeschreven'] },
  },
};

// C14 Rivalen met geheugen: wat een AI-blokleider leerde van jouw vorige potje. 'na' zegt wanneer (eerste die past
// geldt), 'effecten' telt op bij zijn regime (zelfde velden als doctrines, binnen de halve doctrinegrenzen), en elke
// les heeft een voordeel en een nadeel. Na jouw verlies krijgt de rivaal vooral een zwakke plek: het volgende potje
// wordt dan niet zwaarder.
export const DEFAULT_RIVALEN = [
  { id: 'bewapening', naam: 'Rust zich uit', na: { winst_oorlog: true },
    effecten: { leger_korting: 0.06, stabiliteit: -2 },
    tekst: '{leider} van {land} zag jou winnen met wapens in de hand. Hij rust zich nu uit.',
    tegenzet: 'Dus probeer hem te verslaan zonder oorlog: zijn volk is onrustig van alle kazernes.',
    kop: '{rivaal} van {rivaalland} bouwt zijn leger op' },
  { id: 'markt', naam: 'Beschermt zijn markt', na: { winst_route: 'aandeel_productie' },
    effecten: { handel_bonus: 0.06, bouw_korting: -0.04 },
    tekst: '{leider} van {land} zag jouw economie winnen. Hij beschermt nu zijn markt.',
    tegenzet: 'Dus probeer hem via landen en coalities te omsingelen: bouwen is voor hem duurder.',
    kop: '{rivaal} van {rivaalland} schermt zijn markt af' },
  { id: 'afscherming', naam: 'Schermt zijn volk af', na: { winst_route: 'aantal_landen' },
    effecten: { informatiecontrole: 3, productiviteit: -0.03 },
    tekst: '{leider} van {land} zag landen naar jou overlopen. Hij schermt zijn volk nu af.',
    tegenzet: 'Dus probeer hem economisch voorbij te groeien: zijn fabrieken werken trager.',
    kop: '{rivaal} van {rivaalland} houdt de pers aan de lijn' },
  { id: 'kennis', naam: 'Koopt kennis in', na: { winst_route: 'tech_factor' },
    effecten: { tech_groei: 0.000008, handel_bonus: -0.05 },
    tekst: '{leider} van {land} zag jouw techniek winnen. Hij koopt nu kennis in.',
    tegenzet: 'Dus probeer hem via de handel te raken: zijn handel levert minder op.',
    kop: '{rivaal} van {rivaalland} investeert in laboratoria' },
  { id: 'overmoedig', naam: 'Overmoedig', na: { verlies: true },
    effecten: { complot_gevoeligheid: 0.12, stabiliteit: -1, productiviteit: 0.01 },
    tekst: '{leider} van {land} versloeg jou en is overmoedig geworden.',
    tegenzet: 'Dus probeer zijn volk te bespelen met media en netwerken: hij is vatbaar voor complotten.',
    kop: '{rivaal} van {rivaalland} voelt zich onaantastbaar' },
];

export const DEFAULT_RESOURCES = [
  { id: 'energie', naam: 'Energie', rol: 'energie', icoon: '⚡', kleur: '#f2c14e', start: 120, opslag_max: 500,
    tekort_effect: { stabiliteit: -20, productie_factor: 0.35 } },
  { id: 'grondstoffen', naam: 'Grondstoffen', rol: 'grondstof', icoon: '⛏', kleur: '#b08968', start: 150, opslag_max: 500,
    tekort_effect: { stabiliteit: -4 } },
  { id: 'voedsel', naam: 'Voedsel', rol: 'voedsel', icoon: '🌾', kleur: '#7fb77e', start: 120, opslag_max: 500,
    tekort_effect: { stabiliteit: -30, productie_factor: 0.8 } },
  { id: 'kapitaal', naam: 'Kapitaal', rol: 'geld', icoon: '◈', kleur: '#e8d7a5', start: 300, opslag_max: null },
  { id: 'chips', naam: 'Chips & AI', rol: 'tech', icoon: '◧', kleur: '#8fb8ff', start: 0, opslag_max: 300 },
  { id: 'stabiliteit', naam: 'Stabiliteit', rol: 'stabiliteit', icoon: '⚖', kleur: '#d6a2e8', start: 65 },
];

export const DEFAULT_GEBOUWEN = [
  { id: 'centrale', naam: 'Centrale', icoon: '⚡', terrein: ['vlakte', 'bos', 'kust'], kosten: { kapitaal: 95, grondstoffen: 25 }, bouwtijd: 8,
    productie: { energie: 12 }, verbruik: { grondstoffen: 1 } },
  { id: 'zonnepark', naam: 'Zonnepark', icoon: '☀', terrein: ['vlakte'], kosten: { kapitaal: 175, grondstoffen: 15 }, bouwtijd: 12,
    productie: { energie: 8 } },
  { id: 'mijn', naam: 'Mijn', icoon: '⛏', terrein: ['berg'], kosten: { kapitaal: 70 }, bouwtijd: 6,
    productie: { grondstoffen: 6 }, verbruik: { energie: 1.5 } },
  { id: 'houtkap', naam: 'Houtkap', icoon: '🪓', terrein: ['bos'], kosten: { kapitaal: 55 }, bouwtijd: 5,
    productie: { grondstoffen: 3.5 } },
  { id: 'boerderij', naam: 'Landbouw', icoon: '🌾', terrein: ['vlakte'], kosten: { kapitaal: 55 }, bouwtijd: 5,
    productie: { voedsel: 8 }, verbruik: { energie: 0.5 } },
  { id: 'industrie', naam: 'Industrie', icoon: '🏭', terrein: ['vlakte', 'kust', 'bos'], kosten: { kapitaal: 110, grondstoffen: 30 }, bouwtijd: 10,
    kapitaalvoorraad: 40, verbruik: { energie: 2, grondstoffen: 0.5 } },
  { id: 'chipfabriek', naam: 'Chipfabriek', icoon: '💠', terrein: ['vlakte', 'kust'], kosten: { kapitaal: 255, grondstoffen: 65 }, bouwtijd: 16,
    productie: { chips: 1.2 }, verbruik: { energie: 4, grondstoffen: 1.5 } },
  { id: 'haven', naam: 'Haven', icoon: '⚓', terrein: ['kust'], kosten: { kapitaal: 140, grondstoffen: 25 }, bouwtijd: 10,
    productie: { kapitaal: 2 }, verbruik: { energie: 1 }, handel_bonus: 0.3, opslag_bonus: 100 },
  { id: 'opslag', naam: 'Depot & wegen', icoon: '📦', knooppunt: true, kosten: { kapitaal: 80, grondstoffen: 15 }, bouwtijd: 6,
    opslag_bonus: 300, kapitaalvoorraad: 10 },
  // Maatschappij
  { id: 'woonwijk', naam: 'Woonwijk', icoon: '🏘', categorie: 'maatschappij', terrein: ['vlakte', 'kust', 'bos'], kosten: { kapitaal: 60, grondstoffen: 15 }, bouwtijd: 6,
    woningen: 12, verbruik: { energie: 0.5 }, beschrijving: 'Woonruimte voor 12 mln mensen. Zonder woningen groeit je bevolking niet.' },
  { id: 'school', naam: 'Scholen', icoon: '🏫', categorie: 'maatschappij', terrein: ['vlakte', 'kust'], kosten: { kapitaal: 90 }, bouwtijd: 8,
    tech_groei: 0.00004, productiviteit: 0.015, weerbaarheid: 3, onderhoud: 1, beschrijving: 'Hogere productiviteit en langzaam meer technologie. Ook wat weerbaarder tegen desinformatie.' },
  { id: 'universiteit', naam: 'Universiteit', icoon: '🎓', categorie: 'maatschappij', terrein: ['vlakte', 'kust'], kosten: { kapitaal: 220, grondstoffen: 30 }, bouwtijd: 16,
    tech_groei: 0.00012, productiviteit: 0.02, weerbaarheid: 4, onderhoud: 2.5, beschrijving: 'Onderzoek: de sterkste technologiegroei buiten chips.' },
  { id: 'ziekenhuis', naam: 'Ziekenhuis', icoon: '🏥', categorie: 'maatschappij', terrein: ['vlakte', 'kust', 'bos'], kosten: { kapitaal: 140, grondstoffen: 20 }, bouwtijd: 10,
    stabiliteit: 3, bevolkingsgroei: 0.0002, zorg: 1, onderhoud: 1.5, beschrijving: 'Stabiliteit, bevolkingsgroei en minder slachtoffers bij een pandemie.' },
  { id: 'politie', naam: 'Politiebureau', icoon: '🚓', categorie: 'maatschappij', kosten: { kapitaal: 80 }, bouwtijd: 6,
    stabiliteit: 2, weerbaarheid: 4, onderhoud: 1, beschrijving: 'Orde. Remt buitenlandse netwerken en verdedigt de hoofdstad mee.' },
  { id: 'rechtbank', naam: 'Rechtspraak & bestuur', icoon: '⚖', categorie: 'maatschappij', kosten: { kapitaal: 120, grondstoffen: 10 }, bouwtijd: 8,
    stabiliteit: 2.5, weerbaarheid: 3, onderhoud: 1.2, beschrijving: 'Vertrouwen in instituties. Complotdenken dooft sneller uit.' },
  { id: 'omroep', naam: 'Omroep & media', icoon: '📡', categorie: 'maatschappij', kosten: { kapitaal: 110, grondstoffen: 10 }, bouwtijd: 8,
    informatiecontrole: 15, verbruik: { energie: 1 }, onderhoud: 1, beschrijving: 'Informatiecontrole: nodig voor binnenlandse campagnes. Te veel controle wekt argwaan.' },
  // Leger
  { id: 'kazerne', naam: 'Kazerne', icoon: '⛺', categorie: 'leger', terrein: ['vlakte', 'kust', 'bos'], kosten: { kapitaal: 100, grondstoffen: 20 }, bouwtijd: 8,
    onderhoud: 0.8, beschrijving: 'Leidt infanterie op.' },
  { id: 'wapenfabriek', naam: 'Wapenfabriek', icoon: '🔧', categorie: 'leger', terrein: ['vlakte', 'kust'], kosten: { kapitaal: 200, grondstoffen: 60 }, bouwtijd: 14,
    verbruik: { energie: 3, grondstoffen: 1 }, onderhoud: 1.5, beschrijving: 'Bouwt pantser en artillerie.' },
  { id: 'dronebasis', naam: 'Dronebasis', icoon: '🛰', categorie: 'leger', terrein: ['vlakte', 'kust'], kosten: { kapitaal: 180, grondstoffen: 20, chips: 10 }, bouwtijd: 12,
    verbruik: { energie: 2 }, onderhoud: 1.5, beschrijving: 'Drones: snel, vliegen over water en terrein. Kosten chips.' },
  { id: 'cybercentrum', naam: 'Cybercentrum', icoon: '🖥', categorie: 'leger', terrein: ['vlakte', 'kust'], kosten: { kapitaal: 150, chips: 6 }, bouwtijd: 10,
    cyberverdediging: 1, verbruik: { energie: 1 }, onderhoud: 1.2, beschrijving: 'Digitale verdediging: cyberaanvallen op je land slagen minder vaak en komen vaker uit.' },
];

export const DEFAULT_EENHEDEN = [
  { id: 'infanterie', naam: 'Infanterie', icoon: '🪖', gebouw: 'kazerne', kosten: { '@geld': 45 }, bouwtijd: 6,
    hp: 100, aanval: 10, bereik: 1, snelheid: 0.6, onderhoud: 0.3, beschrijving: 'Goedkoop en taai in bos en bergen.' },
  { id: 'pantser', naam: 'Pantser', icoon: '🛡', gebouw: 'wapenfabriek', kosten: { '@geld': 120, '@grondstof': 30 }, bouwtijd: 10,
    hp: 220, aanval: 20, bereik: 1, snelheid: 0.9, onderhoud: 0.8, beschrijving: 'Sterk en snel op vlak terrein.' },
  { id: 'artillerie', naam: 'Artillerie', icoon: '💥', gebouw: 'wapenfabriek', kosten: { '@geld': 110, '@grondstof': 25 }, bouwtijd: 10,
    hp: 70, aanval: 24, bereik: 3, snelheid: 0.45, onderhoud: 0.6, beschrijving: 'Groot bereik, kwetsbaar van dichtbij.' },
  { id: 'drone', naam: 'Drones', icoon: '🛸', gebouw: 'dronebasis', kosten: { '@geld': 70, '@tech': 6 }, bouwtijd: 8, vliegt: true,
    hp: 50, aanval: 14, bereik: 2, snelheid: 1.6, onderhoud: 0.5, beschrijving: 'Snel en vliegend, maar kan geen gebied innemen.' },
  { id: 'kolonistenschip', naam: 'Kolonistenschip', icoon: '⛵', gebouw: 'haven', kosten: { '@geld': 150, '@voedsel': 40 }, bouwtijd: 10, vaart: true, kolonist: true,
    hp: 60, aanval: 0, bereik: 1, snelheid: 1.2, onderhoud: 0.4, beschrijving: 'Stuur het naar een onbewoond eiland om er een kolonie te stichten.' },
  { id: 'fregat', naam: 'Fregat', icoon: '🚢', gebouw: 'haven', kosten: { '@geld': 160, '@grondstof': 40 }, bouwtijd: 12, vaart: true,
    hp: 160, aanval: 16, bereik: 2, snelheid: 1.4, onderhoud: 0.7, beschrijving: 'Oorlogsschip: beschermt kolonies en beschiet kusten.' },
];

export const DEFAULT_PERSOONLIJKHEDEN = {
  voorzichtig: { naam: 'Voorzichtig', gevoeligheid: { handel: 1.1, kapitaal: 1.0, technologie: 1.0, veiligheid: 1.3, invloed: 0.8 },
    druk_tolerantie: 1.2, ai: { reserve: 160, invloed: 0.35, tech: 0.3, druk: 0.05, belasting: 0.2, verdeling: 0.14, leger: 1.0, cyber: 0, cyber_verdediging: 2 } },
  agressief: { naam: 'Agressief', gevoeligheid: { handel: 0.8, kapitaal: 0.9, technologie: 1.1, veiligheid: 1.4, invloed: 0.7 },
    druk_tolerantie: 0.8, ai: { reserve: 80, invloed: 0.5, tech: 0.35, druk: 0.35, belasting: 0.24, verdeling: 0.08, leger: 1.5, cyber: 0.12, cyber_verdediging: 1 } },
  opportunistisch: { naam: 'Opportunistisch', gevoeligheid: { handel: 1.3, kapitaal: 1.4, technologie: 1.1, veiligheid: 0.8, invloed: 0.9 },
    druk_tolerantie: 1.0, ai: { reserve: 100, invloed: 0.45, tech: 0.3, druk: 0.15, belasting: 0.22, verdeling: 0.1, leger: 0.8, cyber: 0.08, cyber_verdediging: 1 } },
  isolationistisch: { naam: 'Isolationistisch', gevoeligheid: { handel: 0.7, kapitaal: 0.7, technologie: 0.8, veiligheid: 0.6, invloed: 0.5 },
    druk_tolerantie: 1.4, ai: { reserve: 200, invloed: 0.15, tech: 0.25, druk: 0.05, belasting: 0.2, verdeling: 0.12, leger: 1.2, cyber: 0, cyber_verdediging: 2 } },
};

// Kosten met '@rol' verwijzen naar de resource met die rol, zodat de standaardacties in elke wereld werken.
export const DEFAULT_ACTIES = {
  hefbomen: [
    { id: 'handelsakkoord', naam: 'Handelsakkoord', hefboom: 'handel', kosten: { '@geld': 80 }, loyaliteit: 6, duur: 30,
      afkoeling: 60, handel: { inkomen_per_dag: 0.8, dagen: 180 },
      beschrijving: 'Markttoegang en tariefverlaging. Levert beide landen inkomen op.' },
    { id: 'lening', naam: 'Lening', hefboom: 'kapitaal', kosten: { '@geld': 200 }, loyaliteit: 9, duur: 20,
      afkoeling: 90, lening: { totaal: 230, dagen: 150 },
      beschrijving: 'Kapitaal nu, terugbetaling met rente later. Kost je reserve.' },
    { id: 'technologiedeal', naam: 'Technologiedeal', hefboom: 'technologie', kosten: { '@tech': 25 }, loyaliteit: 8, duur: 25,
      afkoeling: 75, tech_overdracht: 1.005,
      beschrijving: 'Chips en AI-capaciteit delen. Versnelt hun technologie.' },
    { id: 'veiligheidsgarantie', naam: 'Veiligheidsgarantie', hefboom: 'veiligheid', kosten: { '@geld': 130 }, loyaliteit: 10, duur: 30,
      afkoeling: 120, eigen_stabiliteit: -2, spanning: 3,
      beschrijving: 'Garanties en aanwezigheid. Sterk, maar verhoogt spanning.' },
    { id: 'cultuur', naam: 'Cultuur & diplomatie', hefboom: 'invloed', kosten: { '@geld': 40 }, loyaliteit: 3, duur: 40,
      afkoeling: 40, beschrijving: 'Goedkoop en traag. Steun in internationale organisaties.' },
  ],
  escalatie: [
    { trede: 1, id: 'economische_druk', naam: 'Economische druk', kosten: { '@geld': 70 }, beschikbaar: true,
      doel_loyaliteit_blok: -12, doel_stabiliteit: -6, derden_loyaliteit: -1.5, spanning: 8, afkoeling: 50,
      beschrijving: 'Tarieven en exportbeperkingen. Goedkoop, omkeerbaar, werkt traag.' },
    { trede: 2, id: 'informatiecampagne', naam: 'Informatie & invloed', kosten: { '@geld': 100, '@tech': 10 }, beschikbaar: true,
      doel_loyaliteit_blok: -10, doel_stabiliteit: -12, derden_loyaliteit: -2, spanning: 12, afkoeling: 70,
      ontdekkans: 0.3, ontdekt_loyaliteit: -7,
      beschrijving: 'Campagnes en steun aan oppositie. Kan uitkomen.' },
    { trede: 2, id: 'complot_zaaien', naam: 'Complottheorie zaaien', type: 'complot', kosten: { '@geld': 90, '@tech': 5 }, beschikbaar: true,
      complot: 25, doel_stabiliteit: -4, derden_loyaliteit: -1, spanning: 8, afkoeling: 60, ontdekkans: 0.2, ontdekt_loyaliteit: -6,
      beschrijving: 'Wantrouwen aanwakkeren. Verspreidt zich langs handelsroutes, ook terug naar jou.' },
    // Cyber (trede 3): kans van slagen en ontdekking dalen of stijgen met de weerbaarheid en cybercentra van het doelwit.
    // Elke variant heeft eigen kosten, duur en ontdekkingskans. Gericht op één gebouw kost meer en legt dat gebouw plat.
    { trede: 3, id: 'cyber', naam: 'Cyberaanval', type: 'cyber', beschikbaar: true,
      kans: 0.8, weerbaarheid_schaal: 40, verdediging: 0.5, verdediging_ontdekking: 0.6,
      spanning: 4, afkoeling: 45, derden_loyaliteit: -1.5,
      ontdekt_loyaliteit: -6, ontdekt_doel_loyaliteit: -10, ontdekt_spanning: 8, casus_belli: 120,
      gericht: { kosten_factor: 1.3, duur: 30 },
      varianten: [
        { id: 'stroomnet', naam: 'Stroomnet', kosten: { '@geld': 110, '@tech': 8 }, duur: 15, ontdekkans: 0.25,
          aandeel: 0.35, energie_voorraad: 0.5, doel_stabiliteit: -3,
          beschrijving: 'Een derde van hun centrales valt uit en hun energievoorraad lekt weg.' },
        { id: 'financien', naam: 'Financiën', kosten: { '@geld': 130, '@tech': 10 }, duur: 25, ontdekkans: 0.3,
          kapitaal: 0.08, kapitaal_max: 200, productie: 0.95,
          beschrijving: 'Banken en betalingsverkeer liggen plat: kapitaal weg en minder inkomen.' },
        { id: 'communicatie', naam: 'Communicatie', kosten: { '@geld': 90, '@tech': 6 }, duur: 25, ontdekkans: 0.2,
          moraal: -6,
          beschrijving: 'Hun omroep valt stil: geen factcheck en geen eigen mediacampagnes. Strijdbereidheid daalt wat.' },
      ],
      beschrijving: 'Aanval op stroomnet, financiën of communicatie, of gericht op één gebouw. Komt het uit, dan krijgt het doelwit een casus belli.' },
    { trede: 4, id: 'valse_vlag', naam: 'Valse-vlagoperatie', type: 'valse_vlag', kosten: { '@geld': 160 }, beschikbaar: true,
      beschuldigd_loyaliteit: -8, eigen_stabiliteit: 5, casus_belli: 150, spanning: 10, afkoeling: 120, ontdekkans: 0.25,
      ontdekt_loyaliteit: -12, ontdekt_complot: 20,
      beschrijving: 'Een incident ensceneren en dit land de schuld geven. Levert een casus belli op. Komt het uit, dan is de schade groot.' },
    { trede: 5, id: 'oorlog', naam: 'Oorlog verklaren', type: 'oorlog', kosten: { '@geld': 150 }, beschikbaar: true,
      eigen_stabiliteit: -10, derden_loyaliteit: -6, spanning: 30, afkoeling: 60,
      beschrijving: 'Je leger mag hun grondgebied in. Kost stabiliteit en loyaliteit bij derden, minder met een casus belli.' },
    { trede: 6, id: 'afschrikking', naam: 'Strategische afschrikking', beschikbaar: false, beschrijving: 'Plafond van de ladder. Gebruik betekent verlies voor iedereen.' },
  ],
  deescalatie: { naam: 'De-escalatie', kosten: { '@geld': 50 }, spanning: -15, zwevend_loyaliteit: 3, afkoeling: 90 },
  campagnes: [
    { id: 'feelgood', naam: 'Feelgood-campagne', kosten: { '@geld': 60 }, afkoeling: 40, vereist_controle: 10,
      effect: { stabiliteit: 3, controle: 6 }, beschrijving: 'Successen breed uitmeten. Klein, veilig effect.' },
    { id: 'afleiding', naam: 'Brood en spelen', kosten: { '@geld': 90 }, afkoeling: 60, vereist_controle: 10,
      effect: { stabiliteit_doel: 6, duur_dagen: 40, controle: 8, complot: 3 }, ontdekkans: 0.15, ontdekt: { complot: 12, stabiliteit: -6 },
      beschrijving: 'De aandacht verleggen naar vermaak en schandaaltjes. Werkt, tot mensen het doorzien.' },
    { id: 'zondebok', naam: 'Zondebok aanwijzen', kosten: { '@geld': 110 }, afkoeling: 90, vereist_controle: 15,
      effect: { stabiliteit: 6, oorlogssteun: 90, complot: 4, spanning: 8 }, ontdekkans: 0.2, ontdekt: { complot: 15, stabiliteit: -8 },
      beschrijving: 'Een buitenlandse vijand de schuld geven. Maakt een oorlog 90 dagen lang veel goedkoper in stabiliteit.' },
    { id: 'ontkrachten', naam: 'Complotten ontkrachten', kosten: { '@geld': 80 }, afkoeling: 40,
      effect: { complot: -15 }, beschrijving: 'Feiten, voorlichting en transparantie. Werkt ook zonder omroep.' },
  ],
  media: [
    { id: 'mediabelang', naam: 'Mediabelang kopen', type: 'belang', kosten: { '@geld': 140 }, vereist_omroep: true, groei: 20, afkoeling: 30,
      beschrijving: 'Aandelen in hun omroepen en kranten. Trekt het land langzaam naar je toe en maakt nepnieuws sterker.' },
    { id: 'nepnieuws', naam: 'Nepnieuws verspreiden', type: 'nepnieuws', kosten: { '@geld': 80, '@tech': 4 }, vereist_omroep: true, vereist_media: 10,
      complot: 8, moraal: -8, loyaliteit: -5, duur: 60, afkoeling: 25, ontdekkans: 0.15, ontdekt_loyaliteit: -8,
      beschrijving: 'Wantrouwen zaaien en de strijdbereidheid ondermijnen. Hoe meer media-invloed, hoe harder het aankomt.' },
    { id: 'factcheck', naam: 'Factcheckers en voorlichting', type: 'verdediging', kosten: { '@geld': 70 }, factcheck: 25, media_verlaging: 8, complot_verlaging: 5, afkoeling: 40,
      beschrijving: 'Verdediging tegen nepnieuws: buitenlandse media-invloed slijt sneller, complotten minder.' },
    { id: 'propaganda', naam: 'Steun voor de troepen', type: 'propaganda', kosten: { '@geld': 90 }, vereist_omroep: true, moraal: 12, duur: 60, controle: 5, complot: 2, afkoeling: 45,
      beschrijving: 'De bevolking achter de krijgsmacht krijgen: +12 strijdbereidheid gedurende 60 dagen.' },
  ],
  overname: [
    { id: 'aansluiting', naam: 'Vreedzame aansluiting', type: 'aansluiting', kosten: { '@geld': 200 }, afkoeling: 90,
      vereist: { loyaliteit: 65, media: 45, moraal_max: 40 },
      beschrijving: 'Win zonder oorlog: een land dat je vertrouwt, jouw media volgt en niet meer wil vechten, sluit zich aan.' },
    { id: 'ultimatum', naam: 'Ultimatum stellen', type: 'ultimatum', kosten: { '@geld': 100 }, afkoeling: 120,
      vereist: { overmacht: 3, moraal_max: 45 },
      beschrijving: 'Overmacht plus een bevolking die niet wil vechten: ze geven zich over. Wijzen ze het af, dan stijgen spanning en hun strijdbereidheid.' },
  ],
  netwerken: [
    { id: 'loge', naam: 'Netwerk uitbouwen', type: 'loge', kosten: { '@geld': 120 }, afkoeling: 30, groei: 20,
      beschrijving: 'Een besloten genootschap van invloedrijke mensen. Trekt het land langzaam naar je blok.' },
    { id: 'chantage', naam: 'Dossier gebruiken', type: 'chantage', kosten: { '@geld': 150 }, afkoeling: 90, vereist_netwerk: 40,
      loyaliteit: 18, doel_stabiliteit: -4, ontdekkans: 0.3, ontdekt_loyaliteit: -20, ontdekt_complot: 15,
      beschrijving: 'Druk via compromitterende dossiers. Snel en krachtig, maar als het lekt, is het netwerk weg.' },
    { id: 'oprollen', naam: 'Netwerken oprollen', type: 'oprollen', kosten: { '@geld': 100 }, afkoeling: 60, vereist_weerbaarheid: 6, verlaging: 40,
      beschrijving: 'Buitenlandse netwerken in je eigen land opsporen en ontmantelen.' },
  ],
};

export const DEFAULT_VERHAAL = {
  fasen: [
    { id: 'opbouwen', naam: 'Opbouwen', dag: 0, ontgrendelt: [], tekst: 'Bouw je economie op.' },
    { id: 'invloed', naam: 'Invloed kopen', dag: 300, ontgrendelt: ['invloed', 'commandanten', 'netwerken', 'cybercentrum'], tekst: 'Blokken worden actief.' },
    { id: 'beslissen', naam: 'Beslissen', dag: 900, ontgrendelt: ['escalatie'], tekst: 'De escalatieladder gaat open.' },
  ],
  doelen: [],
  overwinning: [
    { type: 'aandeel_productie', naam: 'Economisch overwicht', drempel: 0.45, duur_dagen: 30, min_dag: 300 },
  ],
  dag_limiet: 2400,
};

export const ZWEVEND = { id: 'zwevend', naam: 'Zwevend', kleur: '#7d8590' };

// C13 leiderdoctrines: een keuze vóór het potje die optelt bij de regime-effecten (zelfde twaalf velden).
// Elke doctrine heeft een voordeel en een nadeel; 'ontgrendel' zegt hoe je hem in je Huis vrijspeelt.
export const DEFAULT_DOCTRINES = [
  { id: 'bouwer', naam: 'De Bouwer', tekst: 'Je bouwt 8% goedkoper. Het tempo vraagt veel van je mensen: stabiliteit −1.',
    effecten: { bouw_korting: 0.08, stabiliteit: -1 }, ontgrendel: { start: true }, embleem: 'kraan' },
  { id: 'handelsvorst', naam: 'De Handelsvorst', tekst: '11% meer inkomsten uit handel. Je leger is 6% duurder, want het geld zit in schepen en contracten.',
    effecten: { handel_bonus: 0.11, leger_korting: -0.06 }, ontgrendel: { start: true }, embleem: 'schip' },
  { id: 'omroepbaas', naam: 'De Omroepbaas', tekst: 'Meer grip op wat je volk ziet: informatiecontrole +4. Wie alles stuurt, wekt argwaan: 25% vatbaarder voor complotten.',
    effecten: { informatiecontrole: 4, complot_gevoeligheid: 0.25 }, ontgrendel: { orders: { type: 'media', minimaal: 12 } }, embleem: 'mast' },
  { id: 'fluisteraar', naam: 'De Fluisteraar', tekst: 'Je hoort de geruchten voordat ze rondgaan: 12% minder vatbaar voor complotten. In een oorlog vertrouwt je volk je minder: strijdbereidheid −4.',
    effecten: { complot_gevoeligheid: -0.12, moraal: -4 }, ontgrendel: { winst_zonder_oorlog: true }, embleem: 'sleutel' },
  { id: 'veldheer', naam: 'De Veldheer', tekst: 'Je leger is 12% goedkoper. Een land dat in de kazerne leeft, mort: stabiliteit −3.',
    effecten: { leger_korting: 0.12, stabiliteit: -3 }, ontgrendel: { potjes: 3 }, embleem: 'schild' },
  { id: 'hervormer', naam: 'De Hervormer', tekst: 'Je technologie groeit sneller. Niet iedereen vertrouwt al dat nieuwe: 10% vatbaarder voor complotten.',
    effecten: { tech_groei: 0.000009, complot_gevoeligheid: 0.1 }, ontgrendel: { winst_route: 'aantal_landen' }, embleem: 'kolf' },
];

// Keuze-upgrades (specialisaties op verbouwstap 1 -> 2): per gebouw-id twee richtingen met elk een duidelijk voordeel
// en een keerzijde/tegenzet. Een pack mag ze op een gebouw overschrijven met een eigen 'specialisaties'-lijst.
const SPEC_ENERGIE = [
  {
    id: 'gas', naam: 'Gascentrale', icoon: '🔥',
    kosten_factor: 0.9, bouwtijd_factor: 0.9, effect_bonus: 0.15, verbruik_factor: 1.4, onderhoud_factor: 1.0,
    voordeel: 'Goedkoper en sneller te verbouwen, +15% extra stroom.',
    keerzijde: 'Verbruikt 40% meer grondstoffen: kwetsbaar bij tekort of blokkade.',
  },
  {
    id: 'kern', naam: 'Kerncentrale', icoon: '☢',
    kosten_factor: 1.35, bouwtijd_factor: 1.4, effect_bonus: 0.55, verbruik_factor: 0.35, onderhoud_factor: 1.5,
    land_effecten: { stabiliteit: -1.5 },
    voordeel: '+55% extra stroom met 65% minder grondstofverbruik.',
    keerzijde: 'Duurder, langer in aanbouw, hoger onderhoud en −1,5 stabiliteit.',
  },
];

const SPEC_WONEN = [
  {
    id: 'hoogbouw', naam: 'Hoogbouw', icoon: '🏢',
    kosten_factor: 1.0, bouwtijd_factor: 1.0, effect_bonus: 0.45, verbruik_factor: 1.4, onderhoud_factor: 1.1,
    land_effecten: { stabiliteit: -1.5 },
    voordeel: '+45% extra woonruimte voor snelle bevolkingsgroei.',
    keerzijde: 'Verbruikt 40% meer energie en kost −1,5 stabiliteit.',
  },
  {
    id: 'groen', naam: 'Groene wijk', icoon: '🌳',
    kosten_factor: 1.1, bouwtijd_factor: 1.0, effect_bonus: -0.1, verbruik_factor: 0.75, onderhoud_factor: 1.1,
    land_effecten: { stabiliteit: 2, weerbaarheid: 1.5 },
    voordeel: '+2 stabiliteit, +1,5 weerbaarheid en minder stroomverbruik.',
    keerzijde: '10% minder woningen dan een gewone uitbreiding.',
  },
];

const SPEC_OMROEP = [
  {
    id: 'onafhankelijk', naam: 'Onafhankelijke pers', icoon: '🔍',
    kosten_factor: 1.0, bouwtijd_factor: 1.0, effect_bonus: -0.15, verbruik_factor: 1.0, onderhoud_factor: 1.05,
    land_effecten: { weerbaarheid: 4, complot_gevoeligheid: -0.06 },
    voordeel: '+4 weerbaarheid en 6% minder vatbaar voor complotten.',
    keerzijde: '15% minder informatiecontrole voor eigen propaganda.',
  },
  {
    id: 'staatszender', naam: 'Staatszender', icoon: '📢',
    kosten_factor: 1.05, bouwtijd_factor: 1.0, effect_bonus: 0.35, verbruik_factor: 1.25, onderhoud_factor: 1.2,
    land_effecten: { moraal: 2, complot_gevoeligheid: 0.08, stabiliteit: -1 },
    voordeel: '+35% informatiecontrole en +2 strijdbereidheid.',
    keerzijde: 'Wekt argwaan: +8% complotgevoeligheid en −1 stabiliteit.',
  },
];

const SPEC_INDUSTRIE = [
  {
    id: 'automatisering', naam: 'Automatisering', icoon: '🤖',
    kosten_factor: 1.15, bouwtijd_factor: 1.1, effect_bonus: 0.25, verbruik_factor: 1.35, onderhoud_factor: 1.3,
    land_effecten: { productiviteit: 0.015 },
    voordeel: '+25% extra kapitaalvoorraad en +1,5% productiviteit.',
    keerzijde: '+35% grondstof- en stroomverbruik en hoger onderhoud.',
  },
  {
    id: 'circulair', naam: 'Circulaire fabriek', icoon: '♻',
    kosten_factor: 1.2, bouwtijd_factor: 1.15, effect_bonus: -0.1, verbruik_factor: 0.55, onderhoud_factor: 0.9,
    land_effecten: { stabiliteit: 1 },
    voordeel: '45% minder verbruik, lager onderhoud en +1 stabiliteit.',
    keerzijde: 'Duurder om te verbouwen en 10% minder piekopbrengst.',
  },
];

const SPEC_HAVEN = [
  {
    id: 'handelsknooppunt', naam: 'Handelsknooppunt', icoon: '🚢',
    kosten_factor: 1.1, bouwtijd_factor: 1.0, effect_bonus: 0.2, verbruik_factor: 1.2, onderhoud_factor: 1.3,
    land_effecten: { handel_bonus: 0.12 },
    voordeel: '+20% havenopbrengst en +12% extra handelsinkomsten.',
    keerzijde: 'Hoger onderhoud en gevoeliger bij handelsblokkades.',
  },
  {
    id: 'marinehaven', naam: 'Marinehaven', icoon: '⚓',
    kosten_factor: 1.1, bouwtijd_factor: 1.1, effect_bonus: -0.15, verbruik_factor: 1.1, onderhoud_factor: 1.2,
    land_effecten: { leger_korting: 0.05, moraal: 2 },
    voordeel: '5% goedkoper leger en +2 strijdbereidheid.',
    keerzijde: '15% minder haven- en handelsopbrengst.',
  },
];

const SPEC_LANDBOUW = [
  {
    id: 'intensief', naam: 'Intensieve teelt', icoon: '🚜',
    kosten_factor: 1.0, bouwtijd_factor: 0.95, effect_bonus: 0.4, verbruik_factor: 1.5, onderhoud_factor: 1.15,
    land_effecten: { stabiliteit: -0.8 },
    voordeel: '+40% extra voedselproductie voor snelle groei.',
    keerzijde: '+50% energieverbruik en −0,8 stabiliteit.',
  },
  {
    id: 'kringloop', naam: 'Kringlooplandbouw', icoon: '🌱',
    kosten_factor: 1.1, bouwtijd_factor: 1.05, effect_bonus: 0.05, verbruik_factor: 0.5, onderhoud_factor: 0.9,
    land_effecten: { stabiliteit: 1.2 },
    voordeel: 'Half zoveel energieverbruik en +1,2 stabiliteit.',
    keerzijde: 'Minder piekopbrengst dan intensieve teelt.',
  },
];

const SPEC_OLIE = [
  {
    id: 'raffinaderij', naam: 'Raffinaderij', icoon: '🔥',
    kosten_factor: 0.95, bouwtijd_factor: 0.95, effect_bonus: 0.2, verbruik_factor: 1.35, onderhoud_factor: 1.05,
    voordeel: 'Sneller te verbouwen en +20% extra olieopbrengst.',
    keerzijde: 'Verbruikt 35% meer staal: kwetsbaar bij schaarste.',
  },
  {
    id: 'diepboring', naam: 'Diepboring', icoon: '⚙',
    kosten_factor: 1.3, bouwtijd_factor: 1.35, effect_bonus: 0.5, verbruik_factor: 0.45, onderhoud_factor: 1.45,
    land_effecten: { stabiliteit: -1.5 },
    voordeel: '+50% extra olie met 55% minder staalverbruik.',
    keerzijde: 'Duurder, langer in aanbouw, hoger onderhoud en −1,5 stabiliteit.',
  },
];

export const DEFAULT_SPECIALISATIES = {
  centrale: SPEC_ENERGIE,
  olieveld: SPEC_OLIE,
  woonwijk: SPEC_WONEN,
  omroep: SPEC_OMROEP,
  industrie: SPEC_INDUSTRIE,
  zware_industrie: SPEC_INDUSTRIE,
  haven: SPEC_HAVEN,
  boerderij: SPEC_LANDBOUW,
  landbouw: SPEC_LANDBOUW,
};

// 5 landelijke doorbraken (maximaal 3 per potje). Kosten gebruiken @-rollen zodat elk pack ze kan inladen.
export const DEFAULT_DOORBRAKEN = [
  {
    id: 'slim_stroomnet', naam: 'Slim stroomnet', icoon: '⚡', pijler: 'Economie', dagen: 25, vanaf_dag: 30,
    kosten: { '@geld': 220, '@grondstof': 35 },
    kort: '18% minder energieverlies en +4% productiviteit.',
    voordeel: '18% minder energieverbruik van je economie en +4% productiviteit.',
    keerzijde: 'Digitaal netwerk: +25% gevoeliger voor cyberaanvallen (bouw een cybercentrum als tegenzet).',
    effecten: { energie_korting: 0.18, productiviteit: 0.04, cyber_kwetsbaarheid: 0.25 },
  },
  {
    id: 'satelliet_tv', naam: 'Satelliet-tv & wereldzender', icoon: '🛰', pijler: 'Media & invloed', dagen: 30,
    vereist_gebouw: 'omroep',
    kosten: { '@geld': 260, '@tech': 8 },
    kort: 'Media-acties in het buitenland zijn 30% sterker.',
    voordeel: '+10 informatiecontrole en +30% sterkere media-invloed en nepnieuws bij andere landen.',
    keerzijde: 'Wekt argwaan thuis: +12% gevoeliger voor complotten.',
    effecten: { informatiecontrole: 10, media_kracht: 0.3, complot_gevoeligheid: 0.12 },
  },
  {
    id: 'slimme_havens', naam: 'Geautomatiseerde havens', icoon: '⚓', pijler: 'Handel & bouw', dagen: 30, vanaf_dag: 60,
    kosten: { '@geld': 280, '@grondstof': 40, '@tech': 6 },
    kort: '+22% handelsinkomsten en 10% goedkoper bouwen.',
    voordeel: '+22% inkomsten uit handel en 10% korting op bouwen en verbouwen.',
    keerzijde: 'Open economie: leger 6% duurder en +8% vatbaarder voor geruchten.',
    effecten: { handel_bonus: 0.22, bouw_korting: 0.1, leger_korting: -0.06, complot_gevoeligheid: 0.08 },
  },
  {
    id: 'deepfake_filter', naam: 'Deepfake- & cyberfilter', icoon: '🛡', pijler: 'Weerbaarheid', dagen: 28, vanaf_dag: 60,
    kosten: { '@geld': 250, '@tech': 10 },
    kort: 'Sterke weerbaarheid tegen nepnieuws, complotten en cyber.',
    voordeel: '+8 weerbaarheid, +1,5 cyberverdediging en 20% minder vatbaar voor complotten.',
    keerzijde: 'Strenge controle remt de vrije groei iets: −2% productiviteit en −5% handel.',
    effecten: { weerbaarheid: 8, cyberverdediging: 1.5, complot_gevoeligheid: -0.2, productiviteit: -0.02, handel_bonus: -0.05 },
  },
  {
    id: 'luchtafweer', naam: 'Geïntegreerde luchtafweer', icoon: '🎯', pijler: 'Leger & afschrikking', dagen: 32, vanaf_dag: 90,
    kosten: { '@geld': 300, '@grondstof': 45, '@tech': 8 },
    kort: 'Vliegende eenheden doen 35% minder schade; leger sterker en goedkoper.',
    voordeel: 'Vijandelijke drones doen 35% minder schade, +6 strijdbereidheid en 12% goedkoper leger.',
    keerzijde: 'Militaire nadruk kost vertrouwen en handel: −2,5 stabiliteit en −6% handel.',
    effecten: { luchtafweer: 0.35, moraal: 6, leger_korting: 0.12, stabiliteit: -2.5, handel_bonus: -0.06 },
  },
];

// Strategische verdragen met wederzijdse voordelen, doorlopende voorwaarden en breukgevolgen (C2).
// Kosten gebruiken @-rollen zodat elk pack (ook minimaal) ze zonder extra bestanden kan gebruiken.
export const DEFAULT_VERDRAGEN = [
  {
    id: 'handelsverdrag',
    naam: 'Handelsverdrag',
    icoon: '🤝',
    duur: 240,
    kosten: { '@geld': 60 },
    onderhoud_geld: 0,
    kort: '+14% handel, +2,5% productie en dagelijks handelsdividend.',
    voordeel: '+14% handelsinkomsten, +2,5% productiviteit, dagelijks handelsdividend en lichte loyaliteitstrek.',
    voorwaarde_tekst: 'Geen oorlog, escalatie of ontdekte cyber tegen elkaar; blokspanning blijft onder 45.',
    tegenzet: '+5% gevoeliger voor geruchten; hoge spanning of druk laat het verdrag klappen.',
    effecten: { handel_bonus: 0.14, productiviteit: 0.025, complot_gevoeligheid: 0.05 },
    dagelijks: { handel_dividend: 0.015, handel_dividend_max: 6, loyaliteit_trek: 0.04 },
    voorwaarden: { geen_oorlog: true, geen_escalatie: true, geen_cyber: true, max_spanning: 45, respijt_dagen: 10 },
    breuk: { betrouwbaarheid: -18, stabiliteit: -6, derden_loyaliteit: -4, afkoeling: 180, casus_belli: 0, partner_moraal: 0 },
  },
  {
    id: 'niet_aanval',
    naam: 'Niet-aanvalsverdrag',
    icoon: '🕊',
    duur: 300,
    kosten: { '@geld': 45 },
    onderhoud_geld: 0,
    kort: 'Minder spanning, +2 stabiliteit en wederzijdse aanvalsrem.',
    voordeel: 'Bouwt blokspanning sneller af (−0,08/d), +2 stabiliteit en remt oorlogsverklaringen.',
    voorwaarde_tekst: 'Geen oorlog, escalatie (trede ≥ 1), valse vlag of ontdekte cyber tegen elkaar.',
    tegenzet: 'Bezet een verdragsslot en neemt de snelle militaire of escalatie-optie op deze flank weg.',
    effecten: { stabiliteit: 2 },
    dagelijks: { spanning_verval: 0.08 },
    voorwaarden: { geen_oorlog: true, geen_escalatie: true, geen_cyber: true },
    breuk: { betrouwbaarheid: -25, stabiliteit: -10, derden_loyaliteit: -7, afkoeling: 240, casus_belli: 180, partner_moraal: 8 },
  },
  {
    id: 'verdedigingspact',
    naam: 'Verdedigingspact',
    icoon: '🛡',
    duur: 360,
    kosten: { '@geld': 90 },
    onderhoud_geld: 1.5,
    kort: '+5 moraal, +10% thuisverdediging, afschrikking en casus belli bij aanval.',
    voordeel: '+5 strijdbereidheid, +10% defensieve dekking thuis, afschrikking (+40% partnersterkte) en casus belli bij aanval op je bondgenoot.',
    voorwaarde_tekst: 'Geen vijandigheid tegen elkaar; stabiliteit van beiden blijft ≥ 25 en niet in oorlog met elkaars bondgenoten.',
    tegenzet: 'Kost 1,5 kapitaal/dag onderhoud; onrust onder stabiliteit 25 ontbindt het pact zonder schot.',
    effecten: { moraal: 5, verdediging_bonus: 0.1 },
    dagelijks: { loyaliteit_trek: 0.05 },
    voorwaarden: { geen_oorlog: true, geen_escalatie: true, geen_cyber: true, min_stabiliteit: 25, respijt_dagen: 15, geen_bondgenoot_oorlog: true },
    breuk: { betrouwbaarheid: -30, stabiliteit: -12, derden_loyaliteit: -9, afkoeling: 240, casus_belli: 180, partner_moraal: 8 },
    afschrikking: 0.4,
    bijstand_casus_belli: 180,
    bijstand_moraal: 8,
  },
  {
    id: 'onderzoekspact',
    naam: 'Onderzoekspact',
    icoon: '🔬',
    duur: 240,
    kosten: { '@geld': 70, '@tech': 5 },
    onderhoud_geld: 1.0,
    kort: 'Snellere techgroei, kennisdeling en +0,5 cyberverdediging.',
    voordeel: '+0,018%/d extra techgroei, wederzijdse kennisuitwisseling en +0,5 cyberverdediging.',
    voorwaarde_tekst: 'Geen vijandigheid tegen elkaar; stabiliteit van beiden blijft ≥ 35.',
    tegenzet: 'Deelt technologische voorsprong met de partner en kost 1 kapitaal/dag; onrust onder 35 stabiliteit breekt het pact.',
    effecten: { tech_groei: 0.00018, cyberverdediging: 0.5 },
    dagelijks: { tech_deling: 0.0008, tech_deling_max: 0.0005 },
    voorwaarden: { geen_oorlog: true, geen_escalatie: true, geen_cyber: true, min_stabiliteit: 35, respijt_dagen: 15 },
    breuk: { betrouwbaarheid: -20, stabiliteit: -7, derden_loyaliteit: -5, afkoeling: 180, casus_belli: 0, partner_moraal: 0 },
  },
];
