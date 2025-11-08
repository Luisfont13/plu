const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Puerto
const PORT = process.env.PORT || 3000;

// Contador de usuarios
let numUsers = 0;

// Conexión de Socket.IO
io.on('connection', (socket) => {
  console.log('Cliente conectado:', socket.id);
  let addedUser = false;

  // Manejar nuevo mensaje
  socket.on('new message', (data) => {
    if (addedUser) {
      // Emitir a todos EXCEPTO al emisor (esto evita duplicados)
      socket.broadcast.emit('new message', {
        username: socket.username,
        message: data
      });
    }
  });

  // Manejar nuevo usuario
  socket.on('add user', (username) => {
    if (addedUser) return;

    socket.username = username;
    ++numUsers;
    addedUser = true;
    
    socket.emit('login', { numUsers: numUsers });
    socket.broadcast.emit('user joined', {
      username: socket.username,
      numUsers: numUsers
    });
  });

  // Manejar typing
  socket.on('typing', () => {
    if (addedUser) {
      socket.broadcast.emit('typing', {
        username: socket.username
      });
    }
  });

  // Detener typing
  socket.on('stop typing', () => {
    socket.broadcast.emit('stop typing', {
      username: socket.username
    });
  });

  // Comando para limpiar chat
  socket.on('clear chat', () => {
    if (addedUser && socket.username === 'admin') {
      io.emit('clear chat');
    }
  });

  // Desconexión
  socket.on('disconnect', () => {
    if (addedUser) {
      --numUsers;
      socket.broadcast.emit('user left', {
        username: socket.username,
        numUsers: numUsers
      });
    }
    console.log('Cliente desconectado:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Servidor Socket.IO corriendo en puerto ${PORT}`);
  console.log(`Conexiones permitidas desde cualquier origen`);
});