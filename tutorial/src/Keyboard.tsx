import {useEffect,useRef,useState} from 'react'
import {ArrowDown, ArrowLeft,ArrowRight,ArrowUp,CornerDownLeft,Search,X,ChevronRight,Keyboard as Board} from 'lucide-react'
import {nav} from './lessons'
import {label} from './engine'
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
const base:Record<string,string>={caps:'Ctrl',tab:'Nav',ralt:'Ctrl Shift',bspc:'Del',spc:'Caps'}
export const mods=(k:string)=>['lsft','lctl','ralt','caps','rsft','rctl'].includes(k)
export function Combo({keys}:{keys:string[]}){
  return <span className="combo">{keys.map((k,i)=><span key={i}>{i>0&&<b>+</b>}<kbd className={k==='tab'?'amber':mods(k)?'purple':'mint'}>{label(k)}</kbd></span>)}</span>
}
type Props={target:string[],down:string[],held?:string[],press:(k:string)=>void, layer?:string,inspect?:(k:string)=>void,selected?:string}
export function Keyboard({target,down,held=[],press,layer='tab',inspect,selected}:Props){
  const box=useRef<HTMLDivElement>(null)
  const guiding=target.at(-1)
  useEffect(()=>{
    const tray=box.current
    const button=tray?.querySelector<HTMLButtonElement>('.strike')
    if(tray&&button&&tray.scrollWidth>tray.clientWidth){
      const x=button.getBoundingClientRect().left-tray.getBoundingClientRect().left
      if(x<0||x+button.offsetWidth>tray.clientWidth)tray.scrollLeft+=x-tray.clientWidth/2
    }
  },[guiding])
  return <div className="key-scroll" ref={box}>
    <div className="keyboard" role="group" aria-label="屏幕键盘">
      {rows.map((r,i)=><div className="row" key={i}>
        {r.map(c=>{
          const [k,w]=typeof c==='string'?[c,1]:c
          const hit=target.includes(k)
          const extra=layer==='raw'?'':layer==='base'?base[k]:nav[k]??(k==='tab'?'Nav':'')
          const Icon=arrows[extra]
          const cls=[k.length>1?'wide':'',k==='spc'?'space':'',k==='f'||k==='j'?'homing':'',extra?'mapped':'',
           hit?(guiding===k?'strike':k==='tab'?'hold':'modifier'):'',down.includes(k)?'pressed':'',selected===k?'chosen':''].join(' ')
          const name=label(k==='win2'?'win':k)
          return <div className="slot" key={k} style={{flex:w}}>
            <button aria-label={name} aria-pressed={down.includes(k)} data-key={k} data-held={held.includes(k)?'yes':'no'}
              className={'key '+cls} onMouseDown={e=>e.preventDefault()}
              onClick={()=>press(k)} onMouseEnter={()=>inspect?.(k)} onFocus={()=>inspect?.(k)}
              title={name+(extra?' · '+(meanings[extra]||extra):'')}>
              <span>{print[k]||name}</span>
              {extra&&<small>{Icon?<Icon strokeWidth={2.2}/>:extra==='PgDown'?'PgDn':extra}</small>}
            </button>
          </div>
        })}
      </div>)}
    </div>
  </div>
}

const layerOptions=[['raw','原始键盘'],['base','基础映射'],['tab','Tab 导航'],['lsft','Shift 选择'],['lctl','Ctrl 导航'],['ralt','右 Alt 扩选']]
const keyLesson:Record<string,number>={caps:1,ralt:3,tab:4,bspc:5,h:6,l:7,j:8,k:9,i:12,o:13,u:14,p:15,spc:16,lsft:5,lctl:2}
function details(k:string){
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
  const output=nav[k]
  if(output?.startsWith('F'))return [[['tab',k],output+' · 不附加修饰键']] as [string[],string][]
  if(!output)return [[[k],'保留普通键位']] as [string[],string][]
  const extra:Record<string,string[]>={h:['向左选择','向左跳词','向左选词'],l:['向右选择','向右跳词','向右选词'],i:['选到行首','文档开头','选到文档开头'],o:['选到行尾','文档末尾','选到文档末尾'],j:['向下扩选','向下跳段','向下按段扩选'],k:['向上扩选','向上跳段','向上按段扩选']}
  return [['tab'],['tab','lsft'],['tab','lctl'],['tab','ralt']].map((m,i)=>{
    const out=(layout.layers as Record<string,Record<string,string>>)[m.at(-1)!][k].replaceAll('LShift','Shift').replaceAll('LCtrl','Ctrl').replaceAll(' ',' + ')
    return [[...m,k],((!i?meanings[output]:extra[k]?.[i-1])||'应用定义')+' · '+out] as [string[],string]
  })
}
export function Explore({open}:{open:(i:number)=>void}){
  const [key,setKey]=useState('h'),[preview,setPreview]=useState(''),[locked,setLocked]=useState(false)
  const [layer,setLayer]=useState('tab'),[q,setQ]=useState('')
  const active=preview||key
  const matches=q.trim()?allKeys.filter(k=>[label(k),...details(k).map(([a,d])=>a.map(label).join('+')+' '+d)].join(' ').toLowerCase().includes(q.trim().toLowerCase())):[]
  const pick=(k:string)=>{setKey(k);setPreview('');setLocked(true);setQ('')}
  const held=layer==='tab'?['tab']:['raw','base'].includes(layer)?[]:['tab',layer]
  const info=details(active)
  const idx=layer==='lsft'?1:layer==='lctl'?2:layer==='ralt'?3:0
  return <article className="other explore">
    <div className="split wrap"><h1>键位探索</h1>
      <div className="search"><Search size={17}/><input type="search" placeholder="搜索键位或操作" aria-label="搜索键位或操作" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')setQ('');if(e.key==='Enter'&&matches[0])pick(matches[0])}}/>
      {q.trim()&&<div className="results">{matches.length?matches.map(k=><button key={k} onClick={()=>pick(k)}>{label(k)} · {details(k).find(([a,d])=>(a.map(label).join('+')+d).toLowerCase().includes(q.toLowerCase()))?.[1]||details(k)[0][1]}</button>):<p>没有匹配的键位</p>}</div>}</div>
    </div>
    <p>悬停查看组合，点击键帽锁定详情。这里的操作不会触发系统快捷键。</p>
    <div className="layers">{layerOptions.map(([id,name])=><button key={id} aria-pressed={layer===id} onClick={()=>{setLayer(id);setLocked(false);setPreview('');setKey(id==='base'?'caps':'h')}}>{name}</button>)}</div>
    <div onMouseLeave={()=>setPreview('')}><Keyboard layer={layer} selected={active} down={[]} target={[...held,'']} inspect={k=>{if(!locked)setPreview(k)}} press={k=>{if(locked&&key===k)setLocked(false);else pick(k)}}/></div>
    <section className="detail">
      <div className="split wrap"><h2><Board size={20}/>{label(active)} {locked&&<button className="link" onClick={()=>setLocked(false)}>取消锁定 <X size={14}/></button>}</h2>
        {keyLesson[active]!=null&&<button className="link" onClick={()=>open(keyLesson[active])}>练习这个键 <ChevronRight size={16}/></button>}</div>
      <div className="detailgrid">{info.map(([keys,meaning],i)=><div className={'split '+(i===idx&&info.length===4?'highlight':'')} key={i}><Combo keys={keys}/><span>{meaning}</span></div>)}</div>
      <small>跳词和段落边界由应用决定。按住 Tab 后再加修饰键。数字行输出 F1 至 F12，请在合适的应用内使用。</small>
    </section>
  </article>
}
