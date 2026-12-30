import layout from './layout.json'

export const chapters = ['认识新键盘','基础光标移动','行与页面导航','文本选择','按词移动与选择','高级选择技巧','高效文本编辑']
export const nav:Record<string,string> = layout.layers.tab
export type Profile='basic'|'plus'
export const bindings:Record<string,string>={
  n:'wordLeft',m:'wordRight',',':'pickLeft','.':'pickRight',
  c:'copy',v:'paste',x:'cut',z:'undoCut',';':'eraseLeft',"'":'eraseRight'
}
export function gesture(action:string):string[] {
  const base:Record<string,string[]> = {
    selectAll:['caps','a'], case:['lctl','spc'], indent:['tab'], delete:['lsft','bspc'],
    wordSelect:['tab','ralt','l'], typeH:['h'], typeL:['l'],breakLine:['tab','spc']
  }
  const direct=Object.keys(bindings).find(k=>bindings[k]===action)
  if(direct)return ['tab',direct]
  if(/^(df?|sf?|f)[hjkluiopnm]$/.test(action))return ['tab',...action]
  if(base[action])return base[action]
  return action.startsWith('+')?['tab','lsft',action.slice(1)]:['tab',action]
}

export type Task = {start:string, goal:string, steps:string[], mark?:string}
function task(start:string,goal:string,seq:string,mark?:string):Task {
  return {start,goal,steps:seq.split(' '),mark}
}
function lesson(title:string,short:string,tip:string,a:Task,b:Task){
  return {title,short,tip,rounds:[a,b]}
}
const lines = Array.from({length:18},(_,i)=>String(i+1).padStart(2,'0')+'  '+[
  'Open your notes','Find the first line','Keep hands relaxed','Begin with Tab','Navigate the text','Return to typing',
  'Look at the screen','Move to the next page','Find your cursor','Release the keys','Try a new sentence','Select a word',
  'Edit the last line','Keep going','Review the changes','Check the spelling','Save your work','End of the notes'
][i])
function page(from:number,to:number,key:string){
  return task(lines.map((s,i)=>i===from-1?'|'+s:s).join('\n'),'将光标移到第 '+to+' 行的行首。',key)
}
export const groups = [
 [
  lesson('在主键区移动光标','认识主键区','按住 Tab 就能用 H 向左移动。松开 Tab，同一个键又可以输入字母 h。',
    task('Turn on the ligts|','给 ligts 补上漏掉的 h，拼成 lights。','h h typeH','ligts'),
    task('Good nigt|','补上 h，把 nigt 改成 night。','h typeH','nigt')),
  lesson('用 CapsLock 全选','CapsLock 代替 Ctrl','CapsLock 现在相当于左 Ctrl。按住它再点 A，可以选中练习框里的全部内容。',
    task('Hello, Kanata!|','选中这行文字。','selectAll'),
    task('first line\nsecond| line','一次选中两行文字。','selectAll')),
  lesson('切换大小写状态','切换大小写','单独使用 Ctrl 和空格会切换系统大小写。这里用屏幕键盘模拟，避免改变系统状态。',
    task('|kanata','打开练习区的大小写锁定。','case'),
    task('|layout','打开后再关闭大小写锁定。','case case')),
  lesson('用右 Alt 按词选择','右 Alt 组合键','右 Alt 同时承担 Ctrl 和 Shift。按住 Tab 和右 Alt 后点 L，可以向右扩选一个词。',
    task('Hello |world','选中最后一个单词 world。','wordSelect'),
    task('Keyboard |shortcuts','选中 shortcuts。','wordSelect')),
  lesson('区分点按和按住 Tab','Tab 的两种用法','点按后松开会输出 Tab。按住再按 H 等方向键会立即移动，无需等满 '+layout.holdMs+' 毫秒。单独长按超时后松开不输出 Tab。',
    task('|print()','在行首插入一个制表符。','indent'),
    task('|hello','先缩进，再向右移动一格。','indent l')),
  lesson('向右删除一个字符','正向删除','左 Shift 和 Backspace 等同于 Delete。右 Shift 仍保留原来的行为。',
    task('build|_','删除光标右侧的下划线。','delete','_'),
    task('kan|xxata','删除两个多余的 x。','delete delete','xx'))
 ],
 [
  lesson('向左移动','向左移动','按住 Tab，右手食指轻点 H。每点一次，光标向左一格。',
    task('keyboard|','把光标移到 d 前面。','h','d'),task('layout|','把光标移到 u 前面。','h h','u')),
  lesson('向右移动','向右移动','按住 Tab，用右手无名指点 L。连续点按可以精确定位。',
    task('|notes','把光标移到 o 前面。','l','o'),task('|keys','把光标移到 y 前面。','l l','y')),
  lesson('向下移动','向下移动','按住 Tab，点 J 移到下一行。J 上的小凸起能帮你找回主键区。',
    task('|alpha\nbravo\ncharlie','移到 bravo 行首。','j','bravo'),task('a|bc\ndef\nghi','移到 h 前面。','j j','h')),
  lesson('向上移动','向上移动','按住 Tab，点 K 回到上一行的同一列。',
    task('Monday\n|Tuesday','移到 Monday 行首。','k','Monday'),task('abc\ndef\ng|hi','移到 b 前面。','k k','b')),
  lesson('组合四个方向','四向定位','左右用 H 和 L，上下用 K 和 J。先看目标行，再微调列。',
    task('let |a = 0\nlet b = 1','移到 b 的后面。','j l','b'),task('red\ngreen\nbl|ue','移到 red 中的 e 前面。','k k h','e')),
  lesson('移动后继续打字','切回文字输入','完成移动后，松开 Tab 再输入。若仍然在移动，检查 Tab 是否已松开。',
    task('sift|','在 s 后补一个 h，拼成 shift。','h h h typeH','sift'),task('|pace','在 p 后补一个 l，拼成 place。','l typeL','p'))
 ],
 [
  lesson('回到行首','行首 Home','Tab 和 I 输出 Home。练习区用它直接返回当前行的开头。',
    task('Write a note|','跳到 W 之前。','i'),task('One\nTwo words|','回到第二行的开头。','i')),
  lesson('跳到行尾','行尾 End','Tab 和 O 输出 End。用它跳到行尾，无需逐字移动。',
    task('|Ready to edit','跳到 edit 之后。','o'),task('Saved\nNew |entry','跳到第二行末尾。','o')),
  lesson('向上翻页','向上翻页','Tab 和 U 输出 Page Up。本练习每页固定移动五行，其他编辑器随视口而变化。',
    page(12,7,'u'),page(16,6,'u u')),
  lesson('向下翻页','向下翻页','Tab 和 P 输出 Page Down。本练习每次向下五行。',
    page(2,7,'p'),page(4,14,'p p')),
  lesson('从行中另起一行','行尾换行','按住 Tab 点空格，会依次输出 End 和 Enter。请在练习区尝试，聊天软件中 Enter 可能直接发送。',
    task('const |x = 42;','保留整行代码，在下一行开始输入。','breakLine'),
    task('Hello,| world!\nNext line','在两行之间插入一个空行。','breakLine'))
 ],
 [
  lesson('逐字选择','左右选择','先按 Tab，再加 Shift。点 H 向左扩选，点 L 向右扩选。',
    task('Hello JS|','向左选中 JS。','+h +h','JS'),task('Read |me','向右选中 me。','+l +l','me')),
  lesson('跨行选择','上下选择','按住 Tab 和 Shift，用 J 或 K 在行间扩展选区。行首到下一行行首会包含换行。',
    task('|alpha\nbravo','选中第一行及换行符。','+j'),task('start\nsecond\n|end','向上选中 second 及换行符。','+k')),
  lesson('选择到行首','选到行首','按住 Tab 和 Shift，点 I。光标到当前行行首之间的文字都会被选中。',
    task('draft| version','选中 draft。','+i','draft'),task('更新配置|文件','选中「更新配置」。','+i','更新配置')),
  lesson('选择到行尾','选到行尾','按住 Tab 和 Shift，点 O。这个操作特别适合替换行尾的内容。',
    task('今天提交|草稿','选中「草稿」。','+o','草稿'),task('The quick |brown','只选中 brown。','+o','brown')),
  lesson('精确调整选区','调整选区','保持 Shift，反方向移动可缩小选区。先选到行尾，再向左收回一格。',
    task('Hello |world!','先选到末尾，再排除感叹号，留下 world。','+o +h','world'),
    task('文件名|报告。','先选到末尾，再只留下「报告」。','+o +h','报告'))
 ],
 [
  lesson('向左跳一个词','向左跳词','按住 Tab 点 N，跳到前一个词首。这里用空格分词，实际停靠位置由编辑器决定。',
    task('Learn Kanata|','跳到 Kanata 的 K 前。','wordLeft','Kanata'),
    task('Build a keyboard habit|','回到 keyboard 的开头。','wordLeft wordLeft','keyboard')),
  lesson('向右跳一个词','向右跳词','保持 Tab，点 M 跨过当前单词和后面的空格，停在下一个词首。',
    task('|Fast text editing','跳到 text 的开头。','wordRight','text'),
    task('|Read the next line','移到 next 前面。','wordRight wordRight','next')),
  lesson('向左选择一个词','向左选词','按住 Tab 点逗号键，直接选到左边的词首。标点键按英文键盘位置练习。',
    task('Keep moving|','向左选中 moving。','pickLeft','moving'),
    task('Stay in flow|','选中 in flow，保留中间的空格。','pickLeft pickLeft','in flow')),
  lesson('向右选择一个词','向右选词','按住 Tab 点句号键，相当于 Ctrl、Shift 和右方向键。连续点按可向右扩选。',
    task('Type |faster','选中 faster。','pickRight','faster'),
    task('Find |your rhythm','选中 your rhythm。','pickRight pickRight','your rhythm'))
 ],
 [
  lesson('用 D 临时扩选','D 临时扩选','按住 Tab 和 D，再用导航键扩选。松开 D 就能继续移动。D 只修饰导航操作。',
    task('Kanata |Lab','向右选中 Lab。','dl dl dl','Lab'),
    task('draft| notes','向左选到行首，留下 draft。','di','draft')),
  lesson('用 F 跨词和跨行移动','F 快速移动','按住 Tab 和 F，H 与 L 按词移动，I 与 O 跳到文档开头和末尾。',
    task('Practice |every day','跳到 day 的开头。','fl','day'),
    task('First line\nLast |line','跳到整个文档的开头。','fi','First')),
  lesson('用 D 和 F 按词扩选','D + F 按词扩选','按住 Tab、D 和 F，再点 H 或 L，组合出 Ctrl 和 Shift 的选词效果。',
    task('Open settings|','向左选中 settings。','dfh','settings'),
    task('Try |one more','向右选中 one more。','dfl dfl','one more')),
  lesson('用 S 保持选择','S 保持选择','按住 Tab，点一下 S 后松开 S，再连续导航。再点 S 可关闭。松开 Tab 也会关闭，已选的文字会保留。',
    task('Edit |now!','向右选到行尾，再往回收一格，只留下 now。','so sh','now'),
    task('aBCD|ef','向左选中 BCD。','sh sh sh','BCD'))
 ],
 [
  lesson('复制并粘贴','复制与粘贴','按住 Tab，依次点逗号选词、C 复制、O 到行尾、V 粘贴。粘贴后要自动换行，先松开 Tab。',
    task('Go|','复制 Go 并在末尾粘贴，得到 GoGo。','pickLeft copy o paste','Go'),
    task('ha|','用复制粘贴把 ha 变成 haha。','pickLeft copy o paste','ha')),
  lesson('剪切并撤销','剪切与撤销','Tab 加 X 剪切选区，Tab 加 Z 撤销最近的文本编辑。长按只执行一次。请先松开 Ctrl、Shift 等修饰键。',
    task('Open draft|','剪切 draft，再撤销剪切，恢复原文和选区。','pickLeft cut undoCut','draft'),
    task('Try |again','剪切 again，再撤销剪切。','pickRight cut undoCut','again')),
  lesson('向两侧删除','双向删除','按住 Tab，分号键向左删除，单引号键向右删除。先松开标点键，再松开 Tab。每按一次只删一次。',
    task('Kanx|yata','先删掉左边的 x，再删掉右边的 y，得到 Kanata。','eraseLeft eraseRight','xy'),
    task('Key|__map','删去两个下划线，得到 Keymap。','eraseRight eraseRight','__')),
  lesson('把单词复制到新行','综合编辑','一直按住 Tab，选词并复制。点 J 下移一行，恢复自动换行。点空格在行尾换行，再点 V 粘贴。',
    task('Learn Kanata|\nPractice daily','保留原文，把 Kanata 复制到第三行。','pickLeft copy j breakLine paste','Kanata'),
    task('Keep typing|\nStay focused','把 typing 复制到新的第三行，前两行不变。','pickLeft copy j breakLine paste','typing'))
 ]
]
export const lessons=groups.flatMap((group,chapter)=>group.map((item,i)=>({...item,chapter,num:(chapter+1)+'.'+(i+1)})))

export const commonCount=lessons.filter(l=>l.chapter<4).length
export function syllabus(profile:Profile){
  return profile==='basic'?{groups:groups.slice(0,4),lessons:lessons.slice(0,commonCount)}:{groups,lessons}
}
