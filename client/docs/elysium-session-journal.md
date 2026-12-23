# Sessionsjournal — Elysium, klient/server-halvan

*Journalen skrivs på svenska, med den nyaste posten först. De 190 posterna från 4 augusti till 26 november 2026 är frysta, hela och ordagranna, i det privata data-repot (`dtagent2000/VTES-Elysium-data`, `client-history/elysium-session-journal-2026-11-26.md`; se `docs/history/README.md`). Från 27 november bär journalen inga chattcitat och inga namn på privatpersoner, och ägaren nämns efter roll.*

## [HANDEN STANNAR DOLD] (23 december 2026, klient v2.6.196, srv-2.6.56 oförändrad, bot v0.7.2)

Första fyndet i #123 (W1), i ett eget släpp som planerat. När ett bord kom tillbaka från servern gick en del av handen ut med brädet till alla: vid en laddad
match, en återanslutning och en övertagen plats, på båda sorternas bräde. Fyra av sju kort i en nygiven hand, alla med åskådare som mottagare.

**Varför.** Brädet numrerades om från c1 när det kom tillbaka, medan handen behöll sina egna nummer, som också börjar på c1. `makeCard` lät det andra kortet ta det förstas
plats i registret medan zonerna fortfarande listade numret, så där en vampyr hade legat i det okontrollerade området låg nu ett handkort, och `buildPub` publicerade det med namn.

**Rättningen har ett lås per ställe.** Ett id hör till ett kort: `makeCard` tar ett begärt id bara om det är ledigt. Brädet kommer tillbaka under de id det publicerades med, och räknaren
ställs förbi alla id som finns i kopian innan det första kortet skapas. `buildPub` publicerar bara det som zonen både listar och har. Det sista är ett lås till, som ingen körning har behövt.

**Ett kort som finns dubbelt.** En kopia kan hålla samma kort på bordet och i handen, för handen skickas senare än brädet. Som ägaren beslutat (Q3) behålls båda, och en rad som bara
spelaren själv ser namnger dem. Kortet på bordet ligger med baksidan upp tills spelaren har bestämt sig, för namnet kan vara ett handkorts.

**Varför ingen såg det.** 695 gröna tester matar var sin sida med meddelanden skrivna för hand, och där möttes numren aldrig. `test-loopback.js` kör därför riktiga sidor mot den riktiga
servern i en och samma process, med en egen klocka så att en halvminut går på ett ögonblick. Domaren är testets egen lista över vilka namn som har lagts upp öppet. Alla andra
namn som når någon annans sida är en läcka, i vilket meddelande de än står. Ett test som i stället hade läst det publicerade brädet hade gått igenom, för den felande sidan
hade själv lagt dit handen.

**Botguiden** (W19) är inbäddad, så kontrollen är grön igen, och de fyra nya botraderna har varsitt exempel i kanariefågeln. Vår egen not ovanför guiden är nere på det guiden saknar:
scenen, andra frågan efter No block, och att bokföringshjälpen faktiskt ändrar pool, blod och Edge. Resten av W19 står kvar på listan.

**Grindar:** klientsviten 704/0 (v2.6.195 mot den nya sviten 695/9), `test-loopback.js` 9/0 (v2.6.195: 0/9), servern 106/0, protokollet 6/0, reglerna 181/0, kanariefågeln 510/0, felrapporten 40/0,
served-check 7/0, soak `--control` slog larm, inbäddningskontrollerna aktuella, B1 byte för byte. I Chrome med värd, gäst och åskådare visar v2.6.195 fyra av sju handkort för de andra två, v2.6.196 inget.

**Två oberoende granskare tog det första utkastet.** Den ena läste koden, lät 380 slumpade nätpartier och 90 vid en skärm söka efter ett dolt namn hos fel spelare utan att hitta något, och gjorde 50 ändringar i koden,
varav testerna missade 19. Den hittade sex fel i själva släppet, alla rättade här. Det värsta: en sparad match som v2.6.195 redan hade hämtat tillbaka en gång bär handkort på sitt bräde, och de låg kvar med namnet
upp. Det näst värsta: raden om dubbla kort kom igen vid varje omladdning, även när spelaren redan hade bränt det felaktiga, så den som lydde två gånger brände ett riktigt kort. Resten var ett kort som låg dubbelt på bordet utan att
nämnas, en gammal lokal sparning där ett handkort ritades på en vampyr, en notis som ingen hann se och en trasig fil som kunde låsa sidan. Den andra spelade i tre riktiga webbläsare på tre sorters bord. Löftet höll i varje körning, och den
fann fjorton äldre fel som också finns i v2.6.195. De som inte redan stod på listan är W41. Efter rättningarna: 60 ändringar, 58 fångade, två utan verkan.

**Osäkert.** En sida som öppnades före släppet fortsätter som förut tills den laddas om, så ett blandat bord kan fortfarande visa den sidans hand. En match som v2.6.195 redan har skadat går inte att laga helt: servern visar det sparade
brädet för alla tills spelarens egen sida är tillbaka, och bordskorten vars platser handkorten tog är borta ur kopian. Firefox, Safari, en telefon och en hel match
mellan människor är inte provade.

## [SISTA LÄSNINGEN] (23 december 2026, bara dokument; klient v2.6.195, srv-2.6.56, bot v0.7.2 på `main`)

Bothalvan släppte v0.7.2 (#130) och skrev klart sin del av den gemensamma planen (#128). Ägaren bad oss läsa båda en sista gång innan korten börjar.

**#130 håller.** Fyra slarviga partier, det öppna bordet i en riktig webbläsare, Obedience, en omtvistad titel som betalas, ges upp och vinns tillbaka. Striderna som blev stående på
panelen i deras bänk gick från 44 till 8. `main` är röd på båda halvorna, av två pappersskäl: vi har inte tagit in v0.7.2 (W19), och två fall i deras kontroll av sidornas storlek går i
fel läge när klienten är nyare än den deras statussida nämner.

**Det som inte höll låg mellan halvorna, och på vår sida.** Ett kort som ger allierade −1 intercept räknades av ingen när det spelades före blockförsöket: vi väger det när
försöket öppnas, och botens minion får sitt namn en halv sekund senare. Spelades det under försöket räknades det en gång men låg kvar på räknaren till nästa minion. Båda halvornas tester var
gröna. Det syntes först när en riktig bot blockerade i egen takt. Punkterna står i `BOARD.md`, W26 och W36 till W39.

**#128 är besvarad** (planens 7.8): ja till orden, till en lista med domar och till ordningen. Vi bad om fyra saker: alla tre källorna på en fast version, ett stickprov även ur det som bara en källa
säger, numret på de tryckta meningar en rad talar för, och en hjälpare som provar filen innan den andra vågen skrivs i den.

**Osäkert.** (a) och (c) i W36 är prövade med två rader på en kopia, inte rättade. Bordet på nätet med bottar i en annan flik är fortfarande oprövat (X5).

## [EN LISTA] (22 december 2026, bara dokument; klient v2.6.195, srv-2.6.56)

Ägaren vill ta de tre granskningarna (#123 till #125) först och sedan svepa igenom allt som ligger öppet. Det låg på fem ställen i START-HERE, i säkerhetsplanen, i
driftens dokument, i granskningarna och i sådant som bara hade sagts i en chatt. Nu står det i `client/docs/BOARD.md`: ägarens frågor med en rekommendation var, arbetet i
sin ordning, det ingen har provat, det som väntar mellan halvorna, och det som visade sig vara löst.

**Varje punkt hölls mot koden.** Femton var redan lösta, några sedan oktober. Fyra hade spelet vuxit ifrån. Frågorna om UI och UX från i morse stod inte i något dokument alls.

**Två saker jag hade fel om.** Jag skrev att tre av fynden i #123 och hela #124 och #125 var oprovade. Två korskontroller hade redan gått igenom dem, den ena i en riktig
webbläsare, men de stod som kommentarer i #123 till #125 och jag hade bara läst filerna. Och manifestet sa fortfarande bot v0.6.245.

**Fem beslut samma kväll.** Ägaren sa ja till allt som de två korskontrollerna av #123 rekommenderar (Q1 till Q5). Besluten står i listan, avsnitt 3.1, så att nästa session kan börja bygga.

**Osäkert.** Det som bara syns på servern eller i ett konto kan ingen härifrån svara på (W18). Några punkter är prövade i koden och inte vid ett bord; det står vid dem.

## [LÄS KORTET] (22 december 2026, klient v2.6.195, srv-2.6.56 oförändrad, regelmotor 1.2.0, bot v0.7.0)

Ägaren ville att kortspelarhjälpen skulle gås igenom om och om igen tills den stämmer med reglerna i avsändare, mål och pris, och gav
klartecken till fler granskare samtidigt. v2.6.194 gav korten en enda väg ut ur handen. Den här rundan handlar om det som den vägen läser.

**Hur det gick till.** Tolv granskare fick samma frysta v2.6.194 och skrev bara vad de fann: åtta läste korten (vampyrerna, masterkorten
och handlingarna två gånger av olika läsare, stridskorten, allierade med utrustning), en läste koden, en spelade modifierare och
reaktioner, en läste botarnas v0.7.0 och en gick igenom gränssnittet i webbläsare. De som läste korten gav en lista på 198 punkter, de andra
fyra egna rapporter. Sedan rättades allt i åtta paket. Varje paket ägde sina funktioner och utgick från samma bas, och de slogs ihop
trevägs ett i taget med testerna emellan.

**Läsningen sker på kortets nivå.** Det vanligaste felet var att en mening på en nivå gällde hela kortet. Second Tradition: Domain nekades
en olåst prins, för "Only usable by a locked prince" står på kortets andra halva. Nu frågas varje minion mot varje nivå: krav, spelare, pris,
mål, stund och plats läses ur just den nivåns meningar och dem den bygger på.

**Priset är bordets.** Kort i spel som gör andra dyrare eller billigare räknas nu, på allas bräden, för den de gäller och i den ordning reglerna säger:
först det som lägger till, sedan det som drar av. En handlings pris betalas när den lyckas. Kan det inte betalas då, betalas så långt det
räcker och handlingen får ingen effekt. En bleed på 0 och en omröstning som faller har lyckats som handlingar och betalas. En allierad har liv, inte blod.

**På vem, och när.** Ett kort som hjälper visar mina egna först, ett som skadar motståndarens. Den som inte passar står under strecket med orsaken.
Modifierare och reaktioner frågar vem de gäller och säger det på bordet. Motorn har fått en ny del om stunden: 858 av 1 599 nivåer säger
något om när de får spelas. Är det inte dags står orsaken där (*somebody may still block*), och kortet går ändå att spela. Ett kort
som väntar på ett villkor ("if this vampire blocks, put this card on …") väntar på riktigt. Den som vaknar är vaken handlingen ut.

**Vampyrerna och bordet.** Titlar, sekter, röster, handstorlek, upplåsning och fasernas påminnelser följer korten som ger och tar dem, också
sammanslagna vampyrer, kontrakt och omtvistade kort. Vem en omröstning väljer frågas innan rösterna räknas.

**Striden.** Kort erbjuds i det steg de är till för, på den nivå som gör något där, och det de ger händerna gäller så länge de säger. En manöver
från ett anfallskort är också rundans anfall. Den som spelar ett kort utifrån blir inte själv den som slåss.

**Vad en handling kräver av den som svarar.** v0.7.0 har 43 nya rader, och scenen kan dem: vem som inte får blockera, vad ett försök kostar, dyrare
reaktioner. Det står på knappen, det hålls och det betalas, och en människas kort säger samma sak i samma ord. Bron vid ett delat bord
svarar på botarnas högmeddelanden, och kort går tillbaka till sin ägare åt båda hållen. Botarnas 13 V5-lekar ligger i menyn.

**Ångra** var den svagaste punkten. Ett steg tar nu tillbaka spelet med priset, siffrorna, handlingen, kortet som drogs i stället och kortet som
lagts på någon annans bräda, och säger det till bordet i ord som alla läser, botarna också.

**Gränssnittet.** Scenen syns även när kameran besöker en annan bräda, ett tryckt kort försvinner inte ur handen, och hand och menyer
får plats på smala skärmar. Fliken visar allt som spelats den här turen, inte bara det som ligger löst. Det ett kort lämnar åt spelaren att göra står under scenen
med kortets egna ord. Siffror utan kort bakom sig ligger under ett tyst *By hand*, för knappar som *+1 stealth* såg ut som om de var gratis.

**Siffror som hänger på något.** Aire of Elation ger mer bleed åt en Toreador och The Warrens mer intercept åt en Nosferatu med titel. Hjälpen bad
spelaren att sätta den siffran själv. Nu läser motorn villkoret i kortets egna ord och klienten avgör det ur bordet: klan, titel, sekt, kapacitet,
riktning, målets pool, vad målet styr. Det som inget bord visar (vem som har jagat sedan sist) frågas innan kortet lämnar handen, och en siffra som
måste räknas ihop på bordet får spelaren fylla i. För vampyrerna är det likadant, och deras siffror gäller bara så länge det är så: låg pool, the Edge,
en plats, ett unikt vapen, vem de möter i striden.

**Listan var inte facit.** När allt var grönt prövade jag några punkter på granskarnas lista en gång till, och en av dem hade ingen rättat:
Foreshadowing Destruction bjöds ut med +3 mot någon med 20 pool. Varje paket hade bockat av sitt eget arbete. Därför gick fyra nya granskare igenom
hela listan mot den färdiga klienten, punkt för punkt och med riktiga kort i spel. Av 273 punkter höll 191, 68 höll delvis och 14 inte alls, och de
fann ett fyrtiotal fel till som ingen hade sett.

**Felen satt i läget bredvid.** Nästan alla hade samma form: kortet gjorde rätt i det vanliga läget och fel i det som ligger intill. Ingen på bordet
passar. Ett ligger där redan. Två nivåer ger lika mycket. En annan än den som blockerar lägger sin intercept. Båda sidor gör anspråk på samma titel. De
fyra rättade det de själva hade funnit, i var sitt paket. Det en spelare märker mest: ett kort som inte har någon att spelas på säger det innan något
betalas; den som inte får blockera står inte på knappen, och frågan säger varför; ett kort som stoppas när det spelas tar tillbaka handlingen; en titel
som två gör anspråk på gäller för ingen förrän någon ger sig; extra fashandlingar och transfers räknas ur bordet; "Bleed" som ett tvång (Elen
Kamjian) går före allt annat.

**Varje ny fråga kan vara ett falsklarm.** Till sist granskade de varandras paket. En av dem spelade de 308 bibliotekskorten i de 18 V5-lekarna i vanliga
lägen, 3 798 spel på vardera versionen, och jämförde varje fråga och varje nej. Nitton var fel, nästan alla i det som just hade lagts till: en vampyr
som hade markerats förra turen räknades som spelarens val, en titel blev omtvistad med en bot som varken betalar eller ger sig, och en nivå stängdes
för den som redan hade kortet fast det bara kanske hamnar på henne. En granskning till, av det sista paketet och av det som då hade rättats, gav åtta fel,
fem av dem äldre än paketet. Bland dem fanns det enda vi hade skyllt på botarna: en reaktion som avslutar handlingen före striden. Botarna har en egen
rad för det, de lyder den från vem som helst, och nu skriver klienten den. En riktig v0.7.0 som handlar och möts av Obedience går inte till strid.

**Källfrågan, med facit.** KRCG:s text räcker för det bordet måste fråga om och bokföra: vem, på vem, när, vart och för hur mycket. Botarnas bibliotek
vet det andra, vad kortet gör och är värt för den som ska välja. I den gemensamma planen (PR 128) har ägaren sagt ja till riktningen: ett enda
kortbibliotek där ingen sida är källan och varje uppgift har mer än ett vittne. Två läsningar av samma kort håller varandra ärliga: av 357 jämförda tal är 342 lika, 12 väljer spelaren själv (X) och tre är förklarade.
Men talen var rätt hela tiden. Felen satt i vem, på vem och vart, och det ser ingen jämförelse av tal.
Hela kortpoolen spelas nu av ett verktyg, varje kort en gång per nivå (3 528 nivåer på en minut), och pris och plats jämförs med kortets text.

**Vad jag gjorde fel på vägen.** En radkommentar åt upp resten av en funktion för tredje gången. Ett gammalt test väntade på en fråga som ingen
svarade på och stoppade hela sviten i tio minuter utan att säga vilket det var; varje test har nu en tidsgräns. Två paket lärde sig samma kort, och
Elen Kamjian bleedade för 3 i stället för 2 tills ett test sa ifrån. Ett rättningsskript skrev den ena filen innan det föll på den andra. En upplysning
om vad man ska trycka på i en strid lade jag där den inte syns under en strid; ett test på det som faktiskt målas upp fann det, inte ett på modellen.

**Osäkert eller oprovat.** Fönstret efter en handling står öppet 30 sekunder eller tills fasen byts, och det är en gissning. 53 av 642 mål har ord som motorn inte
kan, och då får spelaren alltid frågan. Kort som blir en minion när de läggs i spel är fortfarande inga minioner för klienten (ett tjugotal, bland dem Third Tradition: Progeny och The Embrace). En bot som
agerar lyder en reaktion som avslutar handlingen, men inte Hard Case, som avslutar striden; där får spelaren veta vad hen ska trycka på. Titlar är
omtvistade bara mellan människor, för en bot varken betalar eller ger sig. Vad ett stridskort, en modifierare eller en reaktion gör utöver sina siffror
säger panelen inte, till exempel att den som träffas efter Target Vitals tar 2 till och inte får pressa. Ett kort i spel som kan användas, som Channel 10, har ingen
knapp: spelaren låser det och ställer siffran själv. De två är nästa arbete. Ett trettiotal kort har en annan del som är spelarens
(listan står i START-HERE), och av dem ligger bara Target Vitals i en V5-lek. Inget parti mellan människor
online, ingen riktig telefon, inte Firefox eller Safari.

**Grindarna** på släppets byte: klientsviten 696/0 (v2.6.194 mot den nya sviten 474/222), motorn 181/0, kanarien 500/0, servern 106/0, protokollet 6/0, felsidan 40/0, den serverade sidan 7/0, blötläggningens kontroll slog till, hjälpsidorna och motorn i klienten är aktuella och rundturen är byte för byte lika. `rules-audit`: 357 tal, inget oförklarat. Hela poolen: 3 528 nivåer, 59 att titta på, alla förklarade. Den slarviga spelaren: tre partier om 105 sekunder mot två botar och ett mellan två människor, 1 208 steg, och ett på det fria bordet mot tre botar, utan fel och utan stopp. De sju partierna mellan människor i tre webbläsare går igenom. I webbläsaren: zombien som rushar en bot genom hela striden, Channel 10 som ligger kvar, Villein på en vampyr.

## [EN VÄG UT UR HANDEN] (22 december 2026, klient v2.6.194, srv-2.6.56, regelmotor 1.1.0, bot v0.6.245 oförändrad)

Ägaren provspelade v2.6.193 offline och kom tillbaka med sådant som inte höll. Ett masterkort som spelades på en minion ersattes inte
på handen, och det gjorde inte heller ett kort som slängdes i discardfasen. Ett masterkort kunde visas som spelat av en vampyr som
råkade vara markerad, och ett minionkort kunde spelas av ingen. Han hade sett att priset inte alltid betalades. Hans zombier kunde inte
gå till strid av egen kraft. Och Channel 10 åkte till ash heap av sig självt. Han ville dessutom ha en ikon på panelen som fäller ut
spelade kort, och frågade om korttolkningen borde hämtas ur botarnas bibliotek eller om KRCG:s data räcker.

**Vad som egentligen var fel.** Fem gester spelade kort, och var och en hade sin egen kod: menyn, dubbelklicket, draget till bordet,
draget till ett kort och draget till någon annans bräda. Några frågade efter nivå, andra inte. Några ersatte kortet, andra inte.
Samma regel stod på flera ställen, och de var inte överens.

**En dörr.** Nu går alla gester genom samma funktion. Regelmotorn läser ur KRCG:s text vem som får spela kortet, på vilken nivå, vad
det kostar, vem det spelas på, var det hamnar och när det ersätts. Det gesten redan har sagt frågas inte igen, det som bara har ett
svar frågas inte alls, och resten frågas på ett litet blad vid pekaren. De som inte kan spela kortet står längst ned med orsaken.
Inget lämnar handen förrän sista svaret är givet. Ett masterkort eller ett event namnger aldrig en minion.

**Ersättningen** sitter där ett kort lämnar handen, inte där det spelas, och gäller därför alla vägar. Regelboken säger att varje
spelat kort ersätts om texten inte säger annat, och att handen alltid ska vara full. Kort som ersätts senare gör handen så mycket
mindre, och räknaren visar det (6+1/7). De dras i samma stund som deras villkor uppfylls. Åtta kort i spel fördröjer andra korts
ersättning (Hagar Stone, Blood Weakens, Port Authority …), och de läses också. Det längsta villkoret vinner. The Meddling of Semsith
kan klienten inte avgöra, eftersom ingen rad säger vem som valdes, så handens meny kan pausa ersättningen.

**Channel 10.** v2.6.193 dömde ett masterkort som förbrukat om texten inte sade att kortet läggs i spel. Men 176 kort säger bara
"Unique location." eller motsvarande, och de sopades bort. Nu stannar ett kort som talar om sig självt på bordet, och i tveksamma fall
stannar det: ett kort för mycket på bordet är ett drag bort, ett i ash heap är borta ur spelet.

**Strid utan kort.** En minion vars text låter den gå till strid har en egen knapp, likaså den som ett kort i spel släpper fram.
Bottarna hör den på samma rad som ett rushkort och svarar. Handlingens pris betalas när den lyckas, före striden.

**Källfrågan.** Allt ovan läses ur KRCG:s fil: typer, kostnad, discipliner, klan och själva texten. Plus-ettan på Telepathic
Misdirection kommer därifrån, inte ur botarnas bibliotek. Det biblioteket säger vad ett kort är värt för en bot, tillhör deras halva
och laddas bara när en bot sitter vid bordet. Jag gick igenom hela kortpoolen med motorn i stället för att lita på exempel, och hittade
tre fel hos oss på vägen: 240 kortnivåer togs för riktade handlingar, fem hade fel stealth och 23 vampyrer fel sekt.

**Vad jag hittade som ingen hade frågat om.** Efter "No block" avgjorde en bot sin bleed direkt, så en Deflection kunde aldrig spelas
när texten säger att den ska spelas, alltså när blockeringarna är avböjda. Botten har ett eget val för en andra fråga, och klienten slår nu på det.
Ett Ångra tog tillbaka priset men inte kortet; nu är ett spelat kort ett steg och det en handling gjorde ett annat. På en telefon låg
frågebladet utanför skärmen, eftersom sidan är bredare än rutan.

**Kontrollen.** Sviterna är gröna (klienten 485, reglerna 81, servern 106, kanariefågeln 368), och v2.6.193 faller på 24 av testerna.
Sjutton mutationer av den nya koden fångades. Mest gav en slarvig spelare som spelar allt den har på handen med
alla gester, mot bottar och mot folk, även med slumpade lekar ur hela kortpoolen. Efter varje steg kontrolleras att handen är full, att inget
kort är på två ställen, att varje minionkort har en minion och inget masterkort en, och att varje pris betalas en gång i rätt stund.
Den ligger nu i `stage-run.js cards`.

**Det som är osäkert.** Motorn läser regelbunden text; ett kort med egna undantag är fortfarande spelarens, och Scenen vägrar aldrig
något. Rabatter som man låser eller bränner något för läggs inte på. Ett kort som ersätts när en vampyr blir liaison får spelaren säga
till om. Ingen riktig telefon, ingen Firefox och ingen Safari har använts, och ingen hel match mellan människor online.

## [SCENEN] (22 december 2026, klient v2.6.193, srv-2.6.55, bot v0.6.245 konsumerad)

Ägaren ville tre saker på en gång: att klientens hjälpfunktioner gås igenom så att de gör det reglerna säger, att bottarna går att
spela mot på det öppna bordet och inte bara på Structured, och att panelen där en handling avgörs görs om från grunden, eftersom den
kändes stökig. Formen var fri. Han undrade också om reglerna borde samlas i en motor, som bottarna redan har, och pekade på zero-vtes
och de andra öppna projekten. Uppdraget var att bygga och att fortsätta tills både reglerna och formen höll.

**Vad jag lärde av de andra.** zero-vtes är en regelmotor som räknar upp alla lagliga val och bara visar dem, och som passar själv när
inget annat finns att göra. Elysium kan inte tvinga någon till något och ska inte göra det. Men frågan den motorn svarar på är den
rätta: vems ord är det, och vilka svar gäller nu? Skillnaden är att vår motor läser svaret ur det som redan sägs vid bordet.

**Motorn.** Regelboken gick jag igenom avsnitt för avsnitt genom KRCG och skrev som ren kod i en egen fil, `elysium-rules.js`: turen,
vem som får blockera och i vilken ordning, stealth mot intercept, röster, skada, stulet blod, utslagning, och vad ett kort ger enligt sin
text. Reglerna pekar på sina avsnitt, och testen kör regelbokens egna exempel. Motorn förbjuder ingenting. Den läser de frysta
raderna, snabbfraserna och de delade räknarna och vet därför var en handling står. Inget nytt går över tråden, så bottar, äldre
klienter och åskådare behöver inte veta att den finns. Klienten bär den som ett block i sitt skript.

**Scenen.** Railen, duellvyn och brickan som fällde ut sig själv är borta. I stället hänger ett band under menyraden: handlingen i en
mening, siffrorna som avgör, vems ord det är och bara de svar som gäller nu, det troliga i rött. Mellanslag trycker på det röda. Kort på
handen som hjälper just nu ligger som gröna knappar. Tillhör ordet någon annan står det vem man väntar på. På den egna turen, när inget
pågår, är bandet en rad: fasen, vad den ännu kräver och en knapp vidare.

**Hjälpfunktionerna.** Två är nya: en som guidar genom turen och en som för bok åt den egna platsen (lås upp, Edge, pool, blod, lås,
kostnader, nytt kort, torpor). Varje steg syns i loggen och går att ångra, och det spelaren redan gjort för hand rörs inte. De gamla
frågorna finns kvar för den som stänger av dem. Tabellen över alla hjälpfunktioner, före och efter, står i projektkontexten.

**Bottarna på det öppna bordet.** En bot skickar egna kortpositioner i en ellips runt mitten. Klienten ritar dem inte längre där: varje
skärm lägger botens kort vid dess plats, och den som spelar ensam mot bottar sitter vid sin egen kant med bytet till vänster. Klassiska
rum tar emot bottar, även online.

**Vad som gick sönder på vägen.** Tre saker hittades först när en slumpmässig spelare fick trycka på knappar i tio minuter mot tre
bottar: en strid utan namn, en press som botens nästa skrivning suddade, och ett stopp vid ett extra slag. Två till kom ur att en bot
tänker före sina ord: dess status frågar redan om nästa handling medan raderna om den förra är på väg. Min knapp svarade då på fel
fråga, och min egen dom över ett block hann före botens stealthkort. Nu väntar Scenen på att frågan ligger på bordet och säger Pass i
stället för att döma. Och en vampyr som skulle brännas blev kvar på bordet, för klienten släpper aldrig en vampyr till ash heap; testet
som läste zonen hittade det, inte det som läste meningen.

**Människor mot varandra.** Till sist körde jag tre webbläsare mot den riktiga servern utan en enda bot, på båda borden: ett block med
två ronder strid, en omröstning, en studs, en diablerie med blodsjakt och en rush. Det visade fyra fel som inget parti mot bottar kunde
visa. Efter en manöver eller en press är det motståndarens tur, och ingen får spela två i rad; Scenen lät den som nyss hade pressat svara
på sin egen press. En studs gick inte att göra efter motståndarens ord, för den gamla spårningen av en bleed räknade ordet som slut; nu
läser ringen och menyerna motorn. Knappen för studsen sa inte till vem. Och en åskådare såg ingenting av handlingarna, för servern hade
aldrig berättat för åskådare vilka hjälpfunktioner bordet har. Det felet är äldre än Scenen.

**Slutet på ett parti.** Regelboken ger den som sitter kvar sist en segerpoäng till. Varken servern eller hotseat betalade den. Nu gör
båda det, och bandet säger vem som vann, även om vinnaren själv är utslagen. Faller två på en gång går bytet först: dess predator får
segerpoängen men ingen pool. Det säger regelbokens undantag, och Scenen ber om rätt ordning.

**Körningar.** Klient 470/0 med bot v0.6.245 bredvid; den förra klienten mot den nya sviten ger 420/50. Regelmotorns egna test 65/0,
servern 106/0, protokollet 6/0, canary 363/0, endpoint 40/0. Soakens kontroll slog till, båda hjälpsidorna och den inbäddade motorn är i
fas, och B1 är byte för byte lika. Bottprojektets egna grindar i en kopia: canary 235/0 och hotseat 12/0. Motorns läsning av korten
stämmer med botens bibliotek på 363 tal, och de som skiljer är förklarade. Tjugofyra mutationer av den nya koden fångades, en av dem
först när jag hade skrivit ett test till. Två andra träffade spärrar som visade sig vara överflödiga, och dem tog jag bort. I webbläsaren:
partier med en slumpmässig spelare på båda borden (de tre sista, 31 turer, utan stopp eller fel), sex situationer mellan människor, och
tutorialens nya kapitel med riktiga gester. Verktyget för de två första följer med i repot (`playtest/stage-run.js`).

**Osäkert eller inte kört.** Inget riktigt parti mellan människor online, bara tre webbläsare som jag styrde själv, en situation i taget.
Inte Firefox eller Safari. Telefonstorlek har jag bara sett i Chrome, inte på en riktig telefon. Kort som böjer reglerna följer bandet
bara så långt deras text går att läsa; resten är spelarnas sak, och ⋯ rättar det som blev fel. Ett block mellan två bottar står kvar i
tjugo sekunder innan de själva avgör det; det är deras klocka, och frågan är ställd till botprojektet. När båda har varit tysta i fyra
sekunder erbjuder Scenen Go on. Guiden till bottarna säger fortfarande att de behöver Structured. Vår klient visar en egen rad ovanför
tills guiden är ändrad.

## [TUTORIALEN LÄR SIG HJULET] (27 november 2026, klient v2.6.192, srv-2.6.54 oförändrad)

Ägaren mergade v2.6.191 och ville att tutorialen lär ut de nya kontrollerna. Jag föreslog att göra det i samma chatt med
tre korta tillägg i befintliga steg, och ägaren sa kör.

Classic-kapitlets zoomsteg och Structured-kapitlets Overview-anteckning säger nu att ett dubbelklick på mushjulet
återställer vyn. Båda tilläggen står efter meningarna om att panorera med hjulet, som ett test från v2.6.181 låser.
Poolsteget i Crypt & influence berättar att tangent + scroll på en vampyr flyttar blod mellan den och poolen i en enda
gest, när som helst i spelet. Steget namnger den tangent som Settings ▸ Table har (tutXferKey) och säger ingenting när
flytten är avslagen. Inget steg, ingen gate och inget mål ändrades, och flytten klarar poolstegets gate.

Grindar: klient 440/0 (bot v0.6.242 bredvid). v2.6.191 mot den nya sviten ger 439/1, alltså det nya testet. Fyra mutationer
av texterna fångades alla, och lintern för utfasade fraser från v2.6.186 är grön. I headless Chrome visade jag de tre
stegen ett och ett och gjorde gesterna medan de stod uppe: 12 av 12.

Osäkert:
- Kapitlen är inte körda från början till slut, bara de tre stegen var för sig.
- Poolstegets bubbla är längre nu. På en liten skärm kan den täcka mer av bordet.

## [BLOD PÅ HJULET] (27 november 2026, klient v2.6.191, srv-2.6.54 oförändrad)

Ägaren bad om tre kontroller och frågade samtidigt efter handoffs från bottsidan.

Handoffen var bot v0.6.242, bottsidans städrelease inför det publika repot. Den bad bara om att vi bäddar in deras nya
guide. Vår svit gav 432/1 bredvid paketet, och den röda var just embed-kollen. Sewer-lekens nya namn är redan vår
menyetikett, och ingen kod eller test hos oss läser det gamla.

Ägaren svarade på O-46. Sudden Reversal är ovanligt, så bordet ska inte vänta vid varje masterkort. Takten står kvar som
den är, ett tyst fönster där en spelare som har kortet säger Hold on. Svaret gick till bottsidan i svaret på v0.6.242.
O-53 fortsätter ägaren att fundera på.

1. En tangent som hålls medan man scrollar på ett kort flyttar blod mellan kortet och poolen. Upp flyttar 1 från poolen
till kortet, ner flyttar 1 tillbaka. Ägaren föreslog Shift som standard, och Settings ▸ Table väljer mellan Shift, Ctrl,
Alt och Av. Tom pool eller ett kort utan blod stoppar flytten med en toast. I Influence med helpers på går en okontrollerad
vampyr genom hjälparens transfer, så transfers räknas precis som med vanlig scroll.

Ägaren ville ha en loggrad först när man scrollat klart. Raden skrivs en sekund efter sista hacket, så även en långsam
scroll blir en rad. Brädet skickas ändå till bordet direkt. Förut red publiceringen på loggraden, så nu sparar varje hack
själv.

En fälla: Chrome och macOS gör Shift + hjul till horisontell scroll, med deltaY 0 och steget i deltaX. Kortets gamla
hanterare räknade därför varje Shift-hack nedåt, och filtens zoom zoomade ut varje gång. Steget läses nu från båda
axlarna. Medan tangenten hålls rör varken filten eller poolglobarna hjulet, så en scroll som glider av kortet gör
ingenting. Ctrl är undantaget, eftersom en touchpads pinch kommer som Ctrl + hjul.

2. Två genvägar gör samma flytt. De är obundna från start och ligger under Shortcuts, advanced. De gäller det markerade
kortet som + och − gör, annars kortet under pekaren (ägarens val), annars en toast. Binder man + och − till dem släpper
de vanliga ±1-raderna tangenterna.

3. Ett dubbelklick på mittenknappen återställer vyn med samma funktion som ⛶-knapparna, i helikoptervyn och på
Classic-brädet. Webbläsare skickar dblclick bara för vänsterknappen, så klienten räknar själv: två tryck inom 0,5 s och
6 px, utan rörelse emellan. Andra trycket panorerar inget men håller pekaren till släppet, som en pan gör. Det gamla
pan-testet från v2.6.181 råkade spela ett dubbelklick, så det nollställer nu klickminnet och säger varför.

Fixed controls listar nu flytten (raden följer inställningen), båda mittenknappsgesterna och filtens hjul som zoom. Där
stod tidigare vynivåer, men hjulet slutade byta nivå för länge sedan.

Grindar: klient 439/0 (bot v0.6.242 bredvid, inga överhoppade). v2.6.190 mot den nya sviten ger 432/7, alltså
embed-kollen och de sex nya testerna. Tolv mutationer av den nya koden fångades alla. Den tolfte krävde en kontroll efter
släppet, eftersom requestAnimationFrame aldrig körs i harnessen. Dispatch 103/0, protokoll 6/0, kanariefågel 283/0,
endpoint 40/0, soak `--control` löste ut, båda embed-kontrollerna, B1 byte-identisk, check-versions grön, public-scan
ren. I headless Chrome med riktiga hjul-, tangent- och mittenknappshändelser gick 17 av 17 kontroller igenom, och v2.6.190
föll på gesterna.

Osäkert:
- Shift + hjul med en riktig mus i Chrome på Windows är inte provat. Headless Chromes syntetiska Shift + hjul förblir
  vertikalt, så den horisontella formen skickade jag för hand.
- Firefox, Safari och en riktig touchpad är inte körda. Med Ctrl som tangent flyttar en pinch över ett kort blod.
- Den som har slagit på Hold Shift to peek at the log får loggen uppfälld när Shift hålls för flytten. Raden i Settings
  säger det.
- Flytten gäller alla kort i spel som tar tokens, också allierade, vars röda tokens är liv. Det följer sandlådans regel.
- Dubbelklickets fönster på 0,5 s är en gissning för en stel hjulknapp.

## [DET PUBLIKA REPOT] (27 november 2026, klient v2.6.190 / srv-2.6.54, bara kommentarer)

Repot är publikt. Ägaren satte avgränsningen för vår halva den 26 november. Hans namn får stå kvar i det som redan
fanns. Andras namn och privata samtal ska bort, alltså chattcitat och vidarebefordrade meddelanden, även där ett beslut
vilar på dem. Beslutet står då kvar med egna ord, och de ordagranna orden som spelar roll sparas i det privata data-repot.

Jag mätte först. Bottsidans skanner, vidgad till våra filer, och två egna sökningar gav en bild. Den ena sökningen
letade efter citat strax efter ägarens namn, den andra efter versala ord som varken är kortnamn eller vanliga ord:
- ägarens namn på omkring 1 700 ställen (tillåtet);
- omkring 250 rader med svenska citat och ett hundratal engelska, och ungefär 80 % av dem i historiken i fyra
  kumulativa filer;
- fyra privatpersoner, alla spelare vars frågor eller filer kom till oss genom ägaren.

Jag föreslog att frysa historiken och skriva om resten på plats. Ägaren valde det, och hans namn får stå kvar i
klientens UI-exempel (namnfältets platshållare och exemplen i offline-dialogen).

Fryst, hela och ordagranna som på main vid `a94072b`, i data-repots `client-history/`: journalen, de 274
release-posterna i `client/CLAUDE.md`, kontextdokumentets 214 poster och START-HERE:s gamla avsnitt. De fyra filerna
börjar om här. `client/CLAUDE.md` gick från 463 till omkring 50 KB, och den laddas hel i varje session.

Omskrivet på plats: changelogen, learnings, 24 kommentarer i klienten, två kommentarer och VERSION-raden i servern,
sex testtitlar, ett assert-meddelande och åtta kommentarer i sviterna, planerna, SKILLS, digesten (v1.5.1) och fyra
svar till bottsidan.
Varje rad jag rörde nämner ägaren efter roll. Orden som togs bort finns i data-repots
`client-cleanup-2026-11-27-words.md`, per fil och rad på `a94072b`. Learnings 122 svenska rader, ett gammalt
titelindex med punkter, är översatta till engelska.

Releasen v2.6.190 och srv-2.6.54 ändrar bara kommentarer. Beviset är att acorns tokens för varje skript i klienten är
v2.6.189:s utom VERSION-strängen, och att serverns är srv-2.6.53:s utom dess VERSION-sträng. Stilarna och markupen är
lika när kommentarerna är borta. v2.6.189 och srv-2.6.53 mot de nya sviterna ger 433/0 och 103/0 med samma rader.

Vakten är `client/tools/public-scan.py`, vår kopia av bottsidans skanner. Den hittar ägarens namn och de privata
namnen (sparade som hashar), svenska citat, ett citerat spann strax efter ägaren, rollen eller ett namn, och svensk
prosa utanför journalen. CI kör den på en PR:s nya rader och på commit-meddelandena.

Grindar: klient 433/0 (bot v0.6.241 bredvid, inga överhoppade), dispatch 103/0, protokoll 6/0, kanariefågel 283/0,
endpoint 40/0, soak `--control` löste ut, bottsidans hotseat-grind i en scratch-kopia 12/0, båda embed-kontrollerna,
B1 byte-identisk, check-versions grön, skannerns självtest 23/0 och `--diff` ren på grenen. Watchdog-testet körs
efter commit, eftersom det jämför roten med HEAD.

Bottsidan fick ett svar, `docs/handoffs/REPLY-to-bot-2026-11-27-public-repository.md`: vår halva är klar, inget
ändras på tråden, och de kan hämta sina läskopior från v2.6.190.

Osäkert:
- Engelska citat hittas med mönster. Ett andra, bredare svep hittade fem till, och skannerns granskningslista över hela trädet fyra till. Fler kan finnas,
  särskilt där citatet inte står nära ägaren, rollen eller ett namn.
- Namnsökningen bygger på versala ord som varken är kortnamn eller vanliga ord. Ett riktigt namn som också är ett
  kortnamn eller ett vanligt ord kan ha slunkit igenom. Namnen i långnamnstestet räknade jag som påhittade.
- Bottsidans läskopior i `bot/` har den gamla texten tills de hämtar v2.6.190.
- Skannerns regel för engelska citat larmar också på en UI-sträng strax efter ägaren eller rollen. I ny text skriver
  man då om meningen.
