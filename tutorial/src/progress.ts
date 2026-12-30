import {commonCount,lessons,type Profile} from './lessons'

type Entry={attempts:number,errors:number,ms:number,solo:number}
export type Mode='live'|'demo'
type Position={last:number,round:number}
export type Progress=Record<Profile,Position>&{records:Record<string,Entry>}
type Settings=Record<Mode,Progress>&{profile:Profile,mode:Mode,light:boolean}
export const storeKey='kanata-lab.2'

function position(saved:Partial<Position>|undefined,profile:Profile):Position {
  const first=profile==='basic'?0:commonCount
  const limit=profile==='basic'?commonCount:lessons.length
  const last=saved?.last
  return typeof last==='number'&&Number.isInteger(last)&&last>=0&&last<limit
    ?{last,round:saved?.round===1?1:0}:{last:first,round:0}
}

export function readSettings(getItem:(key:string)=>string|null):Settings{
  let data:Partial<Settings>|undefined
  try{
    data=JSON.parse(getItem(storeKey)||getItem('kanata-lab.1')||'null')
  }catch{/* Storage unavailable or a damaged record. */}
  function progress(mode:Mode):Progress{
    const old:(Partial<Progress & Position>)|undefined=data?.[mode]
    const records:Progress['records']={}
    for(const lesson of lessons)for(const round of [0,1]){
      const id=lesson.num+'/'+round
      const item=old?.records?.[id]
      if(!item)continue
      const {attempts,ms,errors,solo}=item
      if([attempts,ms,errors,solo].every(n=>Number.isFinite(n)&&n>=0)&&attempts>0)
        records[id]={attempts,ms,errors,solo}
    }
    return {basic:position(old?.basic??old,'basic'),plus:position(old?.plus,'plus'),records}
  }
  return {profile:data?.profile==='plus'?'plus':'basic',mode:data?.mode==='demo'?'demo':'live',
    light:data?.light===true,live:progress('live'),demo:progress('demo')}
}
