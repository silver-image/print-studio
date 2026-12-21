import {printSize} from './print-sizes.mjs'

const options = {
  'uk-card': ['Business card',85,55,3,300,0,'business-cards','business-cards/silver-image-business-card-template-85x55mm-single.pdf'],
  'uk-card-double': ['Double-sided business card',85,55,3,300,0,'business-cards','business-cards/silver-image-business-card-template-85x55mm-double.pdf'],
  'us-card': ['US business card',89,51,3,300,0,'business-cards?src=138&size=1','business-cards/silver-image-business-card-template-us-89x51mm.pdf'],
}
for (const w of [800,850,1000,1200,1500]) {
  options['roll-up-'+w]=['Roll-up banner',w,2000,5,150,30,'roll-up-banner-'+w,
    'roller-banners/silver-image-roller-banner-template-'+w+'x2000mm.pdf']
}
export const formats=Object.freeze(Object.keys(options))
export function bleedPlan({width,height,bleed,ppi,bottom=0}) {
  const size=printSize({width,height,bleed,ppi,bottom})
  const [w,h]=printSize({width,height,bleed:0,ppi}).minimumPixels
  const [outerW,outerH]=size.minimumPixels
  // Split any rounding pixel towards the right or bottom. PDF boxes stay in millimetres.
  const left=Math.floor((outerW-w)/2)
  const top=Math.floor((outerH-printSize({width,height,bleed:0,ppi,bottom}).minimumPixels[1])/2)
  return {...size,visibleMm:[width,height],bleedMm:bleed,cassetteMm:bottom,ppi,
    visiblePixels:[w,h],extendPixels:{left,top,right:outerW-w-left,bottom:outerH-h-top}}
}
export function lookup(format,source='github') {
  if (!formats.includes(format)) throw new RangeError('Choose a listed format')
  if (!['github','mcp','print_pack','antigravity','gemini_cli'].includes(source)) throw new RangeError('Unknown source')
  const [title,width,height,bleed,ppi,bottom,key,path]=options[format]
  const origin='https://www.silverimagelondon.com'
  return {format,title,...bleedPlan({width,height,bleed,ppi,bottom}),
    studioUrl:origin+'/print-studio?utm_source='+source+'&utm_medium=referral&utm_campaign=print_bleed#'+key,
    templateUrl:origin+'/public/downloads/'+path}
}
