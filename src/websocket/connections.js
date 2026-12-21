// Les connexions ouvertes, et les fonctions pour leur envoyer des messages.
// Un message a toujours la forme { event, data }.

const sockets = new Set()

// Retient une connexion et son utilisateur, et l'oublie quand elle se ferme.
export function addConnection(socket, userId) {
  socket.userId = userId
  sockets.add(socket)

  socket.on('close', () => {
    sockets.delete(socket)
  })
}

// Envoie un événement à une connexion.
export function send(socket, event, data) {
  socket.send(JSON.stringify({ event, data }))
}

// Envoie un événement à toutes les connexions d'un utilisateur.
export function sendToUser(userId, event, data) {
  for (const socket of sockets) {
    if (socket.userId === userId) {
      send(socket, event, data)
    }
  }
}
