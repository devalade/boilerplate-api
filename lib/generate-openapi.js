import { writeFile } from 'node:fs/promises'
import { openapiDocument } from '#docs/openapi.js'

await writeFile('openapi.json', JSON.stringify(openapiDocument, null, 2) + '\n')
