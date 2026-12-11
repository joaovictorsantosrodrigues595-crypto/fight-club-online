const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer, WebSocket } = require("ws");

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");
const rooms = new Map();

function send(ws, data) {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function cleanup(ws) {
  const code = ws.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  if (!room) return;
  const other = room.host === ws ? room.guest : room.host;
  send(other, { type: "peerLeft" });
  if (room.host === ws) {
    room.host = null;
    if (room.guest) room.guest.roomCode = null;
    rooms.delete(code);
  } else if (room.guest === ws) {
    room.guest = null;
  }
  if (!room.host && !room.guest) rooms.delete(code);
  ws.roomCode = null;
}
function makeCode() {
  for (let i = 0; i < 100; i++) {
    const code = String(Math.floor(10000 + Math.random() * 90000));
    if (!rooms.has(code)) return code;
  }
  return null;
}

const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname); }
  catch { res.writeHead(400); return res.end("Bad request"); }
  if (pathname === "/") pathname = "/index.html";
  const file = path.normalize(path.join(PUBLIC, pathname));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end("Forbidden"); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    const ext = path.extname(file).toLowerCase();
    const types = { ".html":"text/html; charset=utf-8", ".js":"text/javascript", ".css":"text/css", ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".webp":"image/webp", ".svg":"image/svg+xml", ".mp3":"audio/mpeg", ".ogg":"audio/ogg" };
    res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(data);
  });
});
const wss = new WebSocketServer({ server, maxPayload: 64 * 1024 });

wss.on("connection", ws => {
  ws.on("message", raw => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return send(ws, { type:"error", message:"Mensagem inválida." }); }
    if (msg.type === "create") {
      if (ws.roomCode) cleanup(ws);
      const code = makeCode();
      if (!code) return send(ws, { type:"error", message:"Não foi possível gerar uma sala. Tente novamente." });
      rooms.set(code, { host:ws, guest:null });
      ws.roomCode = code; ws.role = "host";
      return send(ws, { type:"created", code });
    }
    if (msg.type === "join") {
      const code = String(msg.code || "").replace(/\D/g, "").slice(0, 5);
      const room = rooms.get(code);
      if (!room || !room.host || room.guest) return send(ws, { type:"error", message:"Sala não encontrada ou já está cheia." });
      if (ws.roomCode) cleanup(ws);
      room.guest = ws; ws.roomCode = code; ws.role = "guest";
      send(ws, { type:"joined", code });
      send(room.host, { type:"peerJoined" });
      return;
    }
    if (msg.type === "relay") {
      const room = rooms.get(ws.roomCode);
      if (!room) return;
      const other = room.host === ws ? room.guest : room.host;
      if (other) send(other, { type:"relay", payload:msg.payload });
      return;
    }
    if (msg.type === "leave") cleanup(ws);
  });
  ws.on("close", () => cleanup(ws));
  ws.on("error", () => cleanup(ws));
});

server.listen(PORT, "0.0.0.0", () => console.log(`FIGHT CLUB server listening on ${PORT}`));
