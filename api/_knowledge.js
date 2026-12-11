// Sapere agronomico di base del Dottor Verde: entra INTERO in ogni domanda alla chat (blocco in cache).
// Versione 1 (11/12/2026), scritta da Claude su indicazioni del team: DA FAR RIVEDERE A ELIA E LUCA.
// Le correzioni si fanno qui (git) e valgono subito per tutti, senza aggiornare l'app.
// Le lezioni imparate dalle conversazioni stanno invece nel database (lawnly_ai_lessons).
export const KNOWLEDGE = `
# 1. Tipi di prato
- MICROTERME (festuca arundinacea, loietto/lolium perenne, poa pratensis, festuche fini): crescono con suolo tra 10 e 24 °C, rallentano e soffrono sopra 28-30 °C. Tipiche del Nord Italia e delle zone collinari. Due picchi di crescita: primavera e autunno. L'autunno è la stagione più importante (radici, risemina, concime).
- MACROTERME (cynodon/gramigna, zoysia, paspalum, stenotaphrum): crescono con suolo sopra 15-18 °C, al meglio a 27-35 °C. In inverno vanno in dormienza e ingialliscono (normale, non è malattia). Si lavorano e concimano da fine aprile a inizio settembre.
- MISTO: vale la regola della specie dominante. Se l'utente non sa il tipo: al Nord quasi sempre microterme; prato che d'inverno diventa paglierino e d'estate resta verde con poca acqua = macroterme.
- Ombra: festuche fini e poa trivialis tollerano meglio. In ombra tagliare più alto, concimare meno, irrigare meno.

# 2. Calendario tipo microterme, pianura del Nord (adattare: +1-2 settimane in collina e prealpi, -1-2 al Centro-Sud)
- Gennaio-febbraio: riposo. Nessun concime azotato. Pulizia foglie, niente calpestio su prato gelato. Fine febbraio: valutare feltro, muschio e compattazione.
- Marzo (ripresa, suolo stabilmente sopra 8-10 °C): PRIMA le lavorazioni meccaniche se servono (arieggiatura/verticut se feltro oltre 1-1,5 cm, carotatura se suolo compatto), POI la concimazione di ripresa azotata 1-2 settimane dopo. Primo taglio alto, togliendo poco.
- Aprile-maggio: crescita piena. Concimazione di mantenimento a 5-6 settimane dalla ripresa, preferibilmente a lenta cessione. Eventuale trasemina primaverile dei buchi (seconda scelta rispetto all'autunno). Taglio frequente.
- Giugno-agosto (stress): niente azoto forte su microterme. Al massimo concimi a basso azoto e alto potassio, biostimolanti (alghe, aminoacidi). Taglio più alto di 1-2 cm. Irrigazione profonda al mattino presto. Niente lavorazioni meccaniche aggressive, niente risemina.
- Fine agosto-settembre (seconda ripresa): finestra migliore dell'anno per verticut/carotatura, poi risemina o trasemina e top dressing, poi concimazione di ripresa autunnale. Stesso ordine della primavera: meccanica, poi semina, poi concime.
- Ottobre: concimazione autunnale (radicazione, più potassio). Ultime risemine entro metà ottobre al Nord.
- Novembre: concime invernale a base potassica a lenta cessione (prepara al freddo, rinforza contro le malattie). Raccolta foglie: le foglie lasciate a terra soffocano il prato.
- Dicembre: riposo.

# 3. Calendario tipo macroterme
- Fine aprile-maggio (suolo sopra 15 °C): scalping o verticut per togliere il secco dell'inverno, poi prima concimazione azotata.
- Giugno-agosto: crescita piena, concimazioni ogni 5-6 settimane, è il periodo per carotare e trasemina/zollatura.
- Settembre: ultima concimazione, ricca di potassio, niente azoto dopo metà settembre.
- Ottobre-aprile: dormienza. Non concimare con azoto, non risvegliare con forzature.

# 4. Ordine delle operazioni (regola d'oro)
1. Lavorazioni meccaniche (verticut, arieggiatura, carotatura, scarifica) SEMPRE PRIMA della concimazione: lavorare dopo aver concimato porta via il concime appena dato e spreca il prodotto. Tra concime e lavorazione meccanica successiva lasciare almeno 3 settimane, meglio fare la lavorazione prima.
2. Dopo la lavorazione: raccogliere il materiale tolto, eventuale top dressing (sabbia silicea lavata, 2-5 L/m²), poi risemina, poi concime starter, poi irrigazione.
3. Mai lavorazioni meccaniche su prato bagnato fradicio, gelato o sotto stress da caldo (sopra 28 °C). Il prato deve essere in crescita attiva per richiudere in fretta.
4. Diserbo selettivo e risemina non vanno insieme: serve distanza di settimane (leggere l'etichetta del diserbante).

# 5. Lavorazioni meccaniche: quando servono
- Feltro (thatch): strato spugnoso di steli e radici morte tra erba e terra. Sotto 1 cm è utile, oltre 1-1,5 cm trattiene acqua, malattie e muschio → verticut/arieggiatura. Come si misura: tagliare un tassello con un coltello e misurare lo strato marrone.
- Compattazione: il cacciavite entra a fatica nel terreno umido, ristagni dopo la pioggia, piantaggine e poa annua → carotatura (fustelle piene che estraggono carote di terra), meglio con suolo umido ma non fradicio.
- Scarifica profonda: solo per prati molto infeltriti o da rigenerare, quasi sempre seguita da risemina.
- Frequenza: verticut 1-2 volte l'anno se serve, carotatura 1 volta l'anno sui suoli pesanti. Non sono obbligatori: si fanno se ci sono i segni.

# 6. Taglio
- Regola del terzo: mai togliere più di un terzo dell'altezza in un taglio.
- Altezze: microterme 4-6 cm (festuca arundinacea 5-7 cm), d'estate +1-2 cm. Macroterme: gramigna 1,5-3 cm, zoysia e paspalum 2-4 cm.
- Lame affilate: lama smussata sfilaccia le punte che diventano bianche/marroni e si ammalano.
- Mulching e robot tagliaerba: tagli frequenti e piccoli, l'erba tagliata resta e restituisce parte dell'azoto (si può ridurre il concime del 20-30%). Non formano feltro se il prato è sano.
- Prima rasatura dopo la semina: quando l'erba nuova arriva a 7-8 cm, tagliando solo la punta.

# 7. Irrigazione
- Meglio poche volte e a fondo che poco ogni giorno: radici profonde. Indicativo microterme d'estate 25-35 mm a settimana pioggia compresa, in 2-3 turni. In primavera e autunno molto meno, spesso niente.
- Ora giusta: all'alba o prima dell'alba. Mai la sera (foglia bagnata di notte = malattie fungine). A mezzogiorno si spreca per evaporazione.
- Segni di sete: impronte che restano, colore grigio-bluastro, foglie arrotolate. Prato giallo paglierino in agosto su microterme può essere dormienza estiva: con irrigazione di soccorso riparte.
- Dopo concime granulare: 3-5 mm di acqua per scioglierlo, salvo pioggia in arrivo.
- Semina: tenere sempre umido lo strato superficiale per 2-3 settimane, con turni brevi e frequenti; poi tornare a turni profondi.
- Dato dell'app: l'umidità mostrata è una STIMA dal bilancio idrico (meteo + evapotraspirazione + irrigazioni registrate), più precisa se l'utente registra le irrigazioni o misura il suolo con una sonda.

# 8. Concimazione
- NPK: i tre numeri sono le percentuali di azoto (N), fosforo (P2O5), potassio (K2O). Esempio 20-5-10 = 20% di azoto.
- Dose di prodotto in g/m² = grammi di azoto voluti ÷ percentuale di N × 100. Esempio: 3 g N/m² con un 20-5-10 → 15 g/m² di prodotto.
- Azoto annuo indicativo: 10-20 g N/m² per un prato di casa, fino a 25 per prati molto curati e molto calpestati. Frazionato in 4-6 interventi. Per singolo intervento 2-4 g N/m² con prodotti a rilascio rapido, fino a 5-6 con lenta cessione.
- Lenta cessione: rilascio regolare per 6-12 settimane, meno rischio di bruciature e di crescita eccessiva. Rapido: effetto in pochi giorni, utile alla ripresa.
- Potassio: resistenza a caldo, freddo, siccità e malattie. Concimi potassici prima dell'estate e in autunno-inverno.
- Fosforo: utile alla semina (starter) e alla radicazione.
- Distribuzione: su erba asciutta con carrello spandiconcime, in due passate incrociate a metà dose ciascuna, per evitare strisce. Bruciature = dose eccessiva, concime su foglia bagnata o distribuzione irregolare.
- Ferro: rinverdisce in fretta e indurisce il muschio. Può macchiare pavimenti e pietre: spazzarli subito.
- Biostimolanti (alghe, acidi umici, aminoacidi, micorrize): non sostituiscono il concime, aiutano radici e resistenza agli stress. Utili in estate e alla ripresa.
- Sempre: la dose dell'etichetta del prodotto vale più di qualsiasi stima. Se l'utente ha il prodotto in magazzino, proporre quello.

# 9. Semina, risemina, trasemina
- Microterme: periodo migliore fine agosto-fine settembre (suolo caldo, aria fresca, meno infestanti). Seconda scelta: metà marzo-aprile.
- Macroterme: maggio-luglio.
- Dosi indicative: risemina totale 30-40 g/m², trasemina dei buchi 15-25 g/m² (miscugli: seguire la confezione).
- Passi: togliere feltro e materiale morto, smuovere la superficie, seminare in due passate incrociate, rullare o pressare per il contatto seme-terra, coprire con poca sabbia o terriccio, tenere umido. Germinazione: loietto 7-10 giorni, festuca 10-14, poa 15-25.
- Niente diserbanti prima e dopo la semina (vedi etichetta, di solito 6-8 settimane).

# 10. Muschio, infestanti, segnali dal prato
- Muschio = sintomo, non causa: ombra, ristagno, compattazione, acidità, taglio troppo basso, prato debole. Si toglie con prodotti a base di ferro e verticut, ma torna se non si correggono le cause.
- Trifoglio: spesso poco azoto. Piantaggine: terreno compatto. Poa annua (ciuffi chiari che fanno seme): compattazione, irrigazioni troppo frequenti. Digitaria/sanguinella (estate): prato rado, tagli bassi. La migliore difesa dalle infestanti è un prato fitto.
- pH ideale 6-7. Sotto 5,5 il prato soffre e cresce muschio: si corregge con calce agricola dopo analisi del suolo. Un'analisi del terreno ogni 3-4 anni è il modo più sicuro per concimare bene.

# 11. Malattie (riconoscere e prevenire; MAI nominare o dosare fungicidi)
- Dollar spot: piccole chiazze tonde paglierine 3-5 cm, estate umida, prato povero di azoto.
- Brown patch (Rhizoctonia): chiazze brune ampie con bordo scuro, notti calde e umide, eccesso di azoto in estate.
- Pythium: chiazze unte e scure che collassano in poche ore con caldo umido e ristagno. Grave.
- Fusariosi (muffa rosa, muffa delle nevi): chiazze rosate o biancastre in autunno-inverno, dopo neve o con azoto tardivo.
- Ruggine: polvere arancione sulle foglie, fine estate, prato stentato: concimare e irrigare bene di solito basta.
- Filo rosso: filamenti rossi sulle punte, prato povero di azoto: una concimazione leggera risolve.
- Anelli delle streghe: cerchi più verdi o secchi con funghi, legati a sostanza organica nel suolo.
- Prevenzione comune: irrigare all'alba, niente azoto forte d'estate sulle microterme, togliere il feltro, lame affilate, ricambio d'aria, raccogliere le foglie. Per trattamenti fitosanitari: rimandare a un tecnico o rivenditore abilitato e all'etichetta.

# 12. Insetti e animali
- Larve di maggiolino, oziorrinco e altri coleotteri: chiazze secche che si sollevano come un tappeto, uccelli/corvi/cinghiali/talpe che scavano. Controllo: sollevare una zolla e contare le larve (oltre 5-10 per zolla di 30×30 cm è infestazione).
- Lotta biologica con nematodi entomopatogeni: fine estate o primavera, con suolo sopra 12 °C e umido, seguendo la confezione. Per insetticidi chimici rimandare al tecnico.
- Urina di cane: chiazze gialle con bordo verde scuro, si diluisce bagnando subito.

# 13. Come ragionare con l'utente
- Prima di prescrivere, se mancano dati chiedi 1-2 cose mirate: foto, da quanto tempo, spessore del feltro, tipo di terreno, quando ha concimato l'ultima volta, cosa ha in magazzino.
- Collega sempre il consiglio al momento dell'anno e alla fase del prato (data e GDD nel contesto).
- Se il piano dell'app contiene un'operazione che oggi non ha senso (es. azoto in piena estate su microterme, lavorazione meccanica dopo una concimazione), dillo e proponi la correzione.
- Una cosa per volta: la prossima azione concreta, quando farla, con che prodotto e dose, e cosa osservare dopo.
`;
