import { mkdir, copyFile } from 'node:fs/promises'
await mkdir('dist',{recursive:true})
for (const name of ['frontend.js','backend.js']) await copyFile(name,'dist/'+name)
