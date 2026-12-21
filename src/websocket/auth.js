import jwt from 'jsonwebtoken'

// Lit le jeton dans l'URL (/ws?token=...) et renvoie l'identifiant de l'utilisateur.
// Renvoie null si le jeton est absent ou invalide.
export function getUserId(req) {
  const url = new URL(req.url, 'http://localhost')
  const token = url.searchParams.get('token') ?? ''

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET)
    return user.id
  } catch {
    return null
  }
}
