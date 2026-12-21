import {build} from 'esbuild'
import {readFileSync, readdirSync, writeFileSync} from 'node:fs'
const result = await build({
  entryPoints: ['src/main.mjs'], platform:'node', format:'esm', target:'node22',
  outfile:'scripts/studio.mjs', bundle:true, metafile:true, legalComments:'inline',
  banner:{js:"import {createRequire} from 'node:module'; const require=createRequire(import.meta.url);"}
})
const packages = new Set()
for (const [file, info] of Object.entries(result.metafile.outputs['scripts/studio.mjs'].inputs)){
  if (!file.startsWith('node_modules/') || !info.bytesInOutput) continue
  packages.add(file.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)[0])
}
const notices = [...packages].sort().map(folder=>{
  const {name,version}=JSON.parse(readFileSync(folder+'/package.json'))
  const licence = readdirSync(folder).find(f=>/^licen[cs]e(\.txt|\.md)?$/i.test(f))
  if (!licence) throw Error('Review licence for '+folder)
  return name+' '+version+'\n\n'+readFileSync(folder+'/'+licence,'utf8').trim()
})
writeFileSync('THIRD-PARTY-NOTICES.txt',notices.join('\n\n-----\n\n')+'\n')
