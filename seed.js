import argon2 from 'argon2'
import { prisma } from './src/prisma.js'

await prisma.task.deleteMany()
await prisma.user.deleteMany()

const passwordHash = await argon2.hash('motdepasse')
const alice = await prisma.user.create({
  data: { email: 'alice@exemple.com', name: 'Alice', passwordHash }
})
await prisma.user.create({
  data: { email: 'bob@exemple.com', name: 'Bob', passwordHash }
})

await prisma.task.createMany({
  data: [
    { title: 'Lire le support du cours', userId: alice.id, done: true },
    { title: 'Tester les routes avec Yaak', userId: alice.id },
    { title: 'Ajouter ma première route', userId: alice.id }
  ]
})

await prisma.$disconnect()
