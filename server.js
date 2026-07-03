const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

let joueursConnectes = {}; 
let historiqueChat = [];

io.on('connection', (socket) => {
    socket.on('rejoindre_jeu', (pseudo) => {
        joueursConnectes[socket.id] = pseudo;
        const msgSysteme = { type: 'systeme', texte: `${pseudo} a rejoint la partie !` };
        historiqueChat.push(msgSysteme);
        io.emit('mise_a_jour_joueurs', Object.values(joueursConnectes));
        io.emit('historique_chat', historiqueChat);
    });

    socket.on('lancer_roue', (donnees) => {
        io.emit('roue_tourne', donnees);
    });

    socket.on('envoyer_message', (msg) => {
        const pseudo = joueursConnectes[socket.id] || "Anonyme";
        const nouveauMsg = {
            type: msg.type || 'chat',
            auteur: pseudo,
            texte: msg.texte
        };
        historiqueChat.push(nouveauMsg);
        if(historiqueChat.length > 50) historiqueChat.shift();
        io.emit('nouveau_message', nouveauMsg);
    });

    socket.on('disconnect', () => {
        if (joueursConnectes[socket.id]) {
            const pseudo = joueursConnectes[socket.id];
            delete joueursConnectes[socket.id];
            io.emit('mise_a_jour_joueurs', Object.values(joueursConnectes));
            io.emit('nouveau_message', { type: 'systeme', texte: `${pseudo} a quitté la partie.` });
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Serveur en ligne sur le port ${PORT}`);
});

