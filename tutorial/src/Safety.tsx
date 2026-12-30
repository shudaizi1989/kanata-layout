import {useState} from 'react'
import {ArrowRight,Check,CheckCircle2,Lightbulb,RotateCcw} from 'lucide-react'
import {label} from './engine'
import layout from './layout.json'

type Exercise={
  title:string, question:string, duration:number, spans:[string,number,number][],
  options:[string,string],answer:number,why:string
}
const drills:Exercise[]=[
  {
    title:'快速输入',question:'Tab 和 N 短暂重叠，先松开 Tab。会输入什么？',
    duration:200,spans:[['tab',0,100],['n',50,150]],
    options:['Tab 和字母 n','向左跳一个词'],answer:0,
    why:'这时还没进入导航层。先松开 Tab 会保留普通输入。先松开 N，或按住 Tab 超过约 '+layout.plus.holdMs+' 毫秒，就能按词移动。'
  },
  {
    title:'长按编辑',question:'进入导航层后按住分号键一秒，会退格几次？',
    duration:1600,spans:[['tab',0,1500],[';',400,1400]],
    options:['持续退格','只退格一次'],answer:1,
    why:'分号、单引号和 Z、X、C、V 都是按一次执行一次。再按一次才能再次编辑。方向键、按词移动和实体退格键仍可长按重复。'
  },
  {
    title:'修饰键冲突',question:'按住 Tab 和左 Shift 时，误碰了单引号键。会发生什么？',
    duration:500,spans:[['tab',0,460],['lsft',85,380],["'",190,280]],
    options:['执行向右删除','拦截这次编辑'],answer:1,
    why:'额外按住 Shift、Ctrl、Alt、Win 或映射为 Ctrl 的 CapsLock 时，六个编辑键都不输出。松开修饰键后重新按一次即可。已移动或选词后，D、F、S 不会拦截编辑。'
  },
  {
    title:'松开复位',question:'第一次用 S 连续选择。松开 Tab 后，再按 Tab 和 L 会怎样？',
    duration:800,spans:[['tab',0,350],['tab',460,740],['s',60,140],['l',210,290],['l',540,620]],
    options:['输出普通右方向键','继续向右扩选'],answer:0,
    why:'松开 Tab 就会关闭连续选择。已有选区由应用保留，下次进入导航层时，L 不再带 Shift。也可以在同一次按住 Tab 时再点 S 关闭。'
  },
  {
    title:'三键重叠',question:'V 还没松开，空格就按下了。此时 Tab 仍在判定中，会输出什么？',
    duration:240,spans:[['tab',0,130],['v',60,155],['spc',115,180]],
    options:['粘贴并换行','Tab、字母 v 和空格'],answer:1,
    why:'V 后面紧跟着另一个按键，两键发生重叠。Kanata 保留原来的输入顺序。要粘贴时，保持 Tab 按下，单独点一下 V。'
  },
  {
    title:'安全粘贴',question:'点 V 完成粘贴后，继续按着 Tab 点空格。会自动换行吗？',
    duration:500,spans:[['tab',0,460],['v',80,180],['spc',260,375]],
    options:['只粘贴，不换行','跳到行尾并换行'],answer:0,
    why:'粘贴后，这一次按住 Tab 期间的自动换行会暂停。要在行尾换行，松开 Tab，再按 Tab 和空格。实体 Enter 仍然有效。'
  },
  {
    title:'连续编辑',question:'按住 Tab，依次点逗号、C、O 和 V。文字会怎样变化？',
    duration:800,spans:[['tab',0,760],[',',60,160],['c',210,310],['o',360,460],['v',530,650]],
    options:['输入四个普通字符','复制左侧单词到行尾'],answer:1,
    why:'点逗号选词就确认了导航层。接下来可以连着复制、跳到行尾、粘贴。整套操作只需要按住一次 Tab。'
  },
  {
    title:'切回打字',question:'用 D 和 I 选到行首后，松开 Tab 再输入 d、i。会发生什么？',
    duration:600,spans:[['tab',0,260],['d',50,210],['i',100,165],['d',340,420],['i',450,530]],
    options:['输入 di 替换选区','再次选到行首'],answer:0,
    why:'按住 Tab 和 D 再按 I 会立即扩选。D、F、S 配合方向键时，导航优先。缩进后要输入 di、fo 或 sh，请先松开 Tab。'
  },
  {
    title:'空格重叠',question:'刚按下 Tab 和 D，两个键都没松就按了空格。会换行吗？',
    duration:240,spans:[['tab',0,150],['d',40,180],['spc',90,210]],
    options:['在行尾换行','输出 Tab、d 和空格'],answer:1,
    why:'此时还没开始移动。D、F、S 和空格重叠时会保留原按键。想直接在行尾换行，只需按 Tab 和空格。'
  },
  {
    title:'准备导航',question:'按住 Tab，点完 F 后再点单引号和 5，会发生什么？',
    duration:500,spans:[['tab',0,460],['f',40,110],["'",160,220],['5',270,350]],
    options:['既不删除，也不触发 F5','先删除，再触发 F5'],answer:0,
    why:'F 已松开，但还没移动。空格、编辑键和数字行暂时无效。点方向键或选词即可继续，也可以松开 Tab 重新开始。'
  },
  {
    title:'编辑后换行',question:'按住 Tab，点 X 剪切选区，再连点两次空格。会换行几次？',
    duration:600,spans:[['tab',0,560],['x',70,155],['spc',220,290],['spc',380,460]],
    options:['换行两次','一次也不会'],answer:1,
    why:'剪切、复制、撤销或删除后，自动换行暂停。多按几次空格或等一会儿都不会恢复，实体 Enter 仍有效。'
  },
  {
    title:'移动后恢复',question:'按住 Tab，点 C 复制选区，点 J 后再按空格。会怎样？',
    duration:600,spans:[['tab',0,560],['c',50,130],['j',210,290],['spc',370,460]],
    options:['下移一行，在行尾换行','只下移，不换行'],answer:0,
    why:'新按下的 J 恢复了换行。按住方向键产生的重复移动不算。若本轮用过 V 粘贴，仍需松开 Tab 再按 Tab 和空格。'
  }
]
function Timeline({drill}:{drill:Exercise}){
  const {spans,duration}=drill
  const keys=[...new Set(spans.map(([k])=>k))]
  const at=(time:number)=>time*100/duration+'%'
  return <div className="timeline" role="img" aria-label={spans.map(([k,a,b])=>label(k)+' 从 '+a+' 到 '+b+' 毫秒').join('，')}>
    <div className="scale"><span>0</span><span>{duration/2}</span><span>{duration} ms</span></div>
    {keys.map(k=><div className="stroke" key={k}>
      <b>{k==="'"?'单引号':k===';'?'分号':k===','?'逗号':label(k)}</b><div>{spans.filter(([key])=>key===k).map(([,a,b])=>
        <i key={a} style={{left:at(a),width:at(b-a)}}/>)}</div>
    </div>)}
  </div>
}
export function Safety({resume}:{resume:()=>void}){
  const [index,setIndex]=useState(0)
  const [choices,setChoices]=useState<number[]>([])
  const drill=drills[index],choice=choices[index],correct=choice===drill.answer
  const finished=drills.every((d,i)=>choices[i]===d.answer)
  const next=drills.findIndex((d,i)=>i>index&&choices[i]!==d.answer)
  return <article className="other safety">
    <div className="split wrap"><h1>安全练习</h1><span className="drillCount" aria-live="polite">已答对 {drills.filter((d,i)=>choices[i]===d.answer).length} / {drills.length} 题</span></div>
    <p>看图选择答案。无需按实体组合键，这 {drills.length} 题不计入课程进度。</p>
    <div className="layers" role="group" aria-label="选择练习">
      {drills.map((d,i)=><button key={d.title} aria-pressed={index===i} onClick={()=>setIndex(i)}>
        {choices[i]===d.answer?<Check aria-label="已答对"/>:<span>{i+1}</span>}{d.title}
      </button>)}
    </div>
    <section className="challenge">
      <h2>{drill.question}</h2>
      <p>从左到右读图，色条的起点是按下，终点是松开。</p>
      <Timeline key={index} drill={drill}/>
      <div className="answers">{drill.options.map((text,i)=>
        <button key={text} aria-pressed={choice===i} className={'outline '+(correct?'right':'retry')}
          onClick={()=>setChoices(old=>{const a=old.slice();a[index]=i;return a})}>{text}</button>
      )}</div>
      <div role="status" className="explain">
        {choice!==undefined&&<><b>{correct?<CheckCircle2/>:<Lightbulb/>}{correct?'答对了':'再试一次'}</b>{drill.why}</>}
      </div>
    </section>
    <div className="split wrap">
      <button className="quiet" onClick={()=>{setChoices([]);setIndex(0)}}><RotateCcw/>重新练习</button>
      <button className="primary" disabled={!correct} onClick={()=>finished?resume():setIndex(next<0?drills.findIndex((d,i)=>choices[i]!==d.answer):next)}>
        {finished?'返回课程':'下一题'}<ArrowRight/>
      </button>
    </div>
  </article>
}
