import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises'
await mkdir('dist',{recursive:true})
await copyFile('frontend.js','dist/frontend.js')
const creation=await readFile('creation.js','utf8')
const backend=await readFile('backend.js','utf8')
const entry=backend.replace(/^import \{[^\n]+\} from '\.\/creation\.js'\r?$/m,'')
if(entry===backend)throw Error('생성 모듈의 import 구문을 확인하세요.')
await writeFile('dist/backend.js',creation+'\n'+entry)
