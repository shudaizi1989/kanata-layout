import {useEffect,useRef,useState} from 'react'
import {ArrowDown, ArrowLeft,ArrowRight,ArrowUp,CornerDownLeft,Search,X,ChevronRight,Keyboard as Board} from 'lucide-react'
import {nav,type Profile} from './lessons'
import {isEdit,label,waitsForRelease,tabGuard,type TabStage} from './engine'
import layout from './layout.json'

type Cap=string | [string,number]
const rows:Cap[][]=[
  [...'`1234567890-=', ['bspc',2]],
  [['tab',1.5],...'qwertyuiop[]',['\\',1.5]],
  [['caps',1.75],..."asdfghjkl;'",['ret',2.25]],
  [['lsft',2.25],...'zxcvbnm,./',['rsft',2.75]],
  [['lctl',1.25],['win',1.25],['lalt',1.25],['spc',6.25],['ralt',1.25],['win2',1.25],['menu',1.25],['rctl',1.25]]
]
const allKeys=rows.flatMap(r=>r.map(k=>typeof k==='string'?k:k[0]))
const print:Record<string,string>={lsft:'Shift',rsft:'Shift',ralt:'Alt',lalt:'Alt',lctl:'Ctrl',rctl:'Ctrl',spc:'Space',win2:'Win',caps:'Caps Lock'}
const arrows:Record<string,typeof ArrowLeft>={Left:ArrowLeft,Right:ArrowRight,Up:ArrowUp,Down:ArrowDown,'End Enter':CornerDownLeft}
const meanings:Record<string,string>={Left:'向左移动',Right:'向右移动',Up:'向上移动',Down:'向下移动',PgDown:'向下翻页',PgUp:'向上翻页',Home:'跳到行首',End:'跳到行尾','End Enter':'行尾换行'}
const layerNames:Record<string,string>={d:'临时选择',f:'快速移动',s:'连续选择'}
const compact:Record<string,string>={
  'LCtrl Left':'词←','LCtrl Right':'词→','LCtrl LShift Left':'选词←','LCtrl LShift Right':'选词→',
  'LCtrl C':'复制','LCtrl V':'粘贴','LCtrl X':'剪切','LCtrl Z':'撤销',BSpace:'退格',Delete:'删除',
  '临时选择':'扩选','快速移动':'跳转','连续选择':'连续'
}
const shortNav:Record<string,string>={Left:'←',Right:'→',Up:'↑',Down:'↓',Home:'首',End:'尾',PgUp:'上页',PgDown:'下页'}
function capText(output:string){
  if(compact[output])return compact[output]
  if(output.includes('Shift')||output.startsWith('LCtrl ')){
    const dest=shortNav[output.split(' ').at(-1)!]
    if(dest)return (output.includes('Shift')?'选':'')+(output.includes('Ctrl')?'跳':'')+dest
  }
  return output==='PgDown'?'PgDn':output
}
function mappings(profile:Profile):Record<string,Record<string,string>>{
  return profile==='plus'?layout.plus.layers:layout.layers
}
function pretty(output:string){return output.replaceAll('LShift','Shift').replaceAll('LCtrl','Ctrl').replaceAll(' ',' + ')}
const base:Record<string,string>={caps:'Ctrl',tab:'Nav',ralt:'Ctrl Shift',bspc:'Del',spc:'Caps'}
export const mods=(k:string)=>['lsft','lctl','ralt','caps','rsft','rctl'].includes(k)
export function Combo({keys}:{keys:string[]}){
  return <span className="combo">{keys.map((k,i)=><span key={i}>{i>0&&<b>+</b>}<kbd className={k==='tab'?'amber':mods(k)||k in layerNames?'purple':'mint'}>{label(k)}</kbd></span>)}</span>
}
type Props={profile:Profile,target:string[],down:string[],held?:string[],stage?:TabStage,press:(k:string)=>void, layer?:string,inspect?:(k:string)=>void,selected?:string}
export function Keyboard({profile,target,down,held=[],stage='waiting',press,layer='tab',inspect,selected}:Props){
  const box=useRef<HTMLDivElement>(null)
  const guiding=target.at(-1)
  const nextKey=target.find(k=>!held.includes(k))||guiding
  const layers=mappings(profile)
  const mapped={...layers.tab,...(profile==='plus'?layerNames:{}),...layers[layer==='tab'?'':layer]}
  if(profile==='plus'&&['lsft','lctl','ralt'].includes(layer)){
    for(const k of layout.plus.singleEdits)mapped[k]='拦截'
  }
  useEffect(()=>{
    const tray=box.current
    if(!tray||!nextKey||!guiding)return
    const focusKey=Array.from(tray.querySelectorAll<HTMLButtonElement>('[data-key]')).find(el=>el.dataset.key===nextKey)
    if(!focusKey)return
    const reveal=()=>{
      const x=focusKey.getBoundingClientRect().left-tray.getBoundingClientRect().left
      if(x<0||x+focusKey.offsetWidth>tray.clientWidth-6)tray.scrollLeft+=x-tray.clientWidth/2
    }
    reveal()
    window.addEventListener('resize',reveal)
    return ()=>window.removeEventListener('resize',reveal)
  },[nextKey,guiding])
  return <div className="key-scroll" ref={box}>
    <div className="keyboard" role="group" aria-label="屏幕键盘">
      {rows.map((r,i)=><div className="row" key={i}>
        {r.map(c=>{
          const [k,w]=typeof c==='string'?[c,1]:c
          const hit=target.includes(k)
          const paused=profile==='plus'&&held.includes('tab')&&tabGuard(stage,k)
          const extra=paused?'暂停':layer==='raw'?'':layer==='base'?base[k]:mapped[k]??(k==='tab'?'Nav':'')
          const Icon=arrows[extra]
          const cls=[k.length>1?'wide':'',k==='spc'?'space':'',k==='f'||k==='j'?'homing':'',extra?'mapped':'',
           held.includes(k)&&k in layerNames?'modifier':hit?(guiding===k?'strike':k==='tab'?'hold':'modifier'):'',down.includes(k)?'pressed':'',selected===k?'chosen':''].join(' ')
          const name=label(k==='win2'?'win':k)
          return <div className="slot" key={k} style={{flex:w}}>
            <button aria-label={name} aria-pressed={down.includes(k)} data-key={k} data-held={held.includes(k)?'yes':'no'}
              aria-description={paused?'此键暂时受保护':undefined}
              className={'key '+cls} onMouseDown={e=>e.preventDefault()}
              onClick={()=>press(k)} onMouseEnter={()=>inspect?.(k)} onFocus={()=>inspect?.(k)}
              title={name+(extra?' · '+(meanings[extra]||pretty(extra)):'')}>
              <span>{print[k]||name}</span>
              {extra&&<small>{Icon?<Icon strokeWidth={2.2}/>:capText(extra)}</small>}
            </button>
          </div>
        })}
      </div>)}
    </div>
  </div>
}

const layerOptions=[['raw','原始键盘'],['base','基础映射'],['tab','Tab 导航'],['lsft','Shift 选择'],['lctl','Ctrl 导航'],['ralt','右 Alt 扩选']]
const keyLesson:Record<string,number>={caps:1,ralt:3,tab:4,bspc:5,h:6,l:7,j:8,k:9,i:12,o:13,u:14,p:15,spc:16,lsft:5,lctl:2}
const plusOptions=[['d','D 临时扩选'],['f','F 快速移动'],['df','D + F 按词扩选'],['s','S 连续选择'],['sf','S + F 连续跳选']]
const plusLesson:Record<string,number>={n:22,m:23,',':24,'.':25,d:26,f:27,df:28,s:29,sf:29,c:30,v:30,x:31,z:31,';':32,"'":32}
const newKeys:Record<string,string>={
  n:'向左跳词',m:'向右跳词',',':'向左选词','.':'向右选词',d:'按住临时扩选',f:'按住快速移动',
  s:'点按切换连续选择，松开 Tab 关闭',c:'复制',v:'粘贴',x:'剪切',z:'撤销',';':'向左删除 · Backspace',"'":'向右删除 · Delete'
}
type Detail=[string[],string]
function details(k:string,profile:Profile):Detail[]{
  const layers=mappings(profile)
  const plus=profile==='plus'
  const simple:Record<string,[string[],string][]> = {
    caps:[[['caps'],'左 Ctrl'],[['caps','a'],'全部选中'],[['caps','c'],'复制'],[['caps','v'],'粘贴']],
    tab:[[['tab'],'点按输出 Tab'],[['tab','h'],'向左移动'],[['tab','spc'],'行尾换行']],
    spc:[[['lctl','spc'],'切换大小写'],[['tab','spc'],'行尾换行 · End + Enter']],
    bspc:[[['bspc'],'向左删除'],[['lsft','bspc'],'向右删除 · Delete']],
    lsft:[[['lsft','bspc'],'向右删除'],[['tab','lsft','o'],'选到行尾']],
    lctl:[[['lctl','spc'],'切换大小写']],
    ralt:[[['ralt'],'Ctrl + Shift'],[['tab','ralt','h'],'向左选词'],[['tab','ralt','l'],'向右选词']]
  }
  if(simple[k])return simple[k]
  const output=layers.tab[k]
  if(output?.startsWith('F'))return [
    [['tab',k],output],
    [['tab','lctl',k],pretty(layers.lctl[k])+' · 去掉 Ctrl']
  ]
  if(plus&&k in newKeys){
    const list:Detail[]=[[['tab',k],newKeys[k]+(output&&![';',"'"].includes(k)?' · '+pretty(output):'')]]
    if(isEdit(k))list.push([['tab','lsft',k],'已拦截 · 请松开额外修饰键'])
    if(['n','m'].includes(k))for(const state of ['d','s'])list.push([['tab',state,k],(state==='s'?'点 S 后选词':'按住 D 选词')+' · '+pretty(layers[state][k])])
    if(k in layerNames)for(const dir of ['h','l','i','o'])list.push([['tab',k,dir],(k==='s'?'点 S 后 ':'')+pretty(layers[k][dir])])
    return list
  }
  if(!output)return [[[k],'保留普通键位']]
  const extra:Record<string,string[]>={h:['向左选择','向左跳词','向左选词'],l:['向右选择','向右跳词','向右选词'],i:['选到行首','文档开头','选到文档开头'],o:['选到行尾','文档末尾','选到文档末尾'],j:['向下扩选','向下跳段','向下按段扩选'],k:['向上扩选','向上跳段','向上按段扩选']}
  const list:Detail[]=[['tab'],['tab','lsft'],['tab','lctl'],['tab','ralt']].map((m,i)=>{
    const out=pretty(layers[m.at(-1)!][k])
    return [[...m,k],((!i?meanings[output]:extra[k]?.[i-1])||'应用定义')+' · '+out]
  })
  if(plus)for(const [id,name] of plusOptions)list.push([['tab',...id,k],name.slice(name.lastIndexOf(' ')+1)+' · '+pretty(layers[id][k])])
  return list
}
export function Explore({open,profile}:{profile:Profile,open:(i:number)=>void}){
  const [key,setKey]=useState('h'),[preview,setPreview]=useState(''),[locked,setLocked]=useState(false)
  const [layer,setLayer]=useState('tab'),[q,setQ]=useState('')
  const active=preview||key
  const plus=profile==='plus'
  const options=plus?[...layerOptions,...plusOptions]:layerOptions
  const search=(s:string)=>s.replaceAll(' ','').toLowerCase()
  const describe=(k:string)=>details(k,profile)
  const matches=q.trim()?allKeys.filter(k=>search([label(k),...describe(k).map(([a,d])=>a.map(label).join('+')+' '+d)].join(' ')).includes(search(q))):[]
  const pick=(k:string)=>{setKey(k);setPreview('');setLocked(true);setQ('')}
  const held=layer==='tab'?['tab']:['raw','base'].includes(layer)?[]:['tab',...(plusOptions.some(([id])=>id===layer)?[...layer]:[layer])]
  const info=describe(active)
  const lesson=plus?(plusLesson[active]??(active in layout.layers.lsft?plusLesson[layer]:undefined)??keyLesson[active]):keyLesson[active]
  const isFunction=nav[active]?.startsWith('F')
  const compare=isFunction?'两版都只输出 '+pretty(mappings(profile).lctl[active])+'，不附加修饰键。'+(plus?'先点 D、F 或 S 时，请先移动或选词，再用数字行。':'')+'功能键可能触发浏览器操作，请只在屏幕上预览。'
    :plus&&active==='spc'?'Tab 和空格在行尾换行。点过 D、F、S 或做过普通编辑时，先移动或选词。粘贴后须松开 Tab，再按 Tab 和空格。':plus&&active==='v'?'保持 Tab，单独点 V 粘贴。若 V 和空格在进入导航层前重叠，会保留普通输入。粘贴后须重新按下 Tab 才能用空格换行。'
    :plus&&waitsForRelease(active)?(isEdit(active)||'nm,.'.includes(active)?'刚按 Tab 时，先单独点一下 '+label(active)+' 确认操作。目标键和方向键重叠时优先保留普通输入。':'按住 Tab 和 '+label(active)+'，再按方向键会立即导航。移动或选词前，空格、编辑键和数字行受保护。要输入普通字母，先松开 Tab。')+(isEdit(active)?'长按只执行一次，有额外修饰键时会拦截。编辑后先移动或选词，才能用空格自动换行。':'')
    :active in newKeys?'基础版没有此 Tab 组合。增强版支持'+newKeys[active]+'。':''
  return <article className="other explore">
    <div className="split wrap"><h1>键位探索</h1>
      <div className="search"><Search size={17}/><input type="search" placeholder="搜索键位或操作" aria-label="搜索键位或操作" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')setQ('');if(e.key==='Enter'&&matches[0])pick(matches[0])}}/>
      {q.trim()&&<div className="results">{matches.length?matches.map(k=><button key={k} onClick={()=>pick(k)}>{label(k)} · {describe(k).find(([a,d])=>search(a.map(label).join('+')+d).includes(search(q)))?.[1]||describe(k)[0][1]}</button>):<p>没有匹配的键位</p>}</div>}</div>
    </div>
    <p>悬停查看组合，点击键帽锁定详情。这里的操作不会触发系统快捷键。</p>
    <div className="layers">{options.map(([id,name])=><button key={id} aria-pressed={layer===id} onClick={()=>{setLayer(id);setLocked(false);setPreview('');setKey(id==='base'?'caps':'h')}}>{name}</button>)}</div>
    <div onMouseLeave={()=>setPreview('')}><Keyboard profile={profile} layer={layer} selected={active} down={[]} target={[...held,'']} inspect={k=>{if(!locked)setPreview(k)}} press={k=>{if(locked&&key===k)setLocked(false);else pick(k)}}/></div>
    <section className="detail">
      <div className="split wrap"><h2><Board size={20}/>{label(active)} {locked&&<button className="link" onClick={()=>setLocked(false)}>取消锁定 <X size={14}/></button>}</h2>
        {lesson!=null&&<button className="link" onClick={()=>open(lesson)}>练习这个键 <ChevronRight size={16}/></button>}</div>
      <div className="detailgrid">{info.map(([keys,meaning],i)=><div className={'split '+(keys.slice(0,-1).join()===held.join()?'highlight':'')} key={i}><Combo keys={keys}/><span>{meaning}</span></div>)}</div>
      {compare&&<p className="compare">{compare}</p>}
      <small>跳词和段落边界由应用决定。先按 Tab，再加修饰键。{plus?'D 和 F 按住生效，S 点按切换，松开 Tab 即关闭。':''}</small>
    </section>
  </article>
}
