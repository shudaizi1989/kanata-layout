import {createRoot} from 'react-dom/client'
import {useEffect,useRef,useState} from 'react'
import {ArrowRight,BookOpen,ChartNoAxesColumn,Check,CheckCircle2,ChevronDown,ChevronRight,CircleHelp,House,Keyboard,Maximize,Menu,Minimize,Moon,ShieldCheck,PanelLeft,Sun,X} from 'lucide-react'
import {Explore} from './Keyboard'
import {Safety} from './Safety'
import {Practice} from './Practice'
import {syllabus,chapters,commonCount,type Profile} from './lessons'
import {readSettings,storeKey,summarizeProgress,type Mode,type Progress} from './progress'
import layout from './layout.json'
import './style.css'
import './extra.css'

type Page='home'|'course'|'explore'|'safety'|'stats'
const read=()=>readSettings(key=>localStorage.getItem(key))
const pages=[['home','学习首页',House],['course','交互课程',BookOpen],['explore','键位探索',Keyboard],['safety','安全练习',ShieldCheck],['stats','学习统计',ChartNoAxesColumn]] as const
const pad=(n:number)=>String(n).padStart(2,'0')
const minutes=(ms:number)=>ms<60000?Math.round(ms/1000)+' 秒':Math.round(ms/6000)/10+' 分钟'
function App(){
  const [db,setDb]=useState(read)
  const [page,setPage]=useState<Page>('course'),[wide,setWide]=useState(false),[drawer,setDrawer]=useState(false)
  const [collapsed,setCollapsed]=useState(false), [saved,setSaved]=useState(true)
  const [reload,setReload]=useState(0)
  const toc=useRef<HTMLDivElement>(null)
  const help=useRef<HTMLDialogElement>(null)
  const menuTrigger=useRef<HTMLButtonElement>(null)
  const dismissMenu=useRef<HTMLButtonElement>(null)
  const menuWasOpen=useRef(false)
  const {mode,light,profile}=db, data=db[mode], {records}=data, {last,round}=data[profile]
  const {lessons,groups}=syllabus(profile), total=lessons.length, lesson=lessons[last]
  const plus=profile==='plus', version=plus?'增强版':'基础版'
  const [expanded,setExpanded]=useState(lesson.chapter)
  const {completed,totalTasks,totalMs,byLesson,byChapter:counts}=summarizeProgress(lessons,records)
  const finished=(num:string)=>byLesson[num]===2
  const count=counts.reduce((a,b)=>a+b,0)
  const commonDone=counts.slice(0,4).reduce((a,b)=>a+b,0)
  const recommended=lessons.map((l,i)=>({l,i,r:records[l.num+'/1']})).filter(({r})=>r)
    .sort((x,y)=>(y.r.errors-y.r.solo)/y.r.attempts-(x.r.errors-x.r.solo)/x.r.attempts).slice(0,3)
  const review=()=>recommended.length>0&&<><h2>建议复习</h2>{recommended.map(({l,i,r})=>
    <button key={l.num} className="courseRow split" onClick={()=>go(i,1)}><b>{l.num}　{l.short}</b>已练 {r.attempts} 次<ChevronRight size={16}/></button>)}</>
  const title=pages.find(([id])=>id===page)![1]
  useEffect(()=>{
    try{localStorage.setItem(storeKey,JSON.stringify(db));setSaved(true)}catch{setSaved(false)}
    document.documentElement.dataset.theme=light?'light':'dark'
  },[db,light])
  useEffect(()=>{
    window.scrollTo({top:0});setDrawer(false)
    document.title=(page==='course'?lesson.title:title)+' · '+version+' · Kanata Lab 2.0'
  },[page,last,round,title,lesson,version,mode])
  useEffect(()=>{setExpanded(lesson.chapter)},[lesson])
  useEffect(()=>{
    const panel=toc.current
    const current=panel?.querySelector<HTMLElement>('[aria-current="step"]')
    if(!panel||!current)return
    const reveal=()=>{
      const y=current.getBoundingClientRect().top-panel.getBoundingClientRect().top
      if(y<0||y+current.offsetHeight>panel.clientHeight)panel.scrollTop+=y-panel.clientHeight/2
    }
    reveal()
    const observer=new ResizeObserver(reveal)
    observer.observe(panel)
    return ()=>observer.disconnect()
  },[drawer,expanded,last,page,collapsed,wide,profile])
  useEffect(()=>{
    if(drawer)dismissMenu.current?.focus()
    else if(menuWasOpen.current)menuTrigger.current?.focus({preventScroll:true})
    menuWasOpen.current=drawer
    const screen=matchMedia('(max-width:1000px)')
    const resized=()=>{if(!screen.matches)setDrawer(false)}
    screen.addEventListener('change',resized)
    return ()=>screen.removeEventListener('change',resized)
  },[drawer])
  useEffect(()=>{
    const close=(e:globalThis.KeyboardEvent)=>{if(e.key==='Escape'){setDrawer(false);setWide(false)}}
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[])
  function update(patch:Partial<Progress>){
    setDb(old=>({...old,[mode]:{...old[mode],...patch}}))
  }
  function go(i:number,r=0){
    setPage('course');setDrawer(false);setReload(n=>n+1);update({[profile]:{last:i,round:r}})
    setExpanded(lessons[i].chapter)
  }
  function navigate(id:Page){
    setPage(id);setDrawer(false);setWide(false);setExpanded(lesson.chapter)
  }
  function record(errors:number,assisted:boolean,ms:number){
    const key=lesson.num+'/'+round
    const prev=records[key]||{attempts:0,ms:0,errors:0,solo:0}
    update({records:{...records,[key]:{attempts:prev.attempts+1,ms:prev.ms+ms,errors:prev.errors+errors,solo:prev.solo+Number(round&&!assisted)}}})
  }
  function switchCourse(p:Profile,m:Mode){
    if(p==='basic'&&page==='safety')navigate('course')
    setDb({...db,profile:p,mode:m})
    setExpanded(syllabus(p).lessons[db[m][p].last].chapter)
  }
  const modeName=mode==='live'?'实战':'模拟'
  const next=lessons.findIndex((l,i)=>!finished(l.num)&&i>=last)
  const resume=next!==-1?next:Math.max(0,lessons.findIndex(l=>!finished(l.num)))
  return <div className={'app '+(wide||collapsed?'slim ':'')+(drawer?'drawer':'')}>
    {drawer&&<button tabIndex={-1} className="shade" aria-label="收起导航" onClick={()=>setDrawer(false)}/>}
    <aside id="course-nav" role={drawer?'dialog':undefined} aria-modal={drawer||undefined} aria-label="课程导航">
      <div className="brand"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="1" y="1" height="30" width="30" rx="9" fill="currentColor"/>
        <path d="M7 8h4.5v16H7zm6 8 6.5-8H25l-6.4 8 6.4 8h-5.5z" fill="var(--ink)"/>
      </svg>Kanata Lab<small>2.0</small><button ref={dismissMenu} className="icon onmobile" onClick={()=>setDrawer(false)} aria-label="关闭菜单"><X/></button></div>
      <nav>{pages.filter(([id])=>plus||id!=='safety').map(([id,name,Icon])=><button key={id} aria-current={id===page?'page':undefined} onClick={()=>navigate(id)}><Icon/>{name}</button>)}</nav>
      <div className="toc" ref={toc}>
        <div className="tocLabel">课程目录</div>
        {groups.map((_,i)=><div className={'chapter '+(expanded===i?'expanded':'')} key={i}>
          <button aria-expanded={expanded===i} onClick={()=>setExpanded(i===expanded?-1:i)}><span className="chNum">{pad(i+1)}</span>{chapters[i]}{i>=4&&<small>增强</small>}<ChevronDown/></button>
          {expanded===i&&lessons.map((l,n)=>l.chapter===i&&<button className="lesson" key={l.num} aria-current={page==='course'&&n===last?'step':undefined} onClick={()=>go(n)}>
            <i>{finished(l.num)?<Check size={11}/>:null}</i>{l.short}
            {byLesson[l.num]===1&&<small className="partial" aria-label="两题已完成一题">1/2</small>}</button>)}
        </div>)}
      </div>
      <div className="progress">
        <div className="split">练习进度 <span>{completed} / {totalTasks} 题</span></div>
        <progress aria-label="已完成练习" aria-valuetext={completed+' / '+totalTasks+' 题'} value={completed} max={totalTasks}/>
        <div className="split"><small>已学完 {count} / {total} 课</small>
          {saved&&<small title="进度保存在此浏览器">本机保存</small>}</div>
        {!saved&&<small className="saveError">浏览器禁止存储，本次进度仅临时保存</small>}
      </div>
    </aside>
    <main inert={drawer}>
      <header>
        <div className="crumbs">
          <button ref={menuTrigger} className="icon onmobile" aria-label="打开菜单" aria-controls="course-nav" aria-expanded={drawer} onClick={()=>setDrawer(true)}><Menu/></button>
          {!wide&&<button className="icon desktop" onClick={()=>setCollapsed(!collapsed)} title="切换侧栏" aria-label="切换侧栏"><PanelLeft/></button>}
          <b>{title}</b>
          {page==='course'&&<><ChevronRight/><span>第{'一二三四五六七'[lesson.chapter]}章</span><ChevronRight/><strong>{lesson.num} {lesson.short}</strong></>}
        </div>
        <div className="utilities">
          <div className="switch versions" role="group" aria-label="教程版本" title="只切换教程，电脑上的 Kanata 配置不变">
            {(['basic','plus'] as Profile[]).map(p=><button key={p} aria-pressed={profile===p} onClick={()=>switchCourse(p,mode)}>{p==='basic'?'基础版':'增强版'}</button>)}
          </div>
          <div className="switch" role="group" aria-label="练习方式">{(['live','demo'] as Mode[]).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>switchCourse(profile,m)} title={m==='live'?'Kanata 已运行时使用':'浏览器模拟映射'}>{m==='live'?'实战':'模拟'}</button>)}</div>
          <button className="icon" title="使用说明" aria-label="使用说明" onClick={()=>help.current?.showModal()}><CircleHelp/></button>
          <button className="icon" title="切换主题" aria-label="切换主题" onClick={()=>setDb({...db,light:!light})}>{light?<Moon/>:<Sun/>}</button>
          <button className="icon desktop" title={wide?'退出专注':'专注模式'} aria-label={wide?'退出专注':'专注模式'} onClick={()=>setWide(!wide)}>{wide?<Minimize/>:<Maximize/>}</button>
        </div>
      </header>
      {page==='course'?<Practice profile={profile} completed={completed} totalTasks={totalTasks} previouslyDone={!!records[lesson.num+'/'+round]} lastLesson={last===total-1} key={[profile,mode,last,round,reload].join('/')} index={last} round={round} real={mode==='live'} go={go} record={record}
        advance={()=>!round?go(last,1):last<total-1?go(last+1):navigate('stats')}/>:
      page==='safety'?<Safety resume={()=>navigate('course')}/>:
      page==='explore'?<Explore key={profile} profile={profile} open={go}/>:
      page==='home'?<article className="other">
        <h1>{count===total?'全部课程已完成':completed?'继续学习':plus?'学习增强键位':'从主键区开始'}</h1>
        <p>Windows QWERTY · {version} · {modeName}模式　已完成 {completed} / {totalTasks} 题，学完 {count} / {total} 课</p>
        <div className="resume split wrap"><div><h2>{lessons[resume].num}　{lessons[resume].title}</h2><p>{lessons[resume].tip}</p></div>
          <button className="primary" onClick={()=>go(resume,records[lessons[resume].num+'/0']?1:0)}>{count===total?'重新练习':completed?'继续学习':'开始学习'}<ArrowRight/></button>
        </div>
        {plus&&resume!==commonCount&&<button className="link plusJump" onClick={()=>go(commonCount)}>从 5.1 开始学增强键位 <ArrowRight size={16}/></button>}
        <h2>全部课程</h2>
        {groups.map((g,i)=><button className="courseRow split" key={i} onClick={()=>go(lessons.findIndex(l=>l.chapter===i))}><span>{pad(i+1)}</span><b>{chapters[i]}</b><progress value={counts[i]} max={g.length}/>{counts[i]} / {g.length}<ChevronRight size={18}/></button>)}
        {review()}
      </article>:
      <article className="other">
        <div className="split wrap"><h1>学习统计</h1><button className="primary" onClick={()=>go(last,round)}>继续练习<ArrowRight/></button></div>
        <p>{version} · {modeName}模式下已完成 {completed} / {totalTasks} 题，学完 {count} / {total} 课，用时 {minutes(totalMs)}。跟练和独立题均完成才算学完一课。</p>
        <p>只统计已完成的练习。独立完成指自测中没有查看提示、播放演示或借用辅助输入。</p>
        <div className="trackStats">
          <span>共用课程 <b>{commonDone} / {commonCount}</b></span>
          {plus&&<span>增强课程 <b>{count-commonDone} / {total-commonCount}</b></span>}
        </div>
        {review()}
        <div className="statTable">
          <div><span>课程</span><span>跟练</span><span>自测</span><span>独立完成</span><span>出错次数</span></div>
          {lessons.map(({num,short},i)=>{
            const a=records[num+'/0'],b=records[num+'/1']
            return <button key={num} onClick={()=>go(i)}><span>{num}　{short}</span><span>{a?.attempts||'—'}</span><span>{b?.attempts||'—'}</span><span>{b?Math.round(100*b.solo/b.attempts)+'%':'—'}</span><span>{a||b?(a?.errors||0)+(b?.errors||0):'—'}{finished(num)&&<CheckCircle2 size={15}/>}</span></button>
          })}
        </div>
      </article>}
    </main>
    <dialog ref={help} onClick={e=>{if(e.target===help.current)help.current.close()}}><div>
      <div className="split"><h2>使用说明</h2><button className="icon" aria-label="关闭说明" onClick={()=>help.current?.close()}><X/></button></div>
      <h3>教程版本</h3><p>基础版学习前四章，增强版增加第五至七章。切换教程不会更改电脑上的 Kanata。实战前请确认运行的配置与教程一致。</p>
      <h3>实战 · 已启动 Kanata</h3><p>点击练习文字，用英文小写输入。网页根据系统输出判断光标、选区和文本，亮键代表建议手势。屏幕键盘也可辅助练习。</p>
      <h3>模拟 · 未启用改键</h3><p>已启用改键时，跨版本体验请直接点击屏幕键盘。未启用时可在练习框内按住 Tab 配合字母。按 Esc 退出输入。CapsLock 与右 Alt 推荐使用屏幕键盘，避免系统状态变化。</p>
      {plus&&<><h3>增强版练习</h3><p>在屏幕上点击 Tab，再点 D 或 F 可保持按住，再点一次松开。刚按 Tab 时，单独点一下编辑键确认操作。编辑键和方向键或空格重叠时，优先保留普通输入。编辑键长按只执行一次，额外的修饰键会拦截编辑。点过 D、F 或 S 后，先移动或选词，再用编辑键、数字行或空格。复制、剪切、撤销或删除后，再次移动即可恢复自动换行。用 V 粘贴后，先松开 Tab，再按 Tab 和空格才能自动换行。可在「安全练习」查看按键顺序。点 S 切换连续选择，松开 Tab 即关闭。实战仅能看到应用收到的输出。第七章的剪贴板仅供当前题使用，重置或离开即清空。</p></>}
      <h3>练习快捷键</h3><p>在练习区完成一题后，按 <kbd>Enter</kbd> 进入独立练习或下一课。最后一题完成后按它查看统计。按 <kbd>Ctrl</kbd> + <kbd>Enter</kbd> 重练当前题。做题时 Enter 仍可换行。</p>
      <h3>学习进度</h3><p>每完成一道新题，进度增加一题。跟练和独立题都完成才算学完一课。重练会计入次数，已完成的题数保持不变。两版共享前四章进度，实战和模拟单独计数。分别记住上次的课和轮次，切换时重置当前题。关闭前请完成本题。更换浏览器、移动离线文件或清除站点数据可能影响记录。</p>
      <small>Kanata Lab 2.0 · {version} · 配置 {plus?layout.plus.hash:layout.hash}</small>
    </div></dialog>
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
