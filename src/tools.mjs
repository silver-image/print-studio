import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {z} from 'zod'
import catalogue from "./catalogue.json" with {type:"json"}
import {lookup,bleedPlan,formats as templates} from './bleed.mjs'

const source = process.argv[2] === 'antigravity' ? 'antigravity' : 'gemini_cli'
const formats=[...Object.keys(catalogue),'uk-card-double','us-card']
const aliases=Object.fromEntries(templates.map(key=>[key,key==='uk-card'?'business-cards':key.replace('roll-up-','roll-up-banner-')]))
const accepted=[...new Set([...formats,...Object.keys(aliases)])]
const pair=z.array(z.number().positive()).length(2)
const sizeFields={
  visibleMm:pair,fileMm:pair,minimumPixels:pair,visiblePixels:pair,
  bleedMm:z.number().nonnegative(),cassetteMm:z.number().nonnegative(),ppi:z.number().int().positive(),
  extendPixels:z.strictObject({left:z.number().int(),right:z.number().int(),top:z.number().int(),bottom:z.number().int()})
}
const sheet=z.strictObject(sizeFields)
const result=z.strictObject({
  format:z.enum(formats),title:z.string(),studioUrl:z.string().url(),templateUrl:z.string().url().optional(),
  ...sheet.partial().shape,referenceMm:pair.optional(),referenceLabel:z.string().optional(),guidance:z.string().optional()
}).refine(value=>value.referenceMm
  ? Boolean(value.referenceLabel && value.guidance && !value.templateUrl && Object.keys(sizeFields).every(k=>value[k]===undefined))
  : sheet.safeParse(Object.fromEntries(Object.keys(sizeFields).map(k=>[k,value[k]]))).success)
const summary=z.strictObject({format:z.enum(formats),title:z.string(),type:z.enum(['calculation','reference']),dimensionsMm:pair})
function product(format) {
  if (format==='uk-card-double'||format==='us-card') return lookup(format,source)
  const item=catalogue[format]
  const studioUrl='https://www.silverimagelondon.com/print-studio?utm_source='+source+'&utm_medium=referral&utm_campaign=print_bleed#'+format
  if (item.referenceMm) return {format,...item,studioUrl}
  const out={format,title:item.title,...bleedPlan(item),studioUrl}
  const key=format==='business-cards'?'uk-card':format.startsWith('roll-up-banner-')?format.replace('banner-',''):null
  if (key && templates.includes(key)) out.templateUrl=lookup(key,'mcp').templateUrl
  return out
}
const annotations={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}
function words(s) {
  return s.toLowerCase().replace(/(\d)\s*mm\b/g,'$1').replace(/(\d)m\b/g,'$1 m').replace(/roll[ -]?ups?/g,'rollup').replace(/pop[ -]?ups?/g,'popup')
    .replace(/(cards|banners|displays|posters|stands|stickers|flyers)\b/g,w=>w.slice(0,-1))
    .replace(/[^a-z0-9]+/g,' ').trim()
}
const entries=formats.map(format=>{
  const data=product(format)
  const item={format,title:data.title,type:data.referenceMm?'reference':'calculation',dimensionsMm:data.referenceMm||data.visibleMm}
  const synonyms=Object.keys(aliases).filter(k=>aliases[k]===format).join(' ')
  return {item,keywords:words([format,item.title,synonyms,...item.dimensionsMm].join(' ')).split(' ')}
})
function list(query) {
  const tokens=words(query).split(' ')
  const matches=entries.filter(({keywords})=>!query||tokens.every(t=>keywords.includes(t))).map(({item})=>item)
  const text=matches.map(m=>m.format+' · '+m.title+' · '+m.dimensionsMm.join(' × ')+' mm · '+m.type).join('\n')
  return {content:[{type:'text',text:text||'No matching formats. Try an English product name or omit the query.'}],structuredContent:{matches}}
}
function reply(data) {
  const {visibleMm,fileMm,minimumPixels,bleedMm,cassetteMm,ppi,studioUrl,templateUrl}=data
  if (data.referenceMm) {
    const text=[data.title+' · '+data.referenceLabel+'.',data.guidance,
      'Reference only. Confirm the production dimensions and bleed before preparing the final file.',
      'View in silverimage Print Studio: '+studioUrl].join('\n')
    return {content:[{type:'text',text}],structuredContent:data}
  }
  const lines=[
    (data.title||'Custom rectangle')+' · '+visibleMm.join(' × ')+' mm visible.',
    'Supply '+fileMm.join(' × ')+' mm. Include '+bleedMm+' mm bleed per edge'+
    (cassetteMm?' plus '+cassetteMm+' mm below the visible panel for the cassette. Keep lettering above it.':'.'),
    'Minimum raster size '+minimumPixels.join(' × ')+' px at '+ppi+' PPI.',
    'Pixel offsets assume a visible-size source. Use the millimetre dimensions for PDF page boxes.'
  ]
  if (studioUrl) lines.push('Check the layout in silverimage Print Studio: '+studioUrl)
  if (templateUrl) lines.push('PDF template: '+templateUrl)
  return {content:[{type:'text',text:lines.join('\n')}],structuredContent:data}
}
export function makeServer() {
  const server=new McpServer({name:'silverimage-print-tools',version:'0.1.1'})
  server.registerTool('list_formats',{
    title:'Find print formats',
    description:'Search by English name or width, e.g. roll-ups, business cards or 850. Omit query for all formats. Dimensions are visible or reference sizes. Pass the selected format to print_template.',
    annotations,inputSchema:z.strictObject({query:z.string().trim().min(1).max(80).optional().describe('English product name or dimension in mm, for example roll-up or 850. Omit to list all formats.')}),
    outputSchema:z.strictObject({matches:z.array(summary)})
  },({query})=>list(query||''))
  server.registerTool('print_template',{
    title:'Find a Silver Image print template',
    description:'Look up a Silver Image product and its Print Studio link. Use business-cards for UK single-sided. Ask for the format if unclear. For reference-only items quote the guidance and never infer a production size. For custom dimensions use calculate_bleed.',
    annotations,outputSchema:result,inputSchema:z.strictObject({format:z.enum(accepted).describe('Product key returned by list_formats, for example roll-up-banner-850 or uk-card-double.')})
  },({format})=>reply(product(aliases[format]??format)))
  server.registerTool('calculate_bleed',{
    title:'Calculate print bleed',
    description:'Calculate a flat rectangular sheet and pixel margins. Supply dimensions and per-edge bleed in mm to 2 decimals and a target PPI. Excludes stands, folds and finishing allowances.',
    annotations,outputSchema:sheet,inputSchema:z.strictObject({
      width:z.number().min(.01).max(100000).describe('Finished width in mm before adding bleed, for example 210 for portrait A4. Up to two decimal places.'),
      height:z.number().min(.01).max(100000).describe('Finished height in mm before adding bleed, for example 297 for portrait A4. Up to two decimal places.'),
      bleed:z.number().min(0).max(100).describe('Bleed in mm on each edge, up to two decimal places. A value of 3 adds 6 mm to both width and height.'),
      ppi:z.number().int().min(1).max(2400).describe('Target resolution in pixels per inch at print size, for example 300 for a business card. Use a whole number.')
    })
  },(args)=>reply(bleedPlan(args)))
  return server
}
