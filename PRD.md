# Product Requirements Document
## 1. Visione
Rendere la prenotazione di lezioni private più comoda del messaggio WhatsApp o dell'accordo a voce. L'insegnante controlla il proprio tempo e gli incassi; l'allievo prenota autonomamente. Mobile-first, personalità editoriale tennistica, nessuna installazione obbligatoria.

## 2. Utenti
- Visitatore: informazioni, disponibilità pubblicate, prodotti attivi, gift card.
- Allievo autenticato: proprie prenotazioni, crediti, acquisti, storico, preferenze, consensi.
- Titolare famiglia: gestisce profili autorizzati, anche minori, pagamenti e crediti condivisi.
- Admin: unica insegnante iniziale; controllo completo delle configurazioni e operazioni autorizzate.
- Assistente admin: suggerimenti, non titolare di autorizzazioni autonome.

## 3. Perimetro
### V1.0 — Gestionale
| ID | Requisito | Accettazione |
|---|---|---|
| F01 | Sito pubblico responsive e PWA | Navigabile senza installazione; CTA verso disponibilità |
| F02 | Login Google; alternativa email da validare | Sessione persistente, logout, recupero accesso |
| F03 | Calendario admin | Vista giorno/settimana/mese, creazione e modifica eventi |
| F04 | Ricorrenze | Corso circolo non prenotabile, giorni/orari, periodo, eccezioni; modifica singolo/futuri/serie |
| F05 | Disponibilità | Pubblicazione esplicita, durata, luogo, buffer, blocchi personali e allenamenti |
| F06 | Prenotazione | Selezione allievo, slot, riepilogo prezzo/credito, conferma atomica |
| F07 | Spostamento/disdetta | Regole configurabili; admin può intervenire con motivazione e notifica |
| F08 | Pacchetti | Prezzo, numero ore, validità, visibilità, regole di consumo configurabili |
| F09 | Stripe | Checkout singolo e pacchetti; webhook verificati; nessun credito prima del pagamento confermato |
| F10 | Abbonamenti | Rinnovo automatico, crediti per ciclo, sospensione/disdetta e insoluti; Flex o Fixed se abilitati |
| F11 | Famiglia | Profili individuali e crediti condivisi autorizzati; separazione tra famiglie |
| F12 | Gift card | Acquisto anche per terzi, codice univoco, riscatto controllato, scadenza configurabile |
| F13 | Promozioni | Pubbliche o individuali, slot specifici, validità e cumulabilità configurabili |
| F14 | Dashboard economica | Incassi, rimborsi, ore erogate, crediti residui, ricavi previsti distinti dagli incassi |
| F15 | Notifiche | Conferme, modifiche, annullamenti, promemoria via email; SMS opzionale dopo validazione |
| F16 | Sincronizzazione calendario | Export ICS e integrazione Google Calendar da validare; nessun dettaglio privato pubblico |
| F17 | Documentazione fiscale | Registro pagamenti, export e integrazione fiscale da definire con commercialista |
| F18 | Link diretto | Deep link a slot/prodotto, preservato dopo login; verifica disponibilità e autorizzazione |
| F19 | Consensi | Informative versionate, marketing separato e revocabile, tutela minori |
| F20 | Maltempo/imprevisti | Selezione multipla, sospensione, annullamento, ripristino credito o recupero, notifica |
| F21 | Lista d'attesa | Preferenze orarie/luogo/preavviso, offerte compatibili, assegnazione atomica |
| F22 | Il tuo score | Storico lezioni e ore svolte, senza valutazioni tecniche |
| F23 | Admin configurabile | Prezzi, durate, prodotti, disponibilità, testi, sedi, regole, notifiche e feature flag senza deploy |

### V1.1 — Assistente gestionale AI
- Riepilogo giornaliero e settimanale, saturazione, crediti in scadenza, rinnovi, obiettivi economici e limite ore lavorative.
- Suggerisce promozioni per slot vuoti e clienti abituali, inattivi o potenziali abbonati usando dati pertinenti.
- Suggerisce destinatari della lista d'attesa e recuperi; prepara bozze di comunicazioni.
- Ogni promozione, invio, modifica prezzo, rimborso o modifica calendario richiede approvazione esplicita admin.
- Nessun punteggio fidelity pubblico o diritto automatico a sconti.
- Risposte basate su dati verificabili, motivazione, log e budget API configurabile.

### V1.2 — A bordo campo
Assistente deterministico, non LLM. Menu contestuale con domande preimpostate: prenotare, prima disponibilità, weekend, ripetere ultima lezione, spostare, annullare, crediti, acquisti, maltempo, contatto umano. Mostra dati autorizzati e naviga alle schermate reali con filtri. Nessun campo libero, nessun costo LLM lato allievo. Conferme e mutazioni restano nei flussi ordinari.

### Fuori perimetro
Fidelity a punti sospesa; coppie/gruppi da discutere con insegnante; diario tecnico futuro; WhatsApp Business e telefonia futura; presenze, roster e recuperi corsi circolo rinviati. Il corso circolo è solo evento ricorrente non prenotabile.

## 4. Flussi
### Prenotazione
Home → Prenota → giorno e orario → conferma (credito disponibile) → Game, Set, Match! → dettagli/aggiungi al calendario. Se non ci sono crediti: riepilogo prezzo e checkout. Slot temporaneamente riservato durante checkout; scadenza e recupero dei pagamenti tardivi da gestire. Mai confermare due allievi sullo stesso slot.
### Famiglia
Se più profili, selezione beneficiario prima della conferma; titolare vede solo profili autorizzati. Il credito viene addebitato al portafoglio scelto.
### Abbonamento
Scelta formula → condizioni e rinnovo espliciti → checkout → attivazione via webhook → emissione crediti una sola volta per ciclo. Fixed riserva appuntamenti solo entro capacità verificata; gestire mesi con cinque settimane, festività e pause.
### Imprevisto
Admin seleziona lezioni → anteprima conseguenze → conferma → aggiornamento stato, ledger e notifiche. Recuperi proposti, non assegnati senza conferma salvo regole concordate.
### Lista d'attesa
Preferenze → disponibilità compatibile → offerta con scadenza → prenotazione atomica; niente garanzia finché non confermata.

## 5. Schermate
Pubblico: home, lezioni, formule, gift card, come funziona, contatti, privacy/condizioni.
Allievo: home, prenota, dettaglio lezione, crediti/acquisti, score, A bordo campo, profilo/famiglia, notifiche.
Admin: dashboard, calendario, allievi, prodotti/prezzi, abbonamenti, promozioni, lista attesa, incassi/documenti, AI/approvazioni, impostazioni.

## 6. Obiettivi e collaudo
Allievo autenticato con crediti: prenotazione entro 15 secondi come target da misurare; prossima lezione e saldo visibili dalla home; percorso abituale massimo tre interazioni ove possibile. Test con persone di età differenti senza istruzioni. Accessibilità WCAG 2.2 AA come obiettivo, focus visibile, testi chiari, nessun caricamento artificiale. Misurare tasso di prenotazione autonoma, completamento, errori, riempimento slot e rinnovi senza profilazione invasiva.

## 7. Decisioni aperte
Nome, foto, qualifiche, tariffe, sedi/campi e responsabilità di prenotazione campo; durata e stagionalità; preavviso disdette, scadenza crediti, rimborsi, no-show; condizioni abbonamenti e gift card; fiscalità e autorizzazioni del circolo; modalità Google Calendar; SMS; contatti, privacy, minori e retention. Tutte le tariffe demo sono fittizie. Non pubblicare né incassare prima di validazione.

## Sprint 02.1 · Revisione commerciale demo

Il wallet a valore nominale sostituisce le ore residue nel prototipo. Le formule possono erogare crediti decimali, con bonus e scadenza. La lezione ordinaria accetta wallet o pagamento diretto. Palla Break richiede il pagamento diretto senza cumulo. Pacchetti, promozioni, offerte private, gift card e omaggi confluiscono in Cassa. L'area allievo mostra saldo, acquisti e movimenti. La gestione di lezione comprende motivazione, storico, assenze, completamento e scelta di rimborso. L'area insegnante comprende Home, Calendario, Lezioni, Coach e Cassa. Le condizioni di cancellazione dell'allievo restano da validare. I dettagli sono in [BUSINESS_RULES.md](BUSINESS_RULES.md).
