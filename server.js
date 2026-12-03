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
let nextId = 1;
const usedIds = new Set();
const MAX_PLAYERS = 2;

wss.on('connection', ws => {
  ws.on('message', raw => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }   // ignore broken messages

    if (msg.type === 'host') {            // Unity says "I'm the game"
      game = ws;
      console.log('Game connected');
      return;
    }

    if (msg.type === 'join') {
      if (usedIds.size >= MAX_PLAYERS) {
        ws.send(JSON.stringify({ type: 'full' }));
        ws.close();
        return;
      }
      if (msg.id && !usedIds.has(msg.id)) {
        ws.id = msg.id;                              // welcome back
        nextId = Math.max(nextId, msg.id + 1);       // don't hand this id to someone new
      } else {
        ws.id = nextId++;                            // new player
      }
      usedIds.add(ws.id);
      ws.send(JSON.stringify({ type: 'welcome', id: ws.id }));
      console.log('Player ' + ws.id + ' joined');
    }

    msg.id = ws.id;                       // stamp who sent it
    if (game) game.send(JSON.stringify(msg));
  });

  ws.on('close', () => {
    if (ws === game) { game = null; console.log('Game left'); }
    else if (ws.id) {
      usedIds.delete(ws.id);
      if (game) game.send(JSON.stringify({ type: 'leave', id: ws.id }));
    }
  });
}); 