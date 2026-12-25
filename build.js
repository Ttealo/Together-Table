import { mkdir, readFile, writeFile } from 'node:fs/promises'

// Spindle loads one ES module per entry point. Keep the source modules
// usable directly by Node, with no bundler dependency at runtime.
await mkdir('dist',{recursive:true})
async function bundle(entry,modules){
  const files=[...modules,entry],loaded=new Set(),parts=[]
  for(const file of files){
    const text=await readFile(file+'.js','utf8')
    const body=text.replace(/^import \{[^\n]+\} from '\.\/([\w-]+)\.js'\r?$/gm,(_,name)=>{
      if(!loaded.has(name))throw Error(file+' needs '+name+' first')
      return ''
    })
    if(/^import /m.test(body))throw Error('Unexpected import in '+file)
    loaded.add(file)
    parts.push('// '+file+'.js\n'+body.trim())
  }
  await writeFile('dist/'+entry+'.js',parts.join('\n\n')+'\n')
}
const shared=['packs','dw-moves','dw-gear','dw-spells','choices','starting','rules','scenario','pc-state','dice','foes','play','rooms','versions','response']
await bundle('backend',[...shared,'creation'])
await bundle('frontend',[...shared,'start-ui','guide-ui','sheet-ui','version-ui','scenario-ui','play-ui','room-ui','response-ui'])
