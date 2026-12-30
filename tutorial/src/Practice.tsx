import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {KeyboardEvent} from 'react'
import {ArrowRight,CheckCircle2,ChevronLeft,ChevronRight,ChevronDown,ChevronUp,Eye,EyeOff,FileText,Keyboard as Board,Lightbulb,Pause,Play,RotateCcw,Square,Undo2} from 'lucide-react'
import {lessons,gesture,type Profile} from './lessons'
import {enterCommand,chord,isEdit,isPrefix,nextTabStage,type TabStage,isTypingRoll,waitsForRelease,navLayer,outputOf,modifiers,feedback,range,match,apply,route,same,systemAction,label,type Doc} from './engine'
import {Keyboard,Combo} from './Keyboard'
import layout from './layout.json'

type Props={
  index:number, round:number, real:boolean, profile:Profile,lastLesson:boolean,
  completed:number, totalTasks:number, previouslyDone:boolean,
  advance:()=>void, go:(index:number)=>void,
  record:(errors:number,helped:boolean,ms:number)=>void
}
type Frame={doc:Doc,step:number}
const physical:Record<string,string>={Comma:',',Period:'.',Semicolon:';',Quote:"'",Equal:'=',Minus:'-',AltLeft:'lalt',MetaLeft:'win',MetaRight:'win2',AltRight:'ralt',ShiftLeft:'lsft',ShiftRight:'rsft',ControlLeft:'lctl',ControlRight:'rctl',CapsLock:'caps',Tab:'tab',Space:'spc',Backspace:'bspc',Enter:'ret'}
function code(e:KeyboardEvent){return physical[e.code]||e.code.replace(/^Key|^Digit/,'').toLowerCase()}
export function Practice({index,round,real,profile,lastLesson,completed,totalTasks,previouslyDone,advance,go,record}:Props){
  const lesson=lessons[index], task=lesson.rounds[round], states=route(task), total=task.steps.length
  const plus=profile==='plus', editing=lesson.chapter===6
  const nextLabel=!round?'独立练习':lastLesson?'查看统计':'下一课'
  const [frame,renderFrame]=useState<Frame>({doc:states[0],step:0})
  // Several waiting key presses can be resolved in one browser event.
  const latest=useRef(frame)
  function setFrame(next:Frame){latest.current=next;renderFrame(next)}
  const [msg,setMsg]=useState(''),[bad,setBad]=useState(false),[hint,setHint]=useState(!round)
  const [visible,setVisible]=useState(true),[held,setHeld]=useState<string[]>([]),[flash,setFlash]=useState<string[]>([])
  const [demo,setDemo]=useState(-1),[paused,setPaused]=useState(false),[slow,setSlow]=useState(false)
  const [focused,setFocused]=useState(false)
  const casePreview=useRef<HTMLDivElement>(null)
  const editor=useRef<HTMLTextAreaElement>(null),mirror=useRef<HTMLDivElement>(null)
  const history=useRef<Frame[]>([]),errors=useRef(0),helped=useRef(false),marked=useRef(false)
  const clock=useRef(0),time=useRef(0),flashId=useRef(0),prefersIME=useRef(false)
  const physicalHeld=useRef(new Set<string>()),tabTime=useRef(0),tabUsed=useRef(false)
  const pending=useRef<{keys:string[],timer:number}|null>(null)
  // Resolve bursts from the same key event synchronously, then display the final stage.
  const stage=useRef<TabStage>('waiting')
  const [displayStage,showStage]=useState<TabStage>('waiting')
  function setStage(next:TabStage){
    if(stage.current!==next){stage.current=next;showStage(next)}
  }
  const noRepeat=useRef(new Set<string>())
  const inDemo=demo>=0, done=frame.step===total
  const pos=inDemo?Math.min(total,Math.floor((demo+1)/2)):frame.step
  const doc=inDemo?states[pos]:frame.doc
  const current=task.steps[Math.min(pos,total-1)], keys=gesture(current)
  const isCase=index===2, isTab=current==='indent'
  const reveal=inDemo||hint||isCase
  const ready=done&&!inDemo
  const retryHeld=held.length===1&&['lctl','rctl','caps'].includes(held[0])
  const displayKeys=ready?[...held,'ret']:!reveal||pos===total?[]:keys
  const page=doc.text.split('\n').length>4
  const rows=page?5:Math.max(1,Math.min(4,doc.text.split('\n').length))
  function focus(){(editor.current??casePreview.current)?.focus({preventScroll:true})}
  function stopClock(){
    if(clock.current)time.current+=performance.now()-clock.current
    clock.current=0
  }
  function cancelPending(){
    if(pending.current)clearTimeout(pending.current.timer)
    pending.current=null
  }
  function clearKeys(){
    cancelPending()
    setStage('waiting')
    clearTimeout(flashId.current);physicalHeld.current.clear();noRepeat.current.clear(); setHeld([]);setFlash([]);tabTime.current=0;tabUsed.current=false
  }
  function startClock(){if(!clock.current&&!document.hidden)clock.current=performance.now()}
  useEffect(()=>{
    if(window.matchMedia('(pointer:fine)').matches)focus()
    const lose=()=>{stopClock();clearKeys();setPaused(true)}
    window.addEventListener('blur',lose)
    return ()=>{cancelPending();window.removeEventListener('blur',lose);clearTimeout(flashId.current)}
  },[])
  function align(){
    const area=editor.current
    if(!area||!mirror.current)return
    mirror.current.scrollTop=area.scrollTop
    mirror.current.scrollLeft=area.scrollLeft
  }
  useLayoutEffect(()=>{
    const area=editor.current
    if(!area||prefersIME.current)return
    const [a,b]=range(doc)
    area.setSelectionRange(a,b,doc.head<doc.anchor?'backward':'forward')
    const line=doc.text.slice(0,doc.head).split('\n').length-1
    const height=parseFloat(getComputedStyle(area).lineHeight)
    area.scrollTop=page?Math.max(0,(line-2)*height):0
    const marker=mirror.current?.querySelector('i')
    if(marker instanceof HTMLElement){
      const x=marker.offsetLeft
      if(x<area.scrollLeft||x>area.scrollLeft+area.clientWidth-8)area.scrollLeft=Math.max(0,x-area.clientWidth*.6)
    }
    align()
  },[doc.text,doc.head,doc.anchor,doc.caps,focused,inDemo,frame,page])
  useEffect(()=>{
    if(!inDemo||paused)return
    const id=setTimeout(()=>{
      if(demo>=total*2){setDemo(-1);if(!done)setMsg('演示结束，轮到你了。');setBad(false);focus()}
      else setDemo(demo+1)
    },(slow?1450:770)*(demo===total*2?1.4:1))
    return ()=>clearTimeout(id)
  },[inDemo,demo,paused,slow,total,done])
  useEffect(()=>{
    if(!focused||inDemo||done||hint||isCase)return
    const id=setTimeout(()=>{if(!bad)setMsg('想不起来时，可以点「提示」查看下一步。')},9000)
    return ()=>clearTimeout(id)
  },[focused,inDemo,done,hint,frame,isCase,bad])
  function reset(){
    setFrame({doc:states[0],step:0});history.current=[];setDemo(-1);clearKeys()
    setMsg('');setBad(false);marked.current=false;helped.current=false;errors.current=0;time.current=0;clock.current=0
    setHint(!round);focus();startClock()
  }
  function undo(){
    const prev=history.current.pop()
    if(prev){setFrame(prev);setMsg('已撤销一步。');setBad(false);clearKeys();focus()}
  }
  function error(message:string){
    errors.current++;setBad(true);setMsg(message)
  }
  function commit(next:Doc,action:string,assisted=false){
    if(done||inDemo||marked.current)return
    const frame=latest.current, current=task.steps[frame.step]
    startClock()
    if(assisted)helped.current=true
    if(history.current.length>100)history.current.shift()
    history.current.push(frame)
    const expected=states[frame.step+1]
    const partOfMacro=current==='breakLine'&&action==='o'
    const isMacro=current==='breakLine'&&(action==='enter'||action==='breakLine')
    const equivalent=real&&outputOf(current)===outputOf(action)
    const alternative=round===1&&!isCase&&action!=='mouse'&&!same(next,frame.doc)
    const accept=match(next,expected)&&(action===current||equivalent||isMacro||alternative)
    let step=frame.step
    if(accept)step++
    else if(alternative&&match(next,states[total])&&(task.steps.at(-1)!=='undoCut'||action==='undoCut'))step=total
    else if(!partOfMacro&&!same(next,frame.doc)){
      const earlier=states.slice(0,frame.step+1).findIndex(s=>same(next,s))
      if(earlier>=0)step=earlier
    }
    if(step===total){
      stopClock();marked.current=true;clearKeys();history.current=[]
      setFrame({doc:{...next,clip:'',undo:undefined},step})
      record(errors.current,helped.current,Math.round(time.current))
      setMsg(previouslyDone?'重练完成':assisted||helped.current?'已辅助完成':round?'独立练习完成':'跟练完成')
      setBad(false)
      return
    }
    setFrame({doc:next,step})
    if(accept||partOfMacro){setMsg('');setBad(false)}
    else if(action==='mouse'){setMsg('已调整光标。可点重置恢复起点。');setBad(false)}
    else if(!same(next,frame.doc)&&same(next,states[step])){setMsg('已回到目标路径，继续练习。');setBad(false)}
    else if(match(next,expected)||same(next,frame.doc))error('这一步请尝试提示的操作，或撤销后重试。')
    else error(feedback(next,expected,current))
  }
  function perform(action:string,pressed:string[],assisted=false){
    if(done||inDemo)return
    if(action==='pasteGuard'){
      setBad(false);setMsg('已保护本次粘贴。请松开 Tab，再按 Tab 和空格换行。');return
    }
    if(action==='prefixGuard'){
      setBad(false);setMsg('D、F、S 只准备导航。请先移动或选词，也可以松开 Tab 再用快捷键。');return
    }
    if(action==='editGuard'){
      setBad(false);setMsg('编辑后暂停换行。先点方向键或选词，或松开 Tab 再按 Tab 和空格。');return
    }
    if(action==='blocked'){error('已拦截编辑。请松开额外的修饰键，重新按一次编辑键。');return}
    const frame=latest.current
    if(!editing&&['copy','cut','paste','undoCut'].includes(action)){
      error('请在增强版第七章练习复制、剪切、粘贴和撤销。');return
    }
    if(action==='paste'&&!frame.doc.clip){error('练习剪贴板为空。先选中文字，再复制或剪切。');return}
    if((action==='cut'||action==='copy')&&frame.doc.head===frame.doc.anchor){error('先选中要'+(action==='cut'?'剪切':'复制')+'的文字。');return}
    if(action==='undoCut'&&!frame.doc.undo?.length){error('本题还没有可撤销的文本编辑。');return}
    if(action==='function'||action==='unsupported'){
      error(action==='function'?'功能键只在键位探索中预览。':'这个组合不在本题中，请松开修饰键再试。');return
    }
    clearTimeout(flashId.current)
    setFlash(pressed);flashId.current=window.setTimeout(()=>setFlash([]),185)
    commit(apply(frame.doc,action),action,assisted)
  }
  function localMod(k:string,keys:string[]){
    return plus&&keys.includes('tab')&&isPrefix(k)
  }
  function simulate(heldKeys:string[],key:string,repeat=false){
    const action=chord(heldKeys,key,profile,stage.current)
    if(plus&&heldKeys.includes('tab')){
      setStage(nextTabStage(stage.current,key,action,repeat))
      if(action.endsWith('Guard')&&physicalHeld.current.has('tab'))noRepeat.current.add(key)
    }
    return action
  }
  function virtual(k:string){
    if(inDemo)return
    if(window.matchMedia('(pointer:fine)').matches)focus()
    if(k==='ret'&&retryHeld){reset();return}
    if(done){
      if(k==='ret')advance()
      else if(['lctl','rctl','caps'].includes(k))setHeld(h=>h.includes(k)?[]:[k])
      return
    }
    startClock()
    if((modifiers.includes(k)&&!(k==='tab'&&isTab))||localMod(k,held)||(plus&&held.includes('tab')&&['lalt','win','win2'].includes(k))){
      if(k==='tab')setStage('waiting')
      else if(plus&&held.includes('tab'))setStage(nextTabStage(stage.current,k,''))
      setHeld(h=>h.includes(k)?h.filter(x=>x!==k&&!(k==='tab'&&localMod(x,h))):[...h,k])
      setMsg('');setBad(false);return
    }
    const action=simulate(held,k)
    if(action.endsWith('Guard')){perform(action,[...held,k]);return}
    const following=task.steps[pos+1]
    const sustain=action===current && following && held.includes('tab') && gesture(following).includes('tab')
    if(!held.includes('s'))setHeld(sustain?held.filter(mod=>gesture(following).includes(mod)):[])
    perform(action,[...held,k],real&&!isCase)
  }
  function localPress(k:string){
    const active=physicalHeld.current
    setStage(nextTabStage(stage.current,k,''))
    if(k==='s'&&active.has(k))active.delete(k)
    else active.add(k)
    setHeld([...active]);setMsg('');setBad(false)
  }
  // The first release, a direct navigation key or the timeout settles the whole queue.
  function resolvePending(tabFirst=false){
    if(!pending.current)return
    const {keys}=pending.current
    cancelPending()
    if(tabFirst||isTypingRoll(keys)){
      physicalHeld.current.delete('tab');tabTime.current=0;setStage('waiting')
      setHeld([...physicalHeld.current])
      perform('text:\t'+keys.map(k=>k==='spc'?' ':k).join(''),keys)
      setMsg('已保留 Tab 和普通字符。要使用快捷键，请按住 Tab，先点一下目标键。')
      return
    }
    for(const k of keys){
      if(marked.current)break
      if(localMod(k,[...physicalHeld.current]))localPress(k)
      else{
        if(isEdit(k))noRepeat.current.add(k)
        perform(simulate([...physicalHeld.current],k),[k])
      }
    }
  }
  function down(e:KeyboardEvent<HTMLElement>){
    if(e.nativeEvent.isComposing||e.nativeEvent.keyCode===229||prefersIME.current)return
    if(e.key==='Escape'){
      e.preventDefault();clearKeys();setDemo(-1);e.currentTarget.blur();return
    }
    if(inDemo)return
    const command=enterCommand(e,done,retryHeld)
    if(command){
      e.preventDefault()
      if(command==='reset')reset()
      else if(command==='advance')advance()
      return
    }
    if(done)return
    const k=code(e)
    const inPlusTab=!real&&plus&&physicalHeld.current.has('tab')
    if(!real&&plus&&e.repeat&&noRepeat.current.has(k)){e.preventDefault();return}
    if(inPlusTab&&k==='tab'&&e.repeat){e.preventDefault();return}
    if(inPlusTab&&isEdit(k)&&(e.altKey||e.metaKey)){
      e.preventDefault();tabUsed.current=true;noRepeat.current.add(k)
      if(!e.repeat)perform('blocked',[])
      return
    }
    if(inPlusTab&&pending.current&&['lalt','win','win2'].includes(k))resolvePending(true)
    if(e.metaKey||e.altKey&&e.code!=='AltRight'&&!physicalHeld.current.has('ralt'))return
    if(e.key==='Tab'&&(e.shiftKey||e.ctrlKey||e.altKey))return
    if(real&&e.key==='Tab'&&!isTab)return
    if(isCase){if(e.key!=='Tab')e.preventDefault();return}
    if(inPlusTab){
      if(pending.current?.keys.includes(k)){e.preventDefault();return}
      const wait=layout.plus.holdMs-(performance.now()-tabTime.current)
      if(!tabUsed.current&&wait<=0)setStage('ready')
      const deciding=(!tabUsed.current||pending.current)&&wait>0
      if(deciding&&waitsForRelease(k)){
        e.preventDefault()
        tabUsed.current=true
        pending.current??={keys:[],timer:window.setTimeout(()=>resolvePending(),wait)}
        pending.current.keys.push(k)
        return
      }
      if(deciding&&(layout.plus.tapKeys.includes(k)||(pending.current&&isTypingRoll([...pending.current.keys,k])))){
        const literal=k.length===1||k==='spc'
        if(pending.current){
          if(literal)pending.current.keys.push(k)
          resolvePending(true)
        }else{
          perform('text:\t'+k,['tab',k])
          physicalHeld.current.delete('tab');tabTime.current=0
          setHeld([...physicalHeld.current])
        }
        if(literal){e.preventDefault();return}
      }
      resolvePending()
      if(marked.current){e.preventDefault();return}
      if(isEdit(k)){
        e.preventDefault();noRepeat.current.add(k);tabUsed.current=true
        if(!e.repeat)perform(simulate([...physicalHeld.current],k),[k])
        return
      }
    }
    if(editing&&e.ctrlKey&&!e.shiftKey&&['c','v','x','z'].includes(k)){
      e.preventDefault()
      if(!e.repeat)perform(systemAction(k,true,false),[])
      return
    }
    if((e.ctrlKey&&e.key==='z')||(!real&&physicalHeld.current.has('caps')&&k==='z')){e.preventDefault();undo();return}
    if(!real&&localMod(k,[...physicalHeld.current])){
      e.preventDefault()
      if(e.repeat)return
      tabUsed.current=true
      localPress(k)
      return
    }
    if(!real&&modifiers.includes(k)){
      e.preventDefault()
      if(e.repeat)return
      physicalHeld.current.add(k);setHeld([...physicalHeld.current])
      if(k==='tab'){
        tabUsed.current=plus&&physicalHeld.current.size>1
        setStage(tabUsed.current?'ready':'waiting');tabTime.current=performance.now()
      }else if(tabTime.current){
        tabUsed.current=true
        if(plus)setStage(nextTabStage(stage.current,k,''))
      }
      return
    }
    let action=''
    if(!real&&physicalHeld.current.size){
      const mods=[...physicalHeld.current]
      if(tabTime.current)tabUsed.current=true
      action=simulate(mods,k,e.repeat)
    }else{
      if(held.length&&(!real||!e.ctrlKey)&&!modifiers.includes(k)){
        e.preventDefault();virtual(k);return
      } else action=systemAction(e.key,e.ctrlKey,e.shiftKey)
    }
    if(action){
      e.preventDefault()
      // Kanata's End + Enter macro arrives as two separate events.
      perform(action,real?[]:[k])
    }else if(e.key.length===1&&!e.ctrlKey&&!e.altKey){
      e.preventDefault()
      perform(e.key==='h'?'typeH':e.key==='l'?'typeL':'text:'+e.key,real?[]:[k])
    }
  }
  function up(e:KeyboardEvent<HTMLTextAreaElement>){
    if(real||inDemo||done)return
    const k=code(e)
    if(pending.current&&(pending.current.keys.includes(k)||k==='tab')){
      resolvePending(k==='tab'&&performance.now()-tabTime.current<=layout.plus.holdMs)
    }
    noRepeat.current.delete(k)
    if(k==='s'||!physicalHeld.current.delete(k))return
    if(k==='tab')for(const name of ['s','d','f'])physicalHeld.current.delete(name)
    setHeld([...physicalHeld.current])
    if(k==='tab'){
      setStage('waiting')
      if(tabTime.current&&!tabUsed.current&&performance.now()-tabTime.current<layout.holdMs)perform('indent',['tab'])
      tabTime.current=0
    }
  }
  function syncCursor(el:HTMLTextAreaElement){
    if(done||inDemo||isCase)return
    const back=el.selectionDirection==='backward'
    const next={...doc,anchor:back?el.selectionEnd:el.selectionStart,head:back?el.selectionStart:el.selectionEnd}
    if(!same(next,doc))commit(next,'mouse',true)
  }
  function input(el:HTMLTextAreaElement){
    if(prefersIME.current)return
    const next={...doc,text:el.value,head:el.selectionEnd,anchor:el.selectionStart}
    if(!same(next,doc))commit(next,'input',true)
  }
  function toggleDemo(){
    if(inDemo){setPaused(!paused);return}
    clearKeys();stopClock();setDemo(0);setPaused(false);setVisible(true);if(!done)helped.current=true
  }
  const [a,b]=range(doc)
  const marker=task.mark?doc.text.indexOf(task.mark):-1
  const caret=doc.head
  const output=doc.text.split('').map((c,i)=><span key={i} className={(i>=a&&i<b?'selectedChar ':'')+(marker>=0&&i>=marker&&i<marker+(task.mark?.length||0)?'marked':'')}>{i===caret&&<i/>}{c}</span>)
  const shownStep=inDemo&&demo%2?pos-1:pos
  const target=inDemo&&demo%2?gesture(task.steps[pos-1]):displayKeys
  const snapshot=inDemo?demo%2?target:target.slice(0,-1):[...held,...flash]
  const active=inDemo?snapshot:held
  const latch=active.includes('s')
  const showLatch=target.includes('s')
  const layer=ready?'raw':active.includes('tab')?navLayer(active):target.includes('tab')&&current!=='indent'?navLayer(target):target.length?'base':'raw'
  const switchOn=showLatch&&((inDemo||real&&!held.length)?shownStep===0:!latch)
  const stepCol=doc.text.slice(0,doc.head).split('\n')
  const isTyping=target.length===1&&['h','l'].includes(target[0])
  const showHelp=inDemo?'观察亮起的键帽和文字变化。停止演示可回到刚才的位置。':done?'可以按实体键，也可以点击屏幕键盘上的 Enter。':isCase?'请点击屏幕键盘，修饰键点一次即可锁定。':real?plus?'实战需运行增强版。只想体验？选「模拟」并点屏幕键盘。':'在文本框内使用 Kanata，Esc 退出。':'在练习框内模拟按键，按 Esc 退出。'
  return <article className="practice">
    <div className="split titleline"><h1>{lesson.title}</h1>
      <div className="actions">
        {inDemo&&<><button className="quiet" onClick={()=>setSlow(!slow)}>{slow?'0.5×':'1×'}</button><button title="停止演示" aria-label="停止演示" className="icon" onClick={()=>{setDemo(-1);focus()}}><Square size={16}/></button></>}
        <button className="outline" onClick={toggleDemo}>{inDemo&&!paused?<Pause/>:<Play/>}{inDemo?paused?'继续':'暂停':'观看演示'}</button>
      </div></div>
    <p className="description">{round&&!hint&&!inDemo?'独立完成新任务。需要帮助时，可以展开提示。':lesson.tip}</p>
    <section className={'editor '+(done&&!inDemo?'success':bad&&!inDemo?'wrong':'')}>
      <div className="split edtop">
        <div><FileText size={16}/><span>{task.goal}</span></div>
        <div className="actions">
          <button disabled={inDemo||done||!history.current.length} title="撤销一步" aria-label="撤销一步" className="icon" onClick={undo}><Undo2/></button>
          <button className="icon" title="重置本题（Ctrl + Enter）" aria-label="重置本题" aria-keyshortcuts="Control+Enter" onClick={reset}><RotateCcw/></button>
        </div>
      </div>
      <div className={'writing '+(rows>1?'multi ':'')+(focused&&!inDemo?'editing ':'')+(isCase?'case':'')} onClick={focus}>
        {isCase?<div className="casePreview" ref={casePreview} tabIndex={0} onKeyDown={down}>{doc.caps?doc.text.toUpperCase():doc.text}<small>Caps Lock {doc.caps?'开':'关'}</small></div>:
        <div className="paper" style={{height:rows*1.6+'em'}}>
          <div aria-hidden="true" className="mirror" ref={mirror}>{output}{caret===doc.text.length&&<i/>}{'\u200b'}</div>
          <textarea aria-label="练习文本" spellCheck={false} autoComplete="off" autoCapitalize="off" wrap="off"
            ref={editor} value={doc.text} readOnly={done||inDemo} rows={rows} onKeyDown={down} onKeyUp={up}
            onCopy={e=>{e.preventDefault();if(editing)perform('copy',[],true)}}
            onCut={e=>{e.preventDefault();if(editing)perform('cut',[],true)}}
            onPaste={e=>{e.preventDefault();if(editing)perform('paste',[],true)}}
            onChange={e=>input(e.currentTarget)} onScroll={align}
            onPointerUp={e=>syncCursor(e.currentTarget)}
            onCompositionStart={()=>{prefersIME.current=true}} onCompositionEnd={e=>{prefersIME.current=false;input(e.currentTarget)}}
            onFocus={()=>{setFocused(true);if(!inDemo&&!done)startClock()}} onBlur={()=>{setFocused(false);stopClock();clearKeys()}}/>
        </div>}
      </div>
      <div className="split status"><span className={focused||inDemo?'online':''}><em/>{inDemo?'演示中':done?'已完成 '+completed+' / '+totalTasks+' 题':isCase?'模拟大小写':focused?'正在练习':'点击文字开始'}</span>
        {!isCase&&<span>行 {stepCol.length}　列 {stepCol.at(-1)!.length+1}{a!==b?'　已选 '+(b-a):''}</span>}</div>
      {editing&&<div className="clip" aria-live="polite">
        <span>练习剪贴板</span><code>{doc.clip||'空'}</code><span>{doc.clip.length} 字符 · 仅本题</span>
      </div>}
    </section>
    <div className="coach split">
      <div className={'note '+(bad&&!inDemo?'red':done&&!inDemo?'good':'')} aria-live="polite">
        {done&&!inDemo?<CheckCircle2/>:total>1?<small className="stepno">{Math.min(total,shownStep+1)} / {total}</small>:<Lightbulb/>}
        {ready?<><span>{msg}</span><span className="continueHint">按 <kbd>Enter</kbd> {retryHeld?'重练本题':!round?'进入独立练习':lastLesson?'查看统计':'进入下一课'}</span></>
          :msg&&!inDemo?<span>{msg}</span>:reveal&&showLatch?<><span>按住</span><Combo keys={['tab']}/>
          {switchOn?<><span>点一下</span><Combo keys={['s']}/><span>再点</span></>:<span>保持选择，点按</span>}
          <Combo keys={target.slice(-1)}/></>:reveal&&target.length?<><span>{isTyping?'松开 Tab，输入':target.length>1?'按住':'点按'}</span>
          {target.length>1?<><Combo keys={target.slice(0,-1)}/><span>点按</span><Combo keys={target.slice(-1)}/></>:<Combo keys={target}/>}
          {task.steps[pos+1]===current&&task.steps[pos]===current&&<span>连续 {task.steps.slice(pos).findIndex(x=>x!==current)<0?total-pos:task.steps.slice(pos).findIndex(x=>x!==current)} 次</span>}</>:<span>{inDemo?'演示结束':'试着独立完成，或查看下一步提示。'}</span>}
      </div>
      {done&&!inDemo&&<button className="quiet retry" onClick={reset} aria-label="重练本题"><RotateCcw/>重练 <kbd>Ctrl + Enter</kbd></button>}
      {!done&&!inDemo&&!isCase&&<button className="quiet" onClick={()=>{if(!hint||msg){setHint(true);helped.current=true;setMsg('');setBad(false);setVisible(true)}else setHint(false);focus()}}>{reveal&&!msg?<EyeOff/>:<Eye/>}{reveal&&!msg?'隐藏提示':'查看提示'}</button>}
    </div>
    <div className="split boardbar"><button className="quiet" disabled={isCase||inDemo} onClick={()=>setVisible(!visible)}><Board/>{visible?'屏幕键盘':'展开键盘'}{visible?<ChevronUp/>:<ChevronDown/>}</button>
      {latch&&<strong className="selectOn" role="status">S · 连续选择已开启</strong>}
      {visible&&<div className="legend"><span><i/>按住</span><span><i/>修饰键</span><span><i/>目标键</span></div>}
    </div>
    {visible&&<Keyboard profile={profile} target={target} down={snapshot} held={active} stage={displayStage} press={virtual} layer={layer}/>}
    <div className="underboard split"><span>{held.includes('s')?'再点 S 或松开 Tab 结束连续选择，已选文字会保留。':held.length?'已按住 '+held.map(label).join(' + ')+'，再点一次可松开。':showHelp}</span>
      {held.length>0?<button className="link" onClick={()=>{clearKeys();focus()}}>全部松开</button>:<span>{inDemo?'演示不计入进度':real&&!isCase?'键盘图显示建议手势':'点击虚拟键可练习'}</span>}</div>
    <footer className="split">
      <button className="quiet" disabled={!index} onClick={()=>go(index-1)}><ChevronLeft/>上一课</button>
      <div className="stages"><span className={round?'completed':'current'}>跟随练习</span><ChevronRight size={15}/><span className={round?'current':''}>独立完成</span></div>
      <button className={ready?'primary':'outline'} disabled={inDemo} aria-keyshortcuts={ready&&!retryHeld?'Enter':undefined} onClick={advance}>{nextLabel}<ArrowRight/></button>
    </footer>
  </article>
}
