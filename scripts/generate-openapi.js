import { writeFile } from 'node:fs/promises'
// Charger l'application déclare toutes les routes avant de construire le document.
import '../src/app.js'
import { buildOpenapiDocument } from '../src/docs/openapi.js'

await writeFile('openapi.json', JSON.stringify(buildOpenapiDocument(), null, 2) + '\n')
