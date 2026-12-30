import {nav, type Task} from './lessons'

export type Doc={text:string, anchor:number, head:number, caps:boolean}
export function startDoc(s:string):Doc{
  const head=s.indexOf('|')
  return {text:s.replace('|',''),anchor:head,head,caps:false}
}
export function same(a:Doc,b:Doc){
  return a.text===b.text && a.head===b.head && a.anchor===b.anchor && a.caps===b.caps
}
export const range=(s:Doc)=>[Math.min(s.head,s.anchor),Math.max(s.head,s.anchor)]
export function insert(s:Doc,text:string){
  const [a,b]=range(s)
  const head=a+text.length
  return {...s,text:s.text.slice(0,a)+text+s.text.slice(b),anchor:head,head}
}
export function apply(s:Doc,action:string):Doc{
  const {text,head}=s
  const [a,b]=range(s)
  const start=text.slice(0,head).lastIndexOf('\n')+1
  const end=(text+'\n').indexOf('\n',head)
  const selecting=action.startsWith('+')||action==='wordSelect'
  const motion=nav[action.replace(/^\+/,'')]
  let dest=head
  switch(action){
    case 'selectAll':return {...s,anchor:0,head:text.length}
    case 'case':return {...s,caps:!s.caps}
    case 'indent':return insert(s,'\t')
    case 'typeH':return insert(s,'h')
    case 'typeL':return insert(s,'l')
    case 'delete':return insert({...s,anchor:a,head:b===a?b+1:b},'')
    case 'back':return insert({...s,anchor:b===a?Math.max(0,a-1):a,head:b},'')
    case 'enter':return insert(s,'\n')
    case 'breakLine':return insert({...s,anchor:end,head:end},'\n')
    case 'wordSelect':dest+=text.slice(head).match(/^\S*\s*/)?.[0].length||0;break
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
  return s.text===goal.text&&s.caps===goal.caps&&range(s).join()===range(goal).join()
}
export function feedback(doc:Doc,target:Doc,action:string){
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
export function chord(held:string[],key:string){
  const shift=held.includes('lsft')||held.includes('rsft')||held.includes('ralt')
  const ctrl=held.some(k=>['caps','lctl','rctl','ralt'].includes(k))
  if(held.includes('tab')&&nav[key]){
    if(key==='spc')return 'breakLine'
    if(ctrl)return shift&&key==='l'?'wordSelect':'unsupported'
    if(nav[key].startsWith('F'))return 'function'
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
  if(ctrl){
    if(shift&&key==='ArrowRight')return 'wordSelect'
    if(!shift&&key.toLowerCase()==='a')return 'selectAll'
    if(!shift&&key===' ')return 'case'
    return ''
  }
  const k=Object.keys(nav).find(k=>nav[k]===outputs[key])
  if(k)return (shift?'+':'')+k
  return ({Tab:'indent',Delete:'delete',Backspace:'back',Enter:'enter'} as Record<string,string>)[key]??''
}
