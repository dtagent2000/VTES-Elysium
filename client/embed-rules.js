#!/usr/bin/env node
'use strict';
/* ============================================================
   embed-rules.js v1.1.0 (client v2.7.1; v1.0.0 at v2.6.193) -- the rules module INTO the client
   ------------------------------------------------------------
   elysium-rules.js is the source of the rules engine (its suite is test-rules.js). The client is one file with no
   network dependencies, so it carries the engine as a block of its main <script>, between the markers
     /*@@RULES-BEGIN@@ ... * /   and   /*@@RULES-END@@* /
   This tool writes that block. Never edit the copy in the client: the next run overwrites it, and CI's --check fails.
   What only the generator of the card file uses is not for a table: it stands in the file between
     /*@@GENERATOR-BEGIN@@ ... * /   and   /*@@GENERATOR-END@@* /   (each on a line of its own)
   and is left out of the client's copy, by the run and by --check alike. The file itself stays whole, wherever it is copied.

   Usage
     node embed-rules.js            [client.html]
     node embed-rules.js --check    [client.html]      (exit 1 on drift, nothing written)
   ============================================================ */
const fs = require('fs'), path = require('path');

const BEGIN = '/*@@RULES-BEGIN@@', END = '/*@@RULES-END@@*/', FILE_START = 'const RULES=(function(){', FILE_END = '/*@@RULES-FILE-END@@*/';
const CUT = /^[ \t]*\/\*@@GENERATOR-BEGIN@@(?:(?!@@GENERATOR-)[\s\S])*\/\*@@GENERATOR-END@@\*\/[ \t]*\n/gm;
const HEAD = BEGIN + ' elysium-rules.js, written here by embed-rules.js: edit that file and run the tool, never this copy */';

function lift(src){                                       // the module itself, without its header, its strict pragma, the Node export and what only the generator uses
  const i = src.indexOf(FILE_START), j = src.indexOf(FILE_END);
  if(i < 0 || j < 0 || j < i) throw new Error('elysium-rules.js: "' + FILE_START + '" or ' + FILE_END + ' not found');
  const out = src.slice(i, j).replace(CUT, ''); if(out.indexOf('@@GENERATOR-') >= 0) throw new Error('elysium-rules.js: @@GENERATOR-BEGIN@@ and @@GENERATOR-END@@ have to stand in pairs, each on a line of its own');
  return out.trim();
}
function place(client){
  const i = client.indexOf(BEGIN), j = client.indexOf(END);
  if(i < 0 || j < 0 || j < i) throw new Error('the client has no ' + BEGIN + ' ... ' + END + ' block');
  if(client.indexOf(BEGIN, i + 1) >= 0 || client.indexOf(END, j + 1) >= 0) throw new Error('the rules markers appear twice');
  return { i, j: j + END.length };
}
function render(rulesPath){ return HEAD + '\n' + lift(fs.readFileSync(rulesPath, 'utf8')) + '\n' + END; }

function main(argv){
  const check = argv[0] === '--check'; if(check) argv = argv.slice(1);
  const clientPath = argv[0] || path.resolve(__dirname, 'elysium-vtes-bord.html'), rulesPath = path.resolve(__dirname, 'elysium-rules.js');
  const client = fs.readFileSync(clientPath, 'utf8'), want = render(rulesPath), at = place(client), have = client.slice(at.i, at.j);
  if(have === want){ console.log('embed-rules: up to date (' + want.length + ' chars)'); return 0; }
  if(check){ console.error('embed-rules: DRIFT -- the client\'s copy of elysium-rules.js differs from the file. Run `node embed-rules.js`.'); return 1; }
  fs.writeFileSync(clientPath, client.slice(0, at.i) + want + client.slice(at.j));
  console.log('embed-rules: embedded elysium-rules.js into ' + path.basename(clientPath) + ' (' + want.length + ' chars)');
  return 0;
}
module.exports = { lift, place, render, BEGIN, END };
if(require.main === module) process.exit(main(process.argv.slice(2)));
