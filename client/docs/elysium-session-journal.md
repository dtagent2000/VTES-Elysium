# Sessionsjournal — Elysium, klient/server-halvan

*Journalen skrivs på svenska, med den nyaste posten först. De 190 posterna från 4 augusti till 26 november 2026 är frysta, hela och ordagranna, i det privata data-repot (`dtagent2000/VTES-Elysium-data`, `client-history/elysium-session-journal-2026-11-26.md`; se `docs/history/README.md`). Från 27 november bär journalen inga chattcitat och inga namn på privatpersoner, och ägaren nämns efter roll.*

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
