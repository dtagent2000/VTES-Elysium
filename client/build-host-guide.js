/* Elysium: the Host Guide, and the program that makes it.

   The guide IS this file: change the words in CONTENT, raise VERSION and DATE, and build. Never edit the .docx by hand
   (v1.9 was, and its generator said v1.8 for three months): the client suite reads the .docx and compares every line of
   it with CONTENT, the settings with the Create game dialog, and the numbers with the server's own constants.

     NODE_PATH=$(npm root -g) node build-host-guide.js     (needs the `docx` package; writes the file beside this one)

   A release copies the .docx to the repository's root with the rest. */
'use strict';
const path = require('path');
const VERSION = '2.0', DATE = '23 December 2026';
const FILE = path.join(__dirname, 'Elysium_-_Host_Guide.docx');
const TITLE = 'Version ' + VERSION + '  \u00b7  ' + DATE + '  \u00b7  A digital table for Vampire: The Eternal Struggle';
const FOOT = 'Elysium \u2014 Host Guide v' + VERSION + '  \u00b7  page ';

/* One entry per block: ['h1', text], ['h2', text], ['p', text], ['li', text], ['table', [first column's share, ...], rows].
   **bold**, *italic* and `a command` inside a text. A table's first row is its head. */
const CONTENT = [
  ['h1', 'Overview'],
  ['p', 'The Elysium server is one file, elysium-server.js. It needs Node.js and nothing else. It holds the rooms, shuffles and deals, keeps every library, crypt and hand away from the other players, and passes on what happens at the table. It **also serves the game itself**: whoever opens the server\u2019s address in a browser has the table at once, in the version that fits the server.'],
  ['p', '**You may not need one.** Elysium runs a public table at elysium.cards: open it, press *Create game*, share the room\u2019s name, play. A server of your own is for a club night without internet, a circle that wants to stay private, or a tournament. What this guide says about a new game, the lobby and the game itself is true at the public table too.'],
  ['p', '**Lite and Full.** The small *Lite | Full* switch in the corner of the start card decides how much Elysium shows. A first visit lands in Lite. Whatever this guide marks *(Full)* is there in Full only.'],
  ['p', '**Several players at one screen?** That needs no server either: *Play offline* on the start card (Full).'],

  ['h1', 'Installation & start'],
  ['li', 'Install **Node.js** (the LTS version) from nodejs.org, with the installer\u2019s own choices.'],
  ['li', 'Download Elysium from github.com/dtagent2000/VTES-Elysium and keep the files together in one folder. The server needs elysium-server.js, elysium-vtes-bord.html and start-elysium.bat. For bots, add elysium-bot.js, elysium-cardfx.json, elysium-twd-profile.json and elysium-twd-archetypes.json (START-HERE-BOTS.html explains them).'],
  ['li', 'Double-click **start-elysium.bat**. A window opens and says where the table is. Leave it open while you play; Ctrl+C saves the rooms and stops the server.'],
  ['p', '**start-elysium-guided.bat** does the same, but first asks for a password for the whole server, an admin password (the *server referee key*), whether only the holder of that key may create rooms, and whether you play through a tunnel. Press Enter to go without a password; the other two questions want a Y or an N.'],
  ['p', 'By hand, on any system: `node elysium-server.js [port] [clientfile]`. The port is 8123 if you name none.'],
  ['p', '**Never double-click the .js file itself on Windows.** An old part of Windows then tries to run it and stops with \u201cInvalid character, line 1\u201d, in the language of your system. The .bat file is there to avoid this.'],
  ['p', 'The window shows, among other things, **Local** (the table on your own machine), **Network** (the address you share) and **Client** (the file that is served to the players).'],

  ['h1', 'Hosting on macOS & Linux'],
  ['li', 'Install **Node.js** (LTS) from nodejs.org, or with a package manager: `brew install node` on a Mac, `sudo apt install nodejs` on Debian and Ubuntu.'],
  ['li', 'Keep start-elysium.sh (and on a Mac start-elysium.command) in the same folder as elysium-server.js and elysium-vtes-bord.html.'],
  ['li', 'On Linux, run `bash start-elysium.sh`. On a Mac, double-click start-elysium.command; the very first time, right-click it and choose Open. If it still refuses, run `bash start-elysium.sh` in Terminal.'],
  ['li', 'Players connect exactly as they do to a Windows machine. The **Network** line in the window is the address to share.'],
  ['p', 'start-elysium-guided and start-cloudflare-tunnel (see below) have a .sh and a .command file each as well.'],

  ['h1', 'Playing on a LAN'],
  ['li', 'Start the server and read the **Network** line, for example http://192.168.1.42:8123.'],
  ['li', 'Everyone opens that address in a browser. **No file has to be passed around.**'],
  ['li', '*Join game* lists the server\u2019s rooms by itself. Click the room, write your name and the room\u2019s password, and press *Join room*.'],
  ['p', 'In a browser the address needs its :8123. In the *Server address* field of *Join game* it can be left out.'],
  ['h2', 'A club night without internet'],
  ['p', 'The server and the game need no internet. The **pictures and the texts of the cards** do: they come from static.krcg.org, and without them a card shows its name and nothing more. A phone that shares its connection is enough. Or prepare it at home: make a folder called images beside elysium-server.js, unpack static.krcg.org/card/_all_cards.zip into it (270 MB; the pictures come in a folder called card, and stay there), and put three more files into images itself: cardbackcrypt.jpg and cardbacklibrary.jpg from static.krcg.org/card/, and vtes.json from static.krcg.org/data/v5/. Everyone who opens your address then gets them from you.'],

  ['h1', 'The Windows firewall'],
  ['p', 'This is the usual reason why it works on the host\u2019s machine and nowhere else.'],
  ['li', 'The first time the server starts, Windows asks whether Node.js may be reached. If that question was closed: Windows Security \u2192 Firewall & network protection \u2192 **Allow an app** \u2192 tick **Node.js** for **private** networks.'],
  ['li', 'Check that Windows calls your Wi-Fi a **Private** network, not a Public one.'],
  ['li', 'Guest networks and some mesh systems keep the devices on them apart (*client isolation*). Use the main network instead.'],
  ['p', 'A Mac asks once whether node may accept incoming connections: click **Allow**.'],
  ['p', '**How to tell:** if the page opens on another device at http://your-address:8123, the network and the firewall are fine. The game goes the same way as the page.'],

  ['h1', 'Playing over the internet'],
  ['h2', 'Tailscale: recommended'],
  ['p', 'A free private network. You and the players install the app, you invite them to your network, and they open your Tailscale address (http://100.x.y.z:8123) exactly as on a LAN. It is encrypted, and nobody outside your network can even see the server.'],
  ['h2', 'Cloudflare quick tunnel: nothing to install for the players'],
  ['p', 'Start the server, then start-cloudflare-tunnel (.bat, .command or .sh). After a few seconds it shows an address that begins with https:// and ends with trycloudflare.com. Send that address to the players; the connection is encrypted. The tunnel needs cloudflared: on Windows, download cloudflared-windows-amd64.exe from github.com/cloudflare/cloudflared/releases/latest, call it cloudflared.exe and put it in the Elysium folder; on a Mac, `brew install cloudflared`; on Linux, the packages at pkg.cloudflare.com.'],
  ['p', 'The address is a new one every time the tunnel starts. If the tunnel stops, the server and its rooms go on: start it again and share the new address. The players open that one and join under the same names.'],
  ['h2', 'Opening a port in the router: advised against'],
  ['p', 'An open port is found by strangers within hours, and without https the room\u2019s password travels in clear text.'],

  ['h1', 'Settings for a new game'],
  ['p', '*Create game* asks for a name for you, a name for the room and, if you like, a password. Everything else lies folded under *Game settings*, and every setting there can be left as it is.'],
  ['table', [0.23, 0.23], [
    ['Setting', 'Choices', 'What it does'],
    ['Your name', 'Up to 24 characters', 'How everyone at the table sees you.'],
    ['Room name', 'Up to 24 characters', 'The players find the room under this name.'],
    ['Password', 'A phrase, or empty', 'Needed to join. It also keeps your saved matches together: **a room without a password cannot save a match.** Make up a phrase; never use a real password.'],
    ['Match length', '5 to 600 minutes, or empty', 'A clock for the table. It starts when the game starts. When it runs out, the table is told that time is called; the game itself goes on.'],
    ['Reaction timer', '3 to 30 seconds (empty: 5)', 'How long the \u23f1 button counts down when somebody gives the table a moment to react.'],
    ['Board style (Full)', 'Classic, Structured', '**Classic** is an open table: cards lie where you put them. **Structured** has a place for everything. The whole room plays on the same board.'],
    ['Suggested table setup', 'On, off', 'Classic only. Every player starts at a place of their own around the table, in turn order, with their first four crypt cards face down beside the pool. Everything can still be moved.'],
    ['Table layout (Full)', 'Standard, Large cards', 'Classic only. **Large cards** draws every card a fifth larger and puts the lower row of players at the table\u2019s bottom edge.'],
    ['Helpers (Full)', 'Player\u2019s choice, All helpers on, Tournament mode', '**Player\u2019s choice:** each player\u2019s own settings. **All helpers on:** on for everyone. **Tournament mode:** off for everyone. You can change this during the game.'],
    ['Referee password (Full)', 'A phrase, or empty', 'Whoever joins as a referee with it watches this table and has the host\u2019s tools. Empty means no referee.'],
    ['Enable table chat', 'On, off', 'The chat line, for the players.'],
    ['Allow spectators to chat', 'On, off', 'The same for those who watch.'],
  ]],
  ['p', '**Local server** (Full) is a second fold. *Server address* is filled in already when you came by the server\u2019s own address. *Server password* and *Server referee key* are for servers that were started with them.'],
  ['p', '**A room made in Lite** is always Classic, with every helper off for everyone.'],
  ['p', '**Decks are locked** in every online game. A deck has at least 12 crypt cards and 60 to 90 library cards, and nobody can change decks or be dealt a new hand once the game has started.'],

  ['h1', 'The lobby'],
  ['li', 'Each player imports a deck and claims a seat. The seats are the turn order; *Roll a D20* settles who sits where.'],
  ['li', '**\ud83d\udccb Invite** copies the address and the room\u2019s name, ready to paste. The password is never in it: send it separately.'],
  ['li', '**Bots** (Full): give the bot a name, a deck and a level, and press *Add bot*. The bots play in the host\u2019s browser, so keep that tab open. How long they wait for an answer is set at the table, with the gear on the \ud83e\udd16 button.'],
  ['li', '**\ud83d\udcbe Saved matches** brings back a match that this group has saved.'],
  ['li', 'Beside each name the host has \u2b07 (make a spectator), \ud83d\udd07 (mute in the chat) and \u2715 (remove). \u2b06 gives a spectator a seat.'],
  ['li', '**Start game** works when everybody is there and has a deck and a seat. The server shuffles and deals.'],

  ['h1', 'During the game'],
  ['p', 'The host is marked with a \u2605. Most of the host\u2019s tools are in the *Table* panel. A referee has the same ones.'],
  ['table', [0.36], [
    ['Where', 'What the host can do'],
    ['A player\u2019s row in the Table panel', '\ud83d\udd07 mutes the player in the chat. \u2b07 makes the player a spectator. \u2715 removes the player. After \u2b07 and \u2715 the seat stands open, with its deck and its cards on the table.'],
    ['A spectator\u2019s row, below the players', '\u2b06 seat puts the spectator in an open seat, and the game goes on from there. \ud83d\udd07 and \u2715 as above.'],
    ['Right-click a player\u2019s row or pool (on a touch screen: press and hold)', 'Set their pool, or change it by \u22121, \u22122 or +1. Oust the player, or return one who was ousted by mistake. Pass the turn of a player who is away.'],
    ['Right-click the match clock', 'Five or ten minutes more, or five less.'],
    ['The line with the room\u2019s name', '\ud83d\udccb invite and \ud83d\udcbe matches (save this match).'],
    ['Menu \u2192 Settings \u2192 Table policy (host)', 'Tournament mode turns every helper off for everybody. Or let the whole table follow your own helper settings. Only the host sees this.'],
    ['Menu \u2192 Host\u2026 \u2192 Close table\u2026', 'Ends the game for everybody and takes the room off the list.'],
    ['Menu \u2192 Leave seat', 'Leave the others to play on, or close the table. If you leave, the next player becomes the host.'],
  ]],
  ['p', '**Referees.** A referee watches and never plays. The host chooses the *Referee password* when the room is created; the referee ticks *Join as referee* in *Join game* (Full) and types it. One phrase can serve several tables. The room list marks such a table with \u2696.'],

  ['h1', 'Rooms & lifecycle'],
  ['li', 'Up to 6 players and 10 spectators in a room, and 50 rooms on a server.'],
  ['li', 'A player whose line drops keeps the seat and comes back to it. After the browser has been closed, *Join game* with the same name and the room\u2019s password brings the seat back, with its cards and its hand. (A room without a password keeps no copy of the hands.)'],
  ['li', 'A player who leaves in the middle of a game leaves an open seat. Nobody else changes place, and the host can give the seat to a spectator.'],
  ['li', 'A room closes when everybody has been away for 60 minutes. If only bots are left at the table, it closes after 10 minutes.'],
  ['li', 'Spectators need the room\u2019s password too, and they do not keep a room open.'],
  ['li', '**The server can be started again.** The rooms are written to elysium-rooms.json moments after each change and when the server stops, and the players come back to their seats. A file older than 24 hours is not used.'],
  ['li', '**A link to the table:** `http://your-address:8123/?room=Friday&name=Anna` opens *Join game* with the room and the name filled in. The password is never part of a link, and nobody joins without pressing the button.'],

  ['h1', 'Saving & loading a match'],
  ['p', 'The server keeps a running game by itself, but only as long as the room is open. To go on another evening, save the match under a name.'],
  ['h2', 'Saving'],
  ['li', 'Press **\ud83d\udcbe matches** in the line with the room\u2019s name (the host or the referee), write a name and press *Save match*. Without a name it gets the room\u2019s name, the date and the time.'],
  ['li', 'The match is saved whole: every seat\u2019s cards and hand, the pools, the victory points and the turn.'],
  ['li', 'A room\u2019s name and password together own the saves. There is room for 3, and a save is kept for 90 days after it was last saved or loaded.'],
  ['h2', 'Loading'],
  ['li', 'Create a new room with **the same room name and the same password**, and take the name you played under.'],
  ['li', 'Press **\ud83d\udcbe Saved matches** in the lobby and choose *Load*. Whoever is there under a name from the match has that seat at once. Anybody else watches. Bots leave: a bot cannot take up a saved game.'],
  ['li', 'Those who come later join with their old name and the room\u2019s password. Their seats wait for them.'],

  ['h1', 'The security model'],
  ['p', 'A room\u2019s password is a phrase between friends. The server looks after the rest.'],
  ['table', [0.27], [
    ['Protection', 'How it works'],
    ['Passwords', 'Kept only as a slow, salted hash, never in clear text. The server does read a password when somebody joins with it.'],
    ['Lockout', '5 wrong passwords within 10 minutes shut that address out for 10 minutes. Behind a tunnel the wrong guesses are counted per room instead. A player who already has a seat is not affected.'],
    ['Flooding', 'At most 80 messages in 10 seconds from one connection, 16 connections from one address and 400 in all.'],
    ['New rooms', 'At most 4 an hour from one address. The server\u2019s own machine and the holder of the server referee key are exempt.'],
    ['Your seat', 'A key in the browser tab proves that the seat is yours. It lives through a reload and goes with the tab. After that, the name and the room\u2019s password bring the seat back; a name that is at the table now cannot be taken.'],
    ['Hidden cards', 'The server keeps the libraries and crypts and deals every draw. It never sends a player somebody else\u2019s hand, library or face-down cards, unless that player shows them.'],
    ['Your hand', 'Sealed in your browser with a key made from the room\u2019s password. Other players and the files on the server hold only the sealed copy.'],
    ['What a message holds', 'Every field is cleaned and cut to size, and a broken message cannot take the server down.'],
  ]],
  ['p', '**Whoever runs the server is trusted like a dealer.** It deals the cards and reads the passwords, so its owner could work out what the players hold. Play on the server of somebody you trust.'],
  ['p', '**The server referee key** (`--referee-pass`) is the operator\u2019s own key, not a referee\u2019s password. *Create game* asks for it. With `--create-policy admin` nobody can create a room without it, and whoever has it may create as many as they need. Most servers have none.'],

  ['h1', 'Bring your own server'],
  ['p', 'The game and the server speak an open, documented protocol: client/ELYSIUM-PROTOCOL.md in the repository. Whoever wants a server of another kind, for a league, a tournament or a site of their own, does not have to change the game at all.'],
  ['li', '**The page can come from anywhere.** *Server address* (Create game or Join game \u2192 Local server) takes any address. A page that came over https connects over wss.'],
  ['li', '**Lead players to their table** with `?server=<address>&room=<room>&name=<player>` on the page\u2019s address. It opens *Join game* with the fields filled in.'],
  ['li', '**The duties are few:** pass messages on, keep the hidden piles, move the turn, and store each player\u2019s sealed hand. The document says what a server must do and what it may leave out, and which checks it cannot do without.'],
  ['li', '**The tests show it at work.** client/test-loopback.js plays a table of real pages on our server; client/test-protocol-doc.js checks that the document names every message in the code.'],

  ['h1', 'Troubleshooting'],
  ['table', [0.40], [
    ['What you see', 'What to do'],
    ['\u201cInvalid character, line 1\u201d', 'The .js file was double-clicked. Use start-elysium.bat.'],
    ['It works on the host\u2019s machine and nowhere else', 'The firewall, a network that Windows calls Public, or client isolation. See \u201cThe Windows firewall\u201d.'],
    ['\u201cNo such room\u201d or \u201cWrong password\u201d', 'Pick the room in the list: capital letters count in its name. The password is the one its host chose.'],
    ['\u201cThat name is taken\u201d', 'Somebody is at the table under that name now. A seat whose player is away is taken back with the same name and the room\u2019s password.'],
    ['\u201cToo many failed attempts\u201d', 'Wait ten minutes.'],
    ['\u201cSaving needs a room password\u201d', 'A room without a password cannot save. Create the next one with a password.'],
    ['The port is busy when the server starts', 'Use another one: `node elysium-server.js 8200`, and share the new address.'],
    ['A Mac says that a .command file cannot be opened', 'Right-click it and choose Open, once. Or run `bash start-elysium.sh` in Terminal.'],
    ['\u201cPermission denied\u201d for a .sh file', 'Write bash in front: `bash start-elysium.sh`.'],
    ['\u201ccloudflared: command not found\u201d', 'cloudflared is not installed. See \u201cPlaying over the internet\u201d.'],
  ]],
];

/* The text of the document, line by line, as a reader sees it: what the suite compares with the built file. */
const bare = t => t.replace(/\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g, (m, b, i, c) => b || i || c);
const HEADS = CONTENT.filter(b => b[0] === 'h1').map(b => b[1]);
function lines() {
  const out = ['ELYSIUM', 'Host Guide', 'Your own server, the network, and the table you host', TITLE, 'Contents'].concat(HEADS);
  CONTENT.forEach(b => { if (b[0] === 'table') b[2].forEach(r => r.forEach(c => out.push(bare(c)))); else out.push(bare(b[1])); });
  return out;
}

function build() {
  const D = require('docx'), { Paragraph, TextRun } = D;
  const INK = '1B1B1B', GOLD = '6B5A3E', RULE = 'B08D4F';
  const runs = (text, base) => text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/).filter(Boolean).map(t =>
    /^`/.test(t) ? new TextRun({ ...base, text: t.slice(1, -1), font: 'Consolas', size: 20 }) : /^\*\*/.test(t) ? new TextRun({ ...base, text: t.slice(2, -2), bold: true }) : /^\*/.test(t) ? new TextRun({ ...base, text: t.slice(1, -1), italics: true }) : new TextRun({ ...base, text: t }));
  const mid = (text, after, style) => new Paragraph({ alignment: D.AlignmentType.CENTER, spacing: { after }, children: [new TextRun({ text, ...style })] });
  const mark = i => 'part' + (i + 1);                                 // a bookmark per heading: the contents are links, and need no field that Word has to be told to fill in
  const head = text => new Paragraph({ heading: D.HeadingLevel.HEADING_1, keepNext: true, children: [new D.Bookmark({ id: mark(HEADS.indexOf(text)), children: [new TextRun({ text })] })] });
  const table = (shares, rows) => {
    const n = rows[0].length, w = shares.concat(Array(n - shares.length).fill((1 - shares.reduce((a, b) => a + b, 0)) / (n - shares.length)));
    const line = { style: D.BorderStyle.SINGLE, size: 4, color: 'C9BFA8' };
    return new D.Table({
      width: { size: 9746, type: D.WidthType.DXA }, columnWidths: w.map(x => Math.round(9746 * x)),
      borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
      rows: rows.map((r, i) => new D.TableRow({ tableHeader: i === 0, cantSplit: true, children: r.map((c, k) => new D.TableCell({
        width: { size: Math.round(9746 * w[k]), type: D.WidthType.DXA }, verticalAlign: D.VerticalAlign.CENTER,
        shading: i === 0 ? { type: D.ShadingType.CLEAR, fill: '2B2118' } : undefined,
        margins: { top: 70, bottom: 70, left: 120, right: 120 },
        children: [new Paragraph({ spacing: { after: 0 }, keepNext: i < 2 || (i > rows.length - 4 && i < rows.length - 1),   /* no row alone at the foot or the head of a page */ children: runs(k === 0 && i > 0 ? '**' + c + '**' : c, i === 0 ? { bold: true, color: 'FFFFFF' } : {}) })],
      })) })),
    });
  };
  const body = [
    mid('ELYSIUM', 40, { bold: true, size: 56 }), mid('Host Guide', 100, { bold: true, size: 34, color: GOLD }),
    mid('Your own server, the network, and the table you host', 80, { italics: true, size: 22 }), mid(TITLE, 360, { size: 20, color: '555555' }),
    new Paragraph({ heading: D.HeadingLevel.HEADING_1, text: 'Contents' }),
    ...HEADS.map((t, i) => new Paragraph({ spacing: { after: 60 }, children: [new D.InternalHyperlink({ anchor: mark(i), children: [new TextRun({ text: t, color: GOLD, underline: {} })] })] })),
  ];
  CONTENT.forEach((b, i) => {
    const [kind, a, rows] = b;
    if (kind === 'h1') body.push(head(a));
    else if (kind === 'h2') body.push(new Paragraph({ heading: D.HeadingLevel.HEADING_2, keepNext: true, text: a }));
    else if (kind === 'p') body.push(new Paragraph({ children: runs(a), spacing: { after: 160, before: { table: 200, li: 140 }[CONTENT[i - 1][0]] || 0 }, keepNext: (CONTENT[i + 1] || [])[0] === 'table' }));
    else if (kind === 'li') body.push(new Paragraph({ children: runs(a), spacing: { after: 100 }, numbering: { reference: 'bullets', level: 0 } }));
    else body.push(table(a, rows));
  });
  const doc = new D.Document({
    title: 'Elysium \u2014 Host Guide', description: 'Version ' + VERSION, creator: 'Elysium',
    numbering: { config: [{ reference: 'bullets', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '\u2022', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 420, hanging: 260 } } } }] }] },
    styles: {
      default: { document: { run: { font: 'Calibri', size: 22, color: INK }, paragraph: { spacing: { line: 276 } } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 30, bold: true, color: '3A2F1D' },
          paragraph: { spacing: { before: 360, after: 160 }, outlineLevel: 0, border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: RULE, space: 2 } } } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 24, bold: true, color: GOLD },
          paragraph: { spacing: { before: 240, after: 100 }, outlineLevel: 1 } },
        { id: 'Foot', name: 'Foot', basedOn: 'Normal', run: { size: 18, color: '555555' } },
      ],
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } } },
      headers: { default: new D.Header({ children: [new Paragraph({ alignment: D.AlignmentType.RIGHT, children: [new TextRun({ text: 'ELYSIUM \u2014 HOST GUIDE', size: 16, color: '8A7A5C' })] })] }) },
      footers: { default: new D.Footer({ children: [new Paragraph({ style: 'Foot', alignment: D.AlignmentType.CENTER, children: [new TextRun({ text: FOOT }), new TextRun({ children: [D.PageNumber.CURRENT] })] })] }) },
      children: body,
    }],
  });
  return D.Packer.toBuffer(doc).then(buf => { require('fs').writeFileSync(FILE, buf); console.log('wrote ' + path.basename(FILE) + ' v' + VERSION + ', ' + buf.length + ' bytes'); });
}

module.exports = { VERSION, DATE, FILE, FOOT, CONTENT, lines };
if (require.main === module) build().catch(e => { console.error(e); process.exit(1); });
