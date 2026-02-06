const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" } 
});

let waitingPlayer = null;

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  if (waitingPlayer) {
    const roomName = `room-${waitingPlayer.id}-${socket.id}`;
    
    socket.join(roomName);
    waitingPlayer.join(roomName);

    io.to(roomName).emit('game_start', {
      room: roomName,
      symbol: {
        [waitingPlayer.id]: 'X',
        [socket.id]: 'O'
      }
    });

    console.log(`Matched: ${roomName}`);
    waitingPlayer = null; 
  } else {
    waitingPlayer = socket;
    socket.emit('waiting');
  }

  socket.on('make_move', (data) => {
    socket.to(data.room).emit('move_made', data);
  });

  socket.on('disconnect', () => {
    if (waitingPlayer && waitingPlayer.id === socket.id) {
      waitingPlayer = null;
    }
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`🚀 SERVER LIVE AT http://localhost:${PORT}`);
});