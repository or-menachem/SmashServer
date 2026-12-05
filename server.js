const express = require('express');
const { WebSocketServer } = require('ws');
const os = require('os');
const qrcode = require('qrcode-terminal');
const QRCode = require('qrcode');
const ip = Object.values(os.networkInterfaces()).flat()
  .find(i => i.family === 'IPv4' && !i.internal).address;
const url = `http://${ip}:3000`;

const app = express();
app.use(express.static('public'));   // serves files from the "public" folder

app.get('/qr.png', async (req, res) => {
  res.type('png').send(await QRCode.toBuffer(url, { width: 512, margin: 2 }));
});

const server = app.listen(process.env.PORT || 3000, () => {
  console.log('Server running');
  console.log(url);
  qrcode.generate(url, { small: true });
});
const wss = new WebSocketServer({ server });

let game = null;
const players = new Map();   // id -> that phone's connection
const MAX_PLAYERS = 2;

function lowestFreeId() {
  let id = 1;
  while (players.has(id)) id++;
  return id;
}

wss.on('connection', ws => {
  ws.on('message', raw => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }   // ignore broken messages

    if (msg.type === 'host') {            // Unity says "I'm the game"
      game = ws;
      console.log('Game connected');
      // phones that stayed connected while the game restarted: tell the game they're here
      players.forEach((player, id) => game.send(JSON.stringify({ type: 'join', id })));
      return;
    }
    if(ws===game){
      players.forEach((player)=>{
        player.send(JSON.stringify(msg));
      })
      return;
    }
    if (msg.type === 'join') {
      const savedId = Number(msg.id);
      const validSaved = savedId >= 1 && savedId <= MAX_PLAYERS;

      if (validSaved && players.has(savedId)) {
        // same phone coming back while its old connection is still hanging around:
        // drop the ghost and give the id back to this phone
        const ghost = players.get(savedId);
        ghost.replaced = true;
        ghost.close();
        ws.id = savedId;
      } else if (validSaved) {
        ws.id = savedId;                             // welcome back
      } else if (players.size >= MAX_PLAYERS) {
        ws.send(JSON.stringify({ type: 'full' }));
        ws.close();
        return;
      } else {
        ws.id = lowestFreeId();                      // new player gets the lowest free number
      }

      players.set(ws.id, ws);
      ws.send(JSON.stringify({ type: 'welcome', id: ws.id }));
      console.log('Player ' + ws.id + ' joined');
    }

    msg.id = ws.id;                       // stamp who sent it
    if (game) game.send(JSON.stringify(msg));
  });

  ws.on('close', () => {
    if (ws === game) { game = null; console.log('Game left'); }
    else if (ws.id && !ws.replaced) {
      players.delete(ws.id);
      if (game) game.send(JSON.stringify({ type: 'leave', id: ws.id }));
    }
  });
}); 