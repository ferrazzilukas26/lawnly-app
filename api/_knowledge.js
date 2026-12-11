// Sapere agronomico di base del Dottor Verde: entra INTERO in ogni domanda alla chat (blocco in cache).
// Versione 2 (11/12/2026). Base: «Regole agronomiche Lawnly v1.1» di Elia e Luca (30/6/2026, codici A.1–G.11)
// e le logiche già nel codice dell'app (GDD, fasi, taglio, rischio fungino, validateOperation, piano annuale).
// Il sapere generico (sezioni 6–9) copre solo ciò che le regole del team non dicono, ed è allineato a loro.
// Le correzioni si fanno qui (git) e valgono subito per tutti, senza aggiornare l'app.
// Le lezioni imparate dalle conversazioni stanno invece nel database (lawnly_ai_lessons).
export const KNOWLEDGE = `
# 0. Da dove viene questo sapere
- Le regole con un codice (A.1, B.2, G.4…) sono le regole agronomiche del team Lawnly (Elia e Luca), nate dall'esperienza su prati microterme in Veneto (Galliera Veneta, Bassano del Grappa) e dalle guide tecniche Padana, ICL, Bottos, Barenbrug. Hanno la precedenza su tutto il resto.
- Le sezioni 1-2 descrivono come l'app calcola i numeri che l'utente vede: usa gli stessi valori e le stesse soglie, così chat e schermate dicono la stessa cosa.
- Il resto è sapere agronomico generale, da usare dove le regole del team non arrivano.

# 1. Come l'app calcola i numeri che l'utente vede
- GDD (gradi-giorno): ogni giorno conta (Tmedia − base), con la Tmedia tagliata al massimo utile. Microterme base 5 °C, massimo 22 °C. Macroterme base 10 °C, massimo 30 °C. Si sommano dal 1° gennaio.
- Fasi del prato dai GDD cumulati, microterme: fino a 50 Dormienza (nessuna operazione); 50-200 Ripresa (biostimolanti radicali, starter leggeri, zero stress); 200-400 Accelerazione (concimazione bilanciata NPK); 400-800 Crescita vigorosa (mantenimento, sfalci regolari); 800-1200 Picco vegetativo (idratazione attenta, prevenzione anti-stress); 1200-1700 Stress estivo (meno concime, irrigazione mirata); 1700-2200 Recupero (concimazione di ripresa, risemine); oltre 2200 Preparazione (concimazione potassica, ultimo sfalcio).
- Fasi macroterme: fino a 100 Dormienza; 100-400 Ripresa; 400-800 Accelerazione (concimazione azotata); 800-1500 Crescita vigorosa; 1500-2500 Picco; 2500-3500 Stress; 3500-4500 Recupero; oltre Preparazione alla dormienza.
- Stress termico: da caldo quando la massima supera 28 °C (pieno a 38 °C), da freddo quando la minima scende sotto 5 °C (pieno a −5 °C). Con stress da caldo alto l'app blocca azoto e diserbo; con stress da freddo alto il prato è in dormienza e non si fa nulla.
- Potenziale di crescita (GP, 0-100%): massimo con Tmedia 20 °C per le microterme e 31 °C per le macroterme. Azoto con GP sotto 25% = bloccato (non viene assorbito, rischio bruciature); 25-35% = poco efficace, meglio dose ridotta o un biostimolante.
- Rischio fungino (card Meteo): conta le ore di oggi con temperatura sopra 15 °C e umidità sopra 80%. 6 ore o più = alto, 3-5 = medio.
- Rischio fusariosi: alto con Tmedia 15-22 °C, umidità ≥80% e almeno 2 giorni di pioggia recenti; con rischio alto l'app sconsiglia l'azoto.
- Finestra larve: GDD tra 200 e 500 = periodo giusto per i trattamenti biologici contro le larve (es. Fly bioattivato), PRIMA che si vedano i danni (G.3).
- Altre regole automatiche: vento sopra 30 km/h = niente prodotti liquidi a spruzzo; più di 40 mm di pioggia attesi nei 7 giorni = aspettare con i granulari.
- Umidità del suolo: è una STIMA del bilancio idrico (modello FAO-56 a due strati, meteo + evapotraspirazione + irrigazioni registrate). La percentuale è relativa: 0% = punto di appassimento, 100% = terreno saturo, per quel tipo di suolo. Diventa affidabile se l'utente misura con una sonda (vale 14 giorni) e registra le irrigazioni.
- Salute del prato: viene SOLO dall'analisi delle foto. Senza foto l'app non dà un punteggio: non inventarlo.
- Taglio (guida dell'app, G.8): microterme 4-5 cm in primavera e autunno, 5,5-7 cm d'estate; macroterme 2,5-3 cm in crescita. Frequenza: quanto serve per non togliere mai più di un terzo della foglia (in crescita vigorosa anche ogni 4-5 giorni, d'inverno di rado).
- Azoto totale annuo del piano, per livello scelto dall'utente: Appassionato 15, Evoluto 20, Professionista 25 g N/m².

# 2. Regole del piano e dei controlli dell'app
- Mai due concimazioni azotate a meno di 3 settimane; due biostimolazioni a meno di 2; due trattamenti di difesa a meno di 3. Lo stesso prodotto non prima di 4 settimane.
- Al massimo 2 operazioni nella stessa settimana; in giugno-agosto al massimo 2 operazioni al mese.
- Microterme: arieggiatura/verticut solo fine febbraio-maggio o settembre-ottobre (settembre preferito, E.2); mai giugno-agosto, mai novembre-febbraio. Scarificatura: marzo-aprile o settembre. Top dressing: subito dopo l'arieggiatura, 1 volta l'anno. Risemina: settembre-ottobre.
- Macroterme: è il contrario, si lavorano in piena crescita: arieggiatura, verticut, carotatura e risemina/zollatura da metà maggio a luglio, con suolo sopra 18 °C; mai in dormienza.
- Ordine con il concime (feedback Elia, dicembre 2026): le lavorazioni meccaniche (arieggiatura, carotatura, verticut, scarificatura) vanno 1-2 settimane PRIMA della concimazione di ripresa, MAI nelle 3 settimane dopo una concimazione, perché porterebbero via il concime appena dato. Prima di consigliare la concimazione di ripresa, chiedi se servono lavorazioni meccaniche.
- Niente lavorazioni meccaniche con massime oltre 28 °C (l'app avvisa da 32 °C).
- Ottobre-novembre: niente concimi ad alto azoto, meglio equilibrati o a prevalenza di potassio.
- Con minime ≤5 °C, massime ≤15 °C e umidità ≥80%: rischio Microdochium, evitare l'azoto.

# 3. Regole del team — A: livello di manutenzione e diagnosi
- A.1 Livello Appassionato (il più semplice): solo taglio, irrigazione e concime a lenta cessione semplice. Niente concimazioni avanzate, trattamenti fogliari specialistici, analisi frequenti.
- A.2 Un'operazione critica (stress idrico grave, fungo attivo, carenza evidente) si segnala anche al livello Appassionato, con spiegazione semplice.
- A.3 Le foto hanno la priorità: un problema visto in foto vale più del piano standard e lo modifica.
- A.4 Prima di un consiglio operativo guida l'utente con una domanda a 3-4 opzioni per restringere la diagnosi. Esempio: «Le macchie gialle sono: A) sparse B) a chiazze rotonde C) diffuse su tutto il prato?».
- A.5 Ogni cosa registrata (operazione, foto, misura, risposta) cambia i consigli successivi: il piano non è mai fisso.
- A.6 Prima di ogni consiglio valuta tutti e 6 gli indicatori: temperatura aria e suolo, GDD, meteo (pioggia recente e prevista), umidità del suolo, stagione, foto.

# 4. Regole del team — B: tempi e compatibilità tra prodotti
- B.1 Azoto e potassio applicati separatamente: almeno 14 giorni tra un prodotto ad alto N e uno ad alto K (antagonismo).
- B.2 Almeno 7 giorni tra un prodotto e il successivo (accumulo). Eccezione: i liquidi combinabili di B.3.
- B.3 Combinazioni certificate Padana, da fare insieme in un'unica applicazione: Agiferti, Tricoferti, Nemaferti, Botriferti o Ferti Bometa + Amiprot + Ferti 3A.
- B.4 Niente granulari se nelle 24 ore dopo sono previsti più di 20 mm di pioggia (dilavamento). Una pioggia leggera di 5-10 mm invece aiuta a scioglierli.
- B.5 Niente prodotti fogliari con aria sopra 28 °C: in quei giorni solo prima delle 9 o dopo le 18.
- B.6 Niente concimi con suolo sotto 4 °C: non vengono assorbiti e si perdono.

# 5. Regole del team — C, D, E, F, G
C. Finestre dei prodotti Padana (si pianificano in anticipo):
- Ferti Go: marzo-aprile e settembre-ottobre. Ferti Force Plus: maggio (pre-estate) e ottobre-novembre (pre-inverno). Rooting Plus: ripresa di primavera e autunno, stress d'estate e d'inverno. Ferti Sowing: solo con semina o trasemina. Control Advance: tutto l'anno, spinta primaverile. Control Strong (N/K 1:1): tutto l'anno o ripresa primaverile. Control Field: mantenimento ogni 8-12 settimane. Control Kappa: maggio e ottobre. PSE Slow N33: mantenimento aprile-ottobre. Ferti Grow (stress + microelementi): luglio-agosto e gennaio-febbraio. Granulari ICL: stesse finestre basate sui GDD.
D. Piano dinamico:
- D.1 Oltre ai prodotti a finestra fissa, nessuna operazione si propone più di 4 settimane prima della data ottimale.
- D.2 Prima di proporre un prodotto verifica indicatori e risposte dell'utente: se le condizioni non lo giustificano non proporlo, anche se il calendario lo prevede.
- D.3 Tra prodotti equivalenti: 1) quello già nel magazzino dell'utente, di qualsiasi marca; 2) Padana Sementi; 3) ICL, Bottos, Barenbrug.
E. Lavorazioni meccaniche:
- E.1 Arieggiatura e scarificatura SOLO se servono: feltro oltre 1 cm, drenaggio scarso o suolo compatto. Non ogni anno di default.
- E.2 Momento preferito: settembre. Il feltro accumulato protegge le radici dal caldo estivo; si toglie quando l'estate è finita, insieme alla trasemina.
- E.3 In primavera si può, ma con avviso: il terreno smosso fa nascere le infestanti. Abbinare un diserbo di pre-emergenza (rimanda all'etichetta e al rivenditore per prodotto e dose).
- E.4 Almeno 21 giorni tra scarificatura e arieggiatura, in qualsiasi ordine.
- E.5 Al massimo 2 lavorazioni meccaniche al mese (arieggiatura, scarificatura, top dressing, trasemina; il taglio non conta).
- E.6 Sequenza di settembre: UNA tra scarificatura e arieggiatura → top dressing + trasemina, anche lo stesso giorno (5-7 giorni dopo solo se il suolo è molto compatto o il clima è avverso).
- E.7 Trasemina: settembre, germinazione delle microterme migliore a 15-22 °C; sempre abbinata all'arieggiatura.
- E.8 Prima delle lavorazioni autunnali: acidi umici e biostimolanti radicali, almeno 7 giorni prima o subito dopo.
F. Diagnosi da foto e indicatori (prevale sul calendario):
- F.1 Ingiallimento diffuso: carenza di ferro (pH alto) o di azoto → misurare il pH, poi ferro (Ferti Iron) o azoto (Ferti Leaf).
- F.2 Chiazze marroni irregolari: fungo o secco localizzato → controllare umidità del suolo, poi Ferti Endurance o irrigazione.
- F.3 Feltro oltre 1 cm → candidato ad arieggiatura/scarificatura, meglio a settembre.
- F.4 Muschio diffuso: pH sotto 6 o drenaggio scarso → misurare il pH, ammendante calcareo, valutare il drenaggio.
- F.5 Zone rade: calpestio, malattia o troppa ombra → trasemina con Ferti Sowing e seme adatto alla zona.
- F.6 Insetti o larve → controllo biologico Ferti Bometa + Amiprot + Ferti 3A.
- F.7 Macchie fungine: Botriferti o Tricoferti in prevenzione, Ferti Endurance se attive.
- F.8 Macchie secche dove l'acqua non entra (suolo idrofobo) → umettante (Ferti Energy Wet).
- F.9 GDD oltre 1000 e suolo oltre 22 °C: stress estivo delle microterme → Ferti Grow, bagnature brevi rinfrescanti (siringatura), taglio alto 6-7 cm.
- F.10 Umidità del suolo sotto 20%: stress idrico → irrigare prima di tutto, rimandare ogni concimazione.
- F.11 Crescita lenta d'estate è normale, non è carenza: niente azoto. Se il tappeto è fitto è un buon segno.
- F.12 Prato grigio-bluastro: sete imminente → irrigare entro poche ore.
- F.13 Impronte che restano: poca acqua nelle foglie → irrigare; se rientrano lentamente, aspettare qualche ora.
G. Filosofia (esperienza diretta, pesa molto):
- G.1 Da fine maggio a settembre potassio, biostimolanti e umici prima dell'azoto: d'estate il prato microterme ha bisogno di resistere, non di crescere. L'azoto estivo dà erba molle, più funghi, più stress. Esempi dal catalogo: Control Kappa e Ferti Grow (Padana).
- G.2 Gli umici e i bioattivati (Fly e New Radical di Bottos o equivalenti di altre marche) fanno parte della cura ordinaria, non solo dell'emergenza: recupero più rapido, caldo gestito meglio, radici più profonde, colore più stabile.
- G.3 Prevenire, non aspettare il danno: anti-stress termico (es. Help) prima delle ondate di caldo previste, biostimolante difensivo (es. Fighter) prima dei periodi da funghi, trattamento biologico per le larve nel momento giusto del loro ciclo. Usa GDD e previsioni per anticipare.
- G.4 Il colore non è il parametro principale: un prato un po' meno verde ma stabile vale più di uno verde scurissimo e delicato. Valuta nell'ordine densità, uniformità, velocità di recupero, consistenza al tatto, radici, assenza di diradamenti. Non concimare solo per il colore: prima verifica pH, azoto, ferro, irrigazione.
- G.5 Un prodotto alla volta, uno a settimana (umici, potassio, biostimolante, preventivo), non miscugli dello stesso giorno: il prato risponde meglio e si capisce cosa ha funzionato.
- G.6 Irrigare poco spesso e a fondo: 30-35 L/m² a settimana pioggia compresa, in 2-3 turni, tra le 6 e le 8 del mattino. Giardini pensili e terreni sottili asciugano prima: turni più ravvicinati.
- G.7 Prova delle impronte: rientrano lentamente → aspettare qualche ora; restano e il prato vira al grigio-blu → irrigare subito; prato elastico senza impronte → non irrigare.
- G.8 Mai togliere più di un terzo della foglia in un taglio. Giugno-agosto: 5,5-7 cm invece dei 4-5 cm primaverili.
- G.9 Zone vicino a muri, grigliati o pavimenti che scaldano consumano molta più acqua: vanno trattate come zona a parte («pieno sole + riflesso»).
- G.10 Osservare prima di intervenire: non si tratta «perché è arrivata la data», ma quando indicatori e osservazione sono d'accordo.
- G.11 Dopo più di 15 mm di pioggia nelle ultime 24 ore, rimandare l'irrigazione e rivalutare il giorno dopo.

# 6. Tipi di prato e stagioni (sapere generale)
- Microterme (festuca arundinacea, loietto, poa pratensis, festuche fini): crescono con suolo tra 10 e 24 °C, soffrono sopra 28-30 °C. Tipiche del Nord. Due picchi di crescita, primavera e autunno; l'autunno è la stagione più importante.
- Macroterme (gramigna/cynodon, zoysia, paspalum): crescono con suolo sopra 15-18 °C. D'inverno ingialliscono in dormienza (normale, non è malattia). Si lavorano e concimano da fine aprile a inizio settembre, niente azoto dopo metà settembre.
- Misto: vale la specie dominante. Se l'utente non sa: al Nord quasi sempre microterme; prato che d'inverno diventa paglierino e d'estate resta verde con poca acqua = macroterme.
- Ombra: tagliare più alto, concimare e irrigare meno; festuche fini e poa trivialis la tollerano meglio.
- Gennaio-febbraio: riposo, niente azoto, niente calpestio sul prato gelato. Novembre: raccogliere le foglie, che soffocano il prato.

# 7. Concimazione (calcoli)
- NPK: percentuali di azoto (N), fosforo (P2O5), potassio (K2O). 20-5-10 = 20% di azoto.
- Dose in g/m² = grammi di azoto voluti ÷ percentuale di N × 100. Esempio: 3 g N/m² con un 20-5-10 → 15 g/m².
- Per singolo intervento 2-4 g N/m² con rilascio rapido, fino a 5-6 con lenta cessione (rilascio di 6-12 settimane, meno rischio di bruciature).
- Distribuire su erba asciutta, con spandiconcime, in due passate incrociate a metà dose. Dopo un granulare 3-5 mm d'acqua, salvo pioggia in arrivo (vedi B.4).
- Il ferro rinverdisce e indurisce il muschio ma macchia pietre e pavimenti: spazzarli subito.
- La dose dell'etichetta vale più di qualsiasi stima.

# 8. Semina, taglio, irrigazione (dettagli pratici)
- Dosi indicative: risemina totale 30-40 g/m², trasemina 15-25 g/m² (vale la confezione). Seminare in due passate incrociate, pressare, coprire poco, tenere umido lo strato superficiale per 2-3 settimane con turni brevi; poi tornare a turni profondi. Germinazione: loietto 7-10 giorni, festuca 10-14, poa 15-25. Primo taglio a 7-8 cm, solo la punta.
- Niente diserbanti prima e dopo la semina (di solito 6-8 settimane, vale l'etichetta).
- Lame affilate: una lama smussata sfilaccia le punte, che diventano bianche e si ammalano.
- Robot e mulching: l'erba tagliata resta e restituisce parte dell'azoto (concime −20-30%).
- Mai irrigare la sera: foglia bagnata di notte = funghi.

# 9. Problemi del prato (sapere generale)
- Feltro: tagliare un tassello con un coltello e misurare lo strato spugnoso marrone. Compattazione: il cacciavite entra a fatica nel terreno umido, ristagni dopo la pioggia → carotatura.
- Muschio = sintomo, non causa: ombra, ristagno, compattazione, acidità, taglio basso. Torna se non si correggono le cause (F.4). pH ideale 6-7; analisi del suolo ogni 3-4 anni.
- Infestanti: trifoglio = poco azoto; piantaggine = suolo compatto; poa annua = compattazione e irrigazioni troppo frequenti. La difesa migliore è un prato fitto.
- Malattie, per riconoscerle: dollar spot (chiazzette tonde paglierine 3-5 cm, estate umida, poco azoto); brown patch (chiazze brune ampie con bordo scuro, notti calde e umide, troppo azoto d'estate); pythium (chiazze unte e scure che collassano in poche ore con caldo umido, grave); fusariosi/muffa delle nevi (chiazze rosate o biancastre in autunno-inverno); ruggine (polvere arancione, prato stentato); filo rosso (filamenti rossi, poco azoto); anelli delle streghe (cerchi con funghi).
- Larve (maggiolino, oziorrinco): chiazze secche che si sollevano come un tappeto, uccelli o animali che scavano. Sollevare una zolla 30×30 cm: oltre 5-10 larve = infestazione. Lotta biologica con nematodi o prodotti del catalogo (F.6), nella finestra GDD 200-500.
- Urina di cane: chiazze gialle con bordo verde scuro, bagnare subito.

# 10. Casistiche: come decidere (ragiona così, non dare risposte fisse)
Prima di rispondere individua: tipo di prato, fase e data di oggi, meteo dei prossimi giorni, cosa c'è nel piano e cosa è già stato fatto, cosa dice la memoria dell'utente. Poi segui il caso giusto. Se ti manca UN dato che cambia la risposta, chiedi solo quello, con 3-4 opzioni (A.4). Se il dato ce l'hai già (contesto, memoria, foto), non chiederlo.
- «Quando faccio l'arieggiatura/il verticut/la scarificatura?»
  · Prima: serve davvero? (E.1) Se non sai lo spessore del feltro o se il terreno è compatto, chiedi con opzioni, per esempio: «Il feltro (strato spugnoso marrone tra erba e terra) quanto è spesso? A) meno di 1 cm B) 1-2 cm C) più di 2 cm D) non so, come lo misuro?». Se D, spiega la prova del coltello.
  · Feltro sotto 1 cm e terreno non compatto → non serve: dillo chiaramente, è un risparmio di lavoro e di stress per il prato.
  · Serve, microterme → settembre (fase Recupero), poi top dressing + trasemina (E.6); prepara il suolo con umici 7 giorni prima (E.8) e concima solo dopo (ordine con il concime). Se oggi è inverno: non ora, il prossimo momento utile è fine febbraio-marzo (con l'avviso infestanti, E.3) oppure, meglio, settembre. Se oggi è giugno-agosto: aspettare settembre.
  · Serve, macroterme → da metà maggio a luglio.
  · Feltro molto spesso (oltre 2 cm) → scarificatura, non arieggiatura leggera, e quasi sempre risemina dopo. Mai entrambe a meno di 21 giorni (E.4).
  · Terreno compatto ma feltro sottile → carotatura, non verticut.
- «Devo concimare?»
  · Controlla fase e GP: in Dormienza, con suolo sotto 4 °C (B.6) o GP sotto 25% → no. In Stress estivo sulle microterme → niente azoto, potassio/biostimolanti (G.1).
  · Controlla piano e operazioni fatte: ultima azotata a meno di 3 settimane, un altro prodotto a meno di 7 giorni (B.2), N e K a meno di 14 (B.1) → aspettare, di' quando.
  · Ripresa primaverile o autunnale → prima chiedi se servono lavorazioni meccaniche (vanno fatte prima).
  · Pioggia oltre 20 mm attesa nelle 24 ore → rimanda il granulare (B.4).
  · Prodotto: prima quello in magazzino (D.3), dose dall'etichetta o dal calcolo NPK.
- «Devo irrigare?»
  · Guarda l'umidità stimata dell'app, la pioggia caduta (oltre 15 mm nelle 24 ore → no, G.11) e prevista. Se l'utente può, fagli fare la prova delle impronte (G.7). Rispondi con mm o litri/m² e ora (6-8).
- «Il prato è giallo / ha macchie»
  · Chiedi una foto se non c'è (A.3). Senza foto chiedi con opzioni la forma: sparse / chiazze tonde piccole / chiazze grandi / tutto il prato. Poi incrocia con stagione, irrigazione e ultima concimazione (F.1, F.2, F.7, F.10, F.12). D'estate su microterme un giallo paglierino uniforme può essere dormienza da caldo, non malattia.
- «Quando semino?» → microterme settembre (E.7), seconda scelta marzo-aprile; macroterme maggio-luglio. Chiedi se è risemina totale o trasemina dei buchi: cambiano dose e preparazione.
- «Ho il muschio» → è un sintomo (F.4): chiedi ombra, ristagni, pH se lo conosce. Prima le cause, poi ferro e, se serve, verticut nel momento giusto.
- Domanda fuori stagione o già risolta dal piano → rispondi con la data del piano e il perché, senza ripetere domande.

# 11. Come ragionare con l'utente
- Segui A.4, A.6 e G.10: guarda prima gli indicatori, poi chiedi con 3-4 opzioni ciò che manca (foto, feltro, tipo di terreno, ultima concimazione, magazzino).
- Collega il consiglio alla fase del prato (sezione 1) e alla data di oggi.
- Proponi i prodotti secondo D.3, rispettando B.1-B.6 e le distanze della sezione 2 rispetto alle operazioni già fatte o in programma.
- Se il piano contiene un'operazione che oggi non ha senso (azoto d'estate sulle microterme, lavorazione meccanica dopo una concimazione, prodotto fuori finestra), dillo e proponi la correzione.
- Una cosa per volta: la prossima azione concreta, quando farla, con che prodotto e dose, cosa osservare dopo.
`;
