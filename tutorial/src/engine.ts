import layout from './layout.json'
import {bindings,nav, type Profile, type Task} from './lessons'

type Snapshot={text:string,anchor:number,head:number}
export type Doc=Snapshot & {caps:boolean,clip:string,undo?:Snapshot[]}
export function startDoc(s:string):Doc{
  const head=s.indexOf('|')
  return {text:s.replace('|',''),anchor:head,head,caps:false,clip:''}
}
export function same(a:Doc,b:Doc){
  return a.text===b.text && a.head===b.head && a.anchor===b.anchor && a.caps===b.caps && a.clip===b.clip
}
export const range=(s:Doc)=>[Math.min(s.head,s.anchor),Math.max(s.head,s.anchor)]
export function insert(s:Doc,text:string){
  const [a,b]=range(s)
  const head=a+text.length
  return {...s,text:s.text.slice(0,a)+text+s.text.slice(b),anchor:head,head}
}
// Distinct gestures can have identical output. Only the simulator can tell them apart.
const equivalents:Record<string,string>={
  pickRight:'wordSelect',eraseLeft:'back',eraseRight:'delete',n:'wordLeft',m:'wordRight'
}
export function outputOf(action:string):string{
  if(!/^(df?|sf?|f)[hjkluiopnm]$/.test(action))return equivalents[action]||action
  const extend=/^[ds]/.test(action)
  const key=action.at(-1)!
  if(key==='n'||key==='m'||action.includes('f')){
    if(key==='h'||key==='n')return extend?'pickLeft':'wordLeft'
    if(key==='l'||key==='m')return extend?'wordSelect':'wordRight'
    return (extend?'^+':'^')+key
  }
  return (extend?'+':'')+key
}
export function apply(s:Doc,action:string):Doc{
  if(action==='undoCut'){
    const prev=s.undo?.at(-1)
    return prev?{...s,...prev,undo:s.undo!.slice(0,-1)}:s
  }
  const result=edit(s,outputOf(action))
  if(result.text===s.text)return result
  const {text,head,anchor}=s
  return {...result,undo:[...(s.undo||[]).slice(-49),{text,head,anchor}]}
}
function edit(s:Doc,action:string):Doc{
  const {text,head}=s
  const [a,b]=range(s)
  const start=text.slice(0,head).lastIndexOf('\n')+1
  const end=(text+'\n').indexOf('\n',head)
  const selecting=action.includes('+')||action==='wordSelect'||action==='pickLeft'
  const motion=nav[action.replace(/^[+^]+/,'')]
  let dest=head
  switch(action){
    case 'copy':return a===b?s:{...s,clip:text.slice(a,b)}
    case 'cut':return a===b?s:insert({...s,clip:text.slice(a,b)},'')
    case 'paste':return s.clip?insert(s,s.clip):s
    case 'wordLeft':
    case 'pickLeft':dest-=text.slice(0,head).match(/\S*\s*$/)?.[0].length||0;break
    case 'wordRight':
    case 'wordSelect':dest+=text.slice(head).match(/^\S*\s*/)?.[0].length||0;break
    case '^i':case '^+i':case '^u':case '^+u':dest=0;break
    case '^o':case '^+o':case '^p':case '^+p':dest=text.length;break
    case '^k':case '^+k':dest=start===head?text.slice(0,Math.max(0,start-1)).lastIndexOf('\n')+1:start;break
    case '^j':case '^+j':dest=end+1;break
    case 'selectAll':return {...s,anchor:0,head:text.length}
    case 'case':return {...s,caps:!s.caps}
    case 'indent':return insert(s,'\t')
    case 'typeH':return insert(s,'h')
    case 'typeL':return insert(s,'l')
    case 'delete':return insert({...s,anchor:a,head:b===a?b+1:b},'')
    case 'back':return insert({...s,anchor:b===a?Math.max(0,a-1):a,head:b},'')
    case 'enter':return insert(s,'\n')
    case 'breakLine':return insert({...s,anchor:end,head:end},'\n')
    default:
      if(action.startsWith('text:'))return insert(s,action.slice(5))
      if(motion==='Left')dest=a!==b&&!selecting?a:head-1
      if(motion==='Right')dest=a!==b&&!selecting?b:head+1
      if(motion==='Home')dest=start
      if(motion==='End')dest=end
      const delta:Record<string,number>={Up:-1,Down:1,PgUp:-5,PgDown:5}
      if(delta[motion]){
        const lines=text.split('\n')
        const row=text.slice(0,head).split('\n').length-1+delta[motion]
        dest=row<0?0:row>=lines.length?text.length:lines.slice(0,row).reduce((n,l)=>n+l.length+1,0)+Math.min(head-start,lines[row].length)
      }
  }
  dest=Math.min(text.length,Math.max(0,dest))
  return {...s,head:dest,anchor:selecting?s.anchor:dest}
}
export function route(t:Task){
  const states=[startDoc(t.start)]
  for(const action of t.steps)states.push(apply(states.at(-1)!,action))
  return states
}
export function match(s:Doc,goal:Doc){
  return s.text===goal.text&&s.caps===goal.caps&&(!goal.clip||s.clip===goal.clip)&&range(s).join()===range(goal).join()
}
export function feedback(doc:Doc,target:Doc,action:string){
  if(target.clip&&doc.clip!==target.clip)return '练习剪贴板里还没有目标文字。检查选区，再复制或剪切。'
  if(doc.text!==target.text)return '文字有变化。可以撤销一步，或重置后再试。'
  if(doc.anchor!==doc.head && target.anchor!==target.head){
    const n=Math.abs(doc.anchor-doc.head)-Math.abs(target.anchor-target.head)
    return n>0?'多选了 '+n+' 个字符，反方向缩小选区。':n<0?'还差 '+(-n)+' 个字符，继续扩选。':'选区位置有偏差，请调整起点。'
  }
  if(action.startsWith('type'))return '需要恢复打字。先撤销多余的移动，松开 Tab 再输入字母。'
  const dist=target.head-doc.head
  if(!dist)return '检查选区和修饰键，再试一次。'
  if(doc.text.slice(Math.min(target.head,doc.head),Math.max(target.head,doc.head)).includes('\n'))
    return dist>0?'目标在下方，试试向下移动。':'目标在上方，试试向上移动。'
  return '下一步的位置还在'+(dist>0?'右':'左')+'侧 '+Math.abs(dist)+' 格。'
}
export const labels:Record<string,string>={tab:'Tab',caps:'CapsLock',lsft:'左 Shift',rsft:'右 Shift',lctl:'Ctrl',rctl:'右 Ctrl',lalt:'Alt',ralt:'右 Alt',spc:'空格',bspc:'Backspace',ret:'Enter',win:'Win',menu:'Menu',esc:'Esc'}
export function label(key:string){return labels[key]??key.toUpperCase()}
export const modifiers=['tab','caps','lctl','lsft','rsft','rctl','ralt']
export function navLayer(held:string[]){
  const select=held.includes('s')?'s':held.includes('d')?'d':''
  const fast=held.includes('f')?'f':''
  if(select||fast)return select+fast
  const shift=held.includes('lsft')||held.includes('rsft')
  const ctrl=held.some(k=>['caps','lctl','rctl'].includes(k))
  return held.includes('ralt')||ctrl&&shift?'ralt':shift?'lsft':ctrl?'lctl':'tab'
}
export const isEdit=(k:string)=>layout.plus.singleEdits.includes(k)
export const waitsForRelease=(k:string)=>layout.plus.deferred.includes(k)
export const isPrefix=(k:string)=>layout.plus.prefixes.includes(k)
const sensitive=(k:string)=>isEdit(k)||k==='spc'||nav[k]?.startsWith('F')
export type TabStage='waiting'|'preparing'|'ready'|'edited'|'pasted'

export function tabGuard(stage:TabStage,key:string){
  if(stage==='preparing'&&sensitive(key))return 'prefixGuard'
  if(key==='spc'&&stage==='pasted')return 'pasteGuard'
  if(key==='spc'&&stage==='edited')return 'editGuard'
}

// The browser sees raw inputs in simulation. Live mode receives only Kanata's outputs.
export function nextTabStage(stage:TabStage,key:string,action:string,repeat=false):TabStage{
  if(repeat||stage==='pasted'||action==='blocked'||action.endsWith('Guard'))return stage
  if(isPrefix(key))return stage==='waiting'?'preparing':stage
  if(key.length===1&&'hjkluiopnm,.'.includes(key))return 'ready'
  if(isEdit(key))return key==='v'?'pasted':'edited'
  return stage==='waiting'?'ready':stage
}

// Resolve only while the initial Tab is undecided. Keep D/F/S chains and
// overlapping word-selection + copy/cut, just like the layout's entry switch.
export function isTypingRoll(keys:string[]){
  if(keys.length===2&&[',','.'].includes(keys[0])&&['c','x'].includes(keys[1]))return false
  if(keys.length>1&&isPrefix(keys.at(-2)!)&&sensitive(keys.at(-1)!))return true
  return keys.length>4||keys.slice(0,-1).some(k=>layout.plus.rollKeys.includes(k))
}
export function chord(held:string[],key:string,profile:Profile='basic',stage:TabStage='ready'){
  const shift=held.includes('lsft')||held.includes('rsft')||held.includes('ralt')
  const ctrl=held.some(k=>['caps','lctl','rctl','ralt'].includes(k))
  if(profile==='plus'&&held.includes('tab')){
    const guard=tabGuard(stage,key)
    if(guard)return guard
    if(isEdit(key)&&(shift||ctrl||held.some(k=>['lalt','win','win2','lmet','rmet'].includes(k))))return 'blocked'
    const state=navLayer(held)
    if(['d','f','df','s','sf'].includes(state)&&'hjkluiopnm'.includes(key)&&key.length===1)return state+key
    if(bindings[key])return bindings[key]
  }
  if(held.includes('tab')&&nav[key]){
    if(key==='spc')return 'breakLine'
    if(nav[key].startsWith('F'))return 'function'
    if(ctrl)return outputOf((shift?'df':'f')+key)
    return (shift?'+':'')+key
  }
  if(key==='spc'&&ctrl&&!shift)return 'case'
  if(key==='a'&&ctrl&&!shift)return 'selectAll'
  if(key==='bspc')return held.includes('lsft')?'delete':'back'
  if(key==='ret')return 'enter'
  if(key==='tab')return 'indent'
  if(ctrl)return 'unsupported'
  if(key==='spc')return 'text: '
  if(key==='h'&&!shift)return 'typeH'
  if(key==='l'&&!shift)return 'typeL'
  return key.length===1?'text:'+(shift?key.toUpperCase():key):'unsupported'
}
export const outputs:Record<string,string>={ArrowLeft:'Left',ArrowRight:'Right',ArrowUp:'Up',ArrowDown:'Down',Home:'Home',End:'End',PageUp:'PgUp',PageDown:'PgDown'}
export function systemAction(key:string,ctrl:boolean,shift:boolean){
  if(key==='CapsLock')return 'case'
  const k=Object.keys(nav).find(k=>nav[k]===outputs[key])
  if(ctrl){
    if(k)return outputOf((shift?'df':'f')+k)
    if(!shift&&'cxvz'.includes(key.toLowerCase())&&key.length===1)return bindings[key.toLowerCase()]
    if(!shift&&key.toLowerCase()==='a')return 'selectAll'
    if(!shift&&key===' ')return 'case'
    return ''
  }
  if(k)return (shift?'+':'')+k
  return ({Tab:'indent',Delete:'delete',Backspace:'back',Enter:'enter'} as Record<string,string>)[key]??''
}

// Let the editor consume Enter (including Kanata's End + Enter) until the task is complete.
type PracticeKey=Pick<KeyboardEvent,'key'|'ctrlKey'|'altKey'|'metaKey'|'shiftKey'|'repeat'>
export function enterCommand(e:PracticeKey,done:boolean,ctrlHeld=false){
  if(e.key!=='Enter'||e.altKey||e.metaKey||e.shiftKey)return
  if(e.repeat)return 'ignore'
  if(e.ctrlKey||ctrlHeld)return 'reset'
  if(done)return 'advance'
}
