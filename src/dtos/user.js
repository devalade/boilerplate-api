export function toUserDto(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name
  }
}
