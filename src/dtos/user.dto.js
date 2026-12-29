export function toUserDto(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatar ? `/uploads/${user.avatar}` : null
  }
}
