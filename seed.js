import argon2 from 'argon2'
import { prisma } from './src/prisma.js'

await prisma.task.deleteMany()
await prisma.user.deleteMany()

const passwordHash = await argon2.hash('motdepasse')
const alice = await prisma.user.create({
  data: { email: 'alice@exemple.com', name: 'Alice', role: 'ADMIN', passwordHash }
})
await prisma.user.create({
  data: { email: 'bob@exemple.com', name: 'Bob', passwordHash }
})

const titles = [
  'Lire le support du cours',
  'Tester les routes avec Yaak',
  'Ajouter une première route',
  'Ajouter une deuxième route',
  'Configurer Express',
  'Créer un middleware',
  'Installer Prisma',
  'Configurer la base de données',
  'Créer un modèle utilisateur',
  'Créer un modèle Task',
  'Ajouter une route GET',
  'Ajouter une route POST',
  'Ajouter une route PUT',
  'Ajouter une route DELETE',
  'Valider les données entrantes',
  'Gérer les erreurs',
  'Écrire les tests unitaires',
  'Configurer les variables d’environnement',
  'Documenter les routes',
  'Déployer l’application',
];

console.info("> Seed en couurs");

await prisma.task.createMany({
  data: Array.from({ length: 100 }, (_, i) => ({
    title: `${titles[i % titles.length]} - ${i + 1}`,
    userId: alice.id,
    done: Math.random() < 0.4,
  })),
});


function posts() {
  return Array.from({ length: 100 }, (_, i) => ({
    titre: `Titre ${i}`,
    contenu: titles[i % titles.length]
  }))
}

await prisma.post.createMany({
  data: posts()
})


await prisma.$disconnect()


console.info("> Seed");
