import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {lookup,formats} from './bleed.mjs'

for(const [mode,manifest,placeholder] of [
  ['gemini_cli','gemini-extension.json','${extensionPath}'],
  ['antigravity','mcp_config.json','${PLUGIN_ROOT}']
]) test(mode+' · bundled read-only tools',{timeout:20000},async()=>{
  const config=JSON.parse(readFileSync(manifest))
  const [server]=Object.values(config.mcpServers)
  assert.equal(server.command,'node')
  const args=server.args.map(arg=>arg.replace(placeholder,process.cwd()))
  const client=new Client({name:'silver-test',version:'1.0'})
  try {
    await client.connect(new StdioClientTransport({command:process.execPath,args}))
    const {tools}=await client.listTools()
    assert.equal(tools.length,3)
    const inputs={list_formats:['query'],print_template:['format'],calculate_bleed:['width','height','bleed','ppi']}
    for (const {name,inputSchema} of tools) {
      assert.deepEqual(Object.keys(inputSchema.properties).sort(),inputs[name].sort())
      for (const [field,schema] of Object.entries(inputSchema.properties)) {
        assert.ok(schema.description?.trim().length>20,name+'.'+field)
      }
    }
    for (const t of tools) assert.equal(t.outputSchema.type,'object')
    const list=async query=>(await client.callTool({name:'list_formats',arguments:query?{query}:{}})).structuredContent.matches
    assert.equal((await list('roll-ups')).length,5)
    assert.equal((await list('business cards')).length,3)
    assert.equal((await list('850'))[0].format,'roll-up-banner-850')
    assert.deepEqual(await list('unknown'),[])
    assert.equal((await list('850mm rollup'))[0].format,'roll-up-banner-850')
    assert.equal((await list('6m fabric'))[0].format,'fabric-pop-up-display-6-m')
    for(const t of tools) assert.ok(t.annotations.readOnlyHint && !t.annotations.openWorldHint)
    const keys=(await list()).map(m=>m.format)
    assert.equal(keys.length,58)
    const get=(format)=>client.callTool({name:'print_template',arguments:{format}})
    const calc=args=>client.callTool({name:'calculate_bleed',arguments:args})
    let refs=0,templates=0
    for(const key of keys){
      const response=await get(key)
      assert.ok(!response.isError,key)
      const spec=response.structuredContent
      const link=new URL(spec.studioUrl)
      assert.equal(link.searchParams.get('utm_source'),mode)
      assert.equal(link.origin,'https://www.silverimagelondon.com')
      assert.ok(response.content[0].text.includes(spec.studioUrl))
      if(spec.referenceMm){
        refs++
        assert.ok(!spec.fileMm && !spec.minimumPixels && !spec.bleedMm && !spec.templateUrl)
        assert.match(response.content[0].text,/Reference only/)
      } else {
        const {visiblePixels:[x,y],extendPixels:e,minimumPixels:px}=spec
        assert.deepEqual(px,[x+e.left+e.right,y+e.top+e.bottom])
      }
      if(spec.templateUrl) templates++
      else assert.ok(!response.content[0].text.includes('undefined'))
    }
    assert.equal(refs,24)
    assert.equal(templates,8)
    for(const key of formats){
      const id=key==='uk-card'?'business-cards':key.replace('roll-up-','roll-up-banner-')
      const data=(await get(id)).structuredContent
      const sample=lookup(key,mode)
      assert.deepEqual((await get(key)).structuredContent,data)
      for (const k of ['fileMm','minimumPixels','studioUrl','templateUrl','bleedMm','cassetteMm']) assert.deepEqual(data[k],sample[k])
    }
    const roll=(await get('roll-up-banner-850')).structuredContent
    assert.deepEqual(roll.fileMm,[860,2040])
    assert.deepEqual(roll.minimumPixels,[5079,12048])
    assert.deepEqual((await get('us-card')).structuredContent.minimumPixels,[1123,674])
    assert.deepEqual((await get('fabric-pop-up-display-6-m')).structuredContent.referenceMm,[5950,2380])
    const a4={width:210,height:297,bleed:3,ppi:300}
    assert.deepEqual((await calc(a4)).structuredContent.minimumPixels,[2552,3579])
    for(const invalid of [{width:-1},{width:1.123},{bottom:9},{url:'https://example.org'},{bleed:-1},{ppi:0}])
      assert.ok((await calc({...a4,...invalid})).isError)
    assert.ok((await get('constructor')).isError)
  } finally {await client.close()}
})
