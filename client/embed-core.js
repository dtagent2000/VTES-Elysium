#!/usr/bin/env node
'use strict';
/* ============================================================
   embed-core.js v1.0.0 (client v2.7.0, srv-2.7.0) -- the shared core INTO the client and INTO the server
   ------------------------------------------------------------
   elysium-core.js is the source of what the server and the hotseat's bridge have in common (its suite is test-core.js). Each side
   stays one file with nothing to fetch beside it: the page a player saves, and the server that is copied to a box by hand or lifted
   by the bots' arena. So both carry the core as a block, between the markers
     /*@@CORE-BEGIN@@ ... * /   and   /*@@CORE-END@@* /
   This tool writes that block in both. Never edit a copy: the next run overwrites it, and CI's --check fails.

   Usage
     node embed-core.js            [client.html server.js]
     node embed-core.js --check    [client.html server.js]      (exit 1 on drift in either, nothing written)
   ============================================================ */
const fs = require('fs'), path = require('path');

const BEGIN = '/*@@CORE-BEGIN@@', END = '/*@@CORE-END@@*/', FILE_START = 'const CORE=(function(){', FILE_END = '/*@@CORE-FILE-END@@*/';
const HEAD = BEGIN + ' elysium-core.js, written here by embed-core.js: edit that file and run the tool, never this copy */';

function lift(src){                                       // the module itself, without its header, its strict pragma and the Node export
  const i = src.indexOf(FILE_START), j = src.indexOf(FILE_END);
  if(i < 0 || j < 0 || j < i) throw new Error('elysium-core.js: "' + FILE_START + '" or ' + FILE_END + ' not found');
  return src.slice(i, j).trim();
}
function place(text, name){
  const i = text.indexOf(BEGIN), j = text.indexOf(END);
  if(i < 0 || j < 0 || j < i) throw new Error(name + ' has no ' + BEGIN + ' ... ' + END + ' block');
  if(text.indexOf(BEGIN, i + 1) >= 0 || text.indexOf(END, j + 1) >= 0) throw new Error(name + ': the core markers appear twice');
  return { i, j: j + END.length };
}
function render(corePath){ return HEAD + '\n' + lift(fs.readFileSync(corePath, 'utf8')) + '\n' + END; }

function main(argv){
  const check = argv[0] === '--check'; if(check) argv = argv.slice(1);
  const files = argv.length ? argv : ['elysium-vtes-bord.html', 'elysium-server.js'].map(f => path.resolve(__dirname, f));
  const want = render(path.resolve(__dirname, 'elysium-core.js')); let bad = 0;
  for(const f of files){
    const name = path.basename(f), text = fs.readFileSync(f, 'utf8'), at = place(text, name);
    if(text.slice(at.i, at.j) === want){ console.log('embed-core: ' + name + ' is up to date (' + want.length + ' chars)'); continue; }
    if(check){ console.error('embed-core: DRIFT -- the copy of elysium-core.js in ' + name + ' differs from the file. Run `node embed-core.js`.'); bad = 1; continue; }
    fs.writeFileSync(f, text.slice(0, at.i) + want + text.slice(at.j));
    console.log('embed-core: embedded elysium-core.js into ' + name + ' (' + want.length + ' chars)');
  }
  return bad;
}
module.exports = { lift, place, render, BEGIN, END };
if(require.main === module) process.exit(main(process.argv.slice(2)));
