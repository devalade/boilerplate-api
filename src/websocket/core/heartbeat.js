// Le battement de cœur : il repère les connexions mortes.
// Un client qui perd le réseau ne prévient pas le serveur. Toutes les 30 secondes,
// le serveur envoie donc un ping à chaque connexion. Le client répond pong
// automatiquement. Une connexion qui n'a pas répondu depuis le dernier tour est fermée.

const INTERVAL = 30_000

// À appeler pour chaque nouvelle connexion.
export function watchConnection(socket) {
  socket.isAlive = true
  socket.on('pong', () => {
    socket.isAlive = true
  })
}

// À appeler une fois, au démarrage du WebSocket.
export function startHeartbeat(wss) {
  const timer = setInterval(() => {
    for (const socket of wss.clients) {
      if (!socket.isAlive) {
        socket.terminate()
        continue
      }
      socket.isAlive = false
      socket.ping()
    }
  }, INTERVAL)

  // Le minuteur ne doit pas empêcher le programme de s'arrêter.
  timer.unref()
  wss.on('close', () => {
    clearInterval(timer)
  })
}
