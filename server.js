const express = require('express');
const { WebSocketServer } = require('ws');

const app = express();
app.use(express.static('public'));   // serves files from the "public" folder

const server = app.listen(process.env.PORT || 3000, () => console.log('Server running'));const wss = new WebSocketServer({ server });

let game = null;
let nextId = 1;

wss.on('connection', ws => {
  ws.on('message', raw => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }   // ignore broken messages

    if (msg.type === 'host') {            // Unity says "I'm the game"
      game = ws;
      console.log('Game connected');
      return;
    }

    if (msg.type === 'join') {            // a new phone says hi
      ws.id = nextId++;
      ws.send(JSON.stringify({ type: 'welcome', id: ws.id }));
      console.log('Player ' + ws.id + ' joined');
    }

    msg.id = ws.id;                       // stamp who sent it
    if (game) game.send(JSON.stringify(msg));
  });

  ws.on('close', () => {
    if (ws === game) { game = null; console.log('Game left'); }
    else if (ws.id && game) game.send(JSON.stringify({ type: 'leave', id: ws.id }));
  });
});