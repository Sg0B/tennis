# Design system — Modern Court Heritage
## Riferimenti approvati
`references/mobile-concept-v01.png` è il riferimento principale per composizione e carattere. `references/icon-library-v01.png` è la famiglia artistica approvata. Non sostituire con un template SaaS generico. Le immagini sono raster, non SVG né schermate implementate.

## Token
| Token | Valore |
|---|---|
| forest | #193D32 |
| ivory | #F5F1E7 |
| tennis | #D1DE9B |
| sage | #81978A |
| ink | #202722 |
| spacing | 4, 8, 12, 16, 24, 32, 48 |
| radius | 8–16 px; pillole solo dove motivate |

Verde/avorio dominanti; lime per azioni e selezioni, non per testo su avorio. Verificare contrasto effettivo. Display Barlow Condensed Black 900 (provare italic per fedeltà al mockup); body Manrope 400/500, Light solo testo editoriale grande. Font da acquisire con licenza verificata, preferibilmente self-hosted. Titoli condensati, maiuscoli, grandi; numeri tabulari. Corpo 16px indicativo, controlli almeno 44×44 CSS px come target.

## Componenti
- Header: simbolo pallina provvisorio, notifiche e profilo.
- Hero: titolo su due righe, CTA chiara, illustrazione campo serigrafica.
- NextLessonCard: giorno e orario grandi, sede/durata, campo stilizzato.
- CreditBalls: saldo numerico sempre visibile; palline piene/vuote per pacchetti piccoli; per saldi grandi non moltiplicare icone.
- BreakPointCard: disponibilità reale, orario e prezzo se promozionale.
- DayPicker, SlotPicker: selezione evidente anche senza colore; stato occupato non selezionabile.
- BottomNav: Home, Prenota, Crediti, Il tuo score, A bordo campo. Etichette sempre leggibili; safe area iOS.
- Scoreboard: orari con separatore, saldo con denominatore, statistiche; niente ambiguità tra ore e punteggi.
- Confirmation: Game, Set, Match!, dettagli e azioni.
- Empty/Error/Offline: messaggio chiaro, retry e contatto quando utile.
- Admin: stessa palette e tipografia, maggiore densità informativa, tabelle leggibili, azioni distruttive esplicite.

## Iconografia
Prima famiglia approvata: racchetta, pallina, campo, rete, segnapunti, tubo, borsa, scarpe, maltempo, gift card, mascotte con visiera, conferma.
Seconda famiglia da disegnare: calendario, Palla break, attesa, spostamento, rinnovo, famiglia, esaurito, pagamento, storico, campo coperto/scoperto, notifiche, documento fiscale.
Creare SVG originali fedeli alla tavola: viewBox 64×64, contorni coerenti, tre colori, variante 24px semplificata. Nessun ritaglio raster spacciato per vettoriale. Texture serigrafica solo nelle illustrazioni grandi. Mascotte senza nome, non invadente, nessun popup spontaneo o effetto Clippy.

## Movimento
Pallina che rimbalza per attese brevi; segnapunti per attese più lunghe: 0–15, 15–15, 15–30, 15–40, 30–40, 40–40, ADV–, GAME. Per correttezza tennistica l'ADV è del giocatore che vince il punto successivo. Non mostrare GAME come conferma prima del successo reale. Nessuna durata minima imposta; interrompere quando dati pronti. Supportare prefers-reduced-motion e stato accessibile non annunciato a ogni punto.

## Layout
Mobile-first 320–430px, test anche tablet e desktop; contenuto centrato e layout desktop adattato, non semplice telefono ingrandito. Contrasto, zoom 200%, tastiera, screen reader, safe areas. Le schermate approvate mostrano dati dimostrativi: correggere eventuali incongruenze (slot già prenotato non disponibile).

## Sprint 02.1 · Dock, calendario e wallet

Il dock allievo resta visibile in ogni percorso interno, compresi acquisto, conferma e rimborso. Il dock insegnante presenta Home, Calendario, Lezioni, Coach e Cassa, con etichetta e indicatore attivo. Le sottosezioni di Cassa scorrono orizzontalmente. Il contenuto riserva spazio per dock fisso, safe area e viewport dinamica. Date e orari mantengono larghezza contenuta e testo da 16 px nei campi.

Il calendario usa una timeline giornaliera, una griglia settimanale con intestazioni e colonna oraria fisse, e un riepilogo mensile selezionabile. Disponibilità, lezioni, corsi e Palla Break hanno sia colore sia etichetta. Palla Break usa lime, prezzo iniziale barrato e indicazione di pagamento diretto. La home allievo usa il saldo nominale e il numero indicativo di lezioni come gerarchia primaria della carta wallet.
