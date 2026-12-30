import {expect,test} from 'vitest'
import layout from './layout.json'
import {readSettings,summarizeProgress} from './progress'
import {lessons,gesture,syllabus,commonCount} from './lessons'
import {nextTabStage,type TabStage,isTypingRoll,isEdit,waitsForRelease,enterCommand,apply,chord,match,outputOf,navLayer,route,same,startDoc,systemAction} from './engine'

test('layout and every combination taught by the first four chapters',()=>{
  expect(layout.base).toEqual({caps:'LCtrl',tab:'Tab',ralt:'LCtrl LShift',bspc:'BSpace',spc:'Space'})
  const directions={h:'Left',j:'Down',k:'Up',l:'Right',u:'PgUp',i:'Home',o:'End',p:'PgDown'}
  const f=Object.fromEntries('1234567890-='.split('').map((k,i)=>[k,'F'+(i+1)]))
  expect(layout.layers.tab).toEqual({...directions,...f,spc:'End Enter'})
  for(const [k,out] of Object.entries(directions)){
    expect(layout.layers.lsft[k as 'h']).toBe('LShift '+out)
    expect(layout.layers.lctl[k as 'h']).toBe('LCtrl '+out)
    expect(layout.layers.ralt[k as 'h']).toBe('LCtrl LShift '+out)
  }
})
for(const lesson of lessons){
  for(const [index,t] of lesson.rounds.entries()){
    test(lesson.num+' '+lesson.title+' '+(index+1),()=>{
      expect(t.start.split('|')).toHaveLength(2)
      const states=route(t)
      for(const [i,action] of t.steps.entries()){
        const keys=gesture(action)
        expect(chord(keys.slice(0,-1),keys.at(-1)!,'plus')).toBe(action)
        if(lesson.chapter<4)expect(chord(keys.slice(0,-1),keys.at(-1)!,'basic')).toBe(action)
        expect(same(states[i],states[i+1])).toBe(false)
        expect(states[i+1].head).toBeGreaterThanOrEqual(0)
        expect(states[i+1].head).toBeLessThanOrEqual(states[i+1].text.length)
      }
      if(t.steps.join(' ')!=='case case') expect(match(states[0],states.at(-1)!)).toBe(false)
    })
  }
}
test('examples and output normalization',()=>{
  expect(route(lessons[0].rounds[0]).at(-1)?.text).toBe('Turn on the lights')
  expect(route(lessons[11].rounds[1]).at(-1)?.text).toBe('place')
  expect(systemAction('ArrowRight',true,true)).toBe('wordSelect')
  expect(systemAction('End',false,true)).toBe('+o')
  expect(systemAction('ArrowLeft',false,false)).toBe('h')
  expect(chord(['rsft'],'bspc')).toBe('back')
  expect(apply(startDoc('a|b'),'breakLine')).toMatchObject(startDoc('ab\n|'))
  expect(apply(startDoc('|苹果'),'delete').text).toBe('果')
  expect(apply(startDoc('x|y'),'indent').text).toBe('x\ty')
})

test('enhanced layers replay the real layout including D, F, S and unmodified function keys',()=>{
  const layers=layout.plus.layers
  expect(layout.base).toEqual(layout.plus.base)
  expect(layout.holdMs).toBe(layout.plus.holdMs)
  expect(layers.tab).toEqual({...layout.layers.tab,d:'',s:'',f:'',n:'LCtrl Left',m:'LCtrl Right',
    ',':'LCtrl LShift Left','.':'LCtrl LShift Right',c:'LCtrl C',v:'LCtrl V',x:'LCtrl X',z:'LCtrl Z',";":'BSpace',"'":'Delete'})
  expect(layout.layers.lctl['5']).toBe('F5')
  for(const k of [...'1234567890-='] as (keyof typeof layers.lctl)[]){
    expect(layers.lctl[k]).toBe(layout.layers.tab[k])
    expect(layers.lctl[k]).toBe(layout.layers.lctl[k])
  }
  for(const k of [...'hjkluiop'] as (keyof typeof layers.lsft)[]){
    expect(layers.d[k]).toBe(layers.lsft[k])
    expect(layers.f[k]).toBe(layers.lctl[k])
    expect(layers.df[k]).toBe(layers.ralt[k])
    expect(layers.s[k]).toBe(layers.d[k])
    expect(layers.sf[k]).toBe(layers.df[k])
  }
  expect(layers.s.n).toBe(layers.tab[','])
  expect(layers.d.m).toBe(layers.tab['.'])
  expect(navLayer(['tab','s','f'])).toBe('sf')
  expect(outputOf(chord(['tab','s','f'],'l','plus'))).toBe(systemAction('ArrowRight',true,true))
  expect(chord(['tab'],'c','basic')).not.toBe('copy')
})
test('plus preserves release order and guards edits independently from D, F and S',()=>{
  expect([...layout.plus.deferred].sort()).toEqual([..."dfsnm,.zxcv;'"].sort())
  expect([...layout.plus.singleEdits].sort()).toEqual([..."zxcv;'"].sort())
  expect(layout.plus.tapKeys).toEqual([...'abegqrtwy'])
  for(const k of [..."zxcv;'"]){
    expect(isEdit(k)&&waitsForRelease(k)).toBe(true)
    for(const mod of ['lsft','rsft','lctl','rctl','caps','lalt','ralt','win','win2']){
      expect(chord(['tab',mod],k,'plus')).toBe('blocked')
      expect(chord(['tab','s',mod],k,'plus')).toBe('blocked')
    }
    for(const mod of ['d','s','f'])expect(chord(['tab',mod],k,'plus')).toBe(chord(['tab'],k,'plus'))
  }
  for(const k of [...'hjkluiop1234567890-=','bspc'])expect(waitsForRelease(k)).toBe(false)
})
test('initial overlaps, intentional navigation and paste protection match the replay',()=>{
  expect([...layout.plus.rollKeys].sort()).toEqual([..."nm,.zxcv;'"].sort())
  for(const key of layout.plus.rollKeys){
    expect(isTypingRoll([key])).toBe(false)
    for(const last of [...'hjkluiop1234567890-=','spc','lsft','ralt'])expect(isTypingRoll([key,last])).toBe(true)
  }
  for(const keys of ['dh','fi','sh','dfh','sfl',',c','.x'])expect(isTypingRoll([...keys])).toBe(false)
  expect(isTypingRoll(['d','v','spc'])).toBe(true)
  expect(isTypingRoll([',','x','spc'])).toBe(true)
  expect(chord(['tab'],'spc','plus','pasted')).toBe('pasteGuard')
  expect(chord(['tab','s'],'spc','plus','pasted')).toBe('pasteGuard')
  expect(chord(['tab'],'spc','plus')).toBe('breakLine')
  expect(chord(['tab'],'spc','basic','pasted')).toBe('breakLine')
  expect(chord([],'spc','plus','pasted')).toBe('text: ')
  expect(chord(['tab'],'ret','plus','pasted')).toBe('enter')
})
test('D/F/S protect only before a real move and retain queued input',()=>{
  expect(layout.plus.prefixes).toEqual(['d','f','s'])
  for(const a of ['d','f','s']){
    const stage=nextTabStage('waiting',a,'')
    expect(stage).toBe('preparing')
    for(const key of ['spc',..."1234567890-=zxcv;'"]){
      expect(isTypingRoll([a,key])).toBe(true)
      expect(isTypingRoll(['f',a,key])).toBe(true)
      expect(chord(['tab'],key,'plus',stage)).toBe('prefixGuard')
      expect(chord(['tab',a],key,'plus','ready')).not.toBe('prefixGuard')
    }
    for(const key of 'hjkluiopnm,.'){
      expect(isTypingRoll([a,key])).toBe(false)
      expect(nextTabStage(stage,key,'')).toBe('ready')
    }
  }
})
test('only fresh navigation restores a newline, and paste takes priority',()=>{
  for(const k of "xc;z'v"){
    const action=chord(['tab'],k,'plus')
    const stage=nextTabStage('ready',k,action)
    expect(chord(['tab'],'spc','plus',stage)).toBe(k==='v'?'pasteGuard':'editGuard')
    expect(nextTabStage(stage,'h','h',true)).toBe(stage)
    for(const key of ['spc','5','d','s','f','lsft'])expect(nextTabStage(stage,key,'')).toBe(stage)
    for(const key of 'hjkluiopnm,.')expect(nextTabStage(stage,key,'')).toBe(k==='v'?'pasted':'ready')
    expect(nextTabStage('ready',k,'blocked')).toBe('ready')
    expect(nextTabStage('pasted',k,action)).toBe('pasted')
  }
  let stage:TabStage='waiting'
  const actions=[...',cj','spc','v'].map(k=>{
    const result=chord(['tab'],k,'plus',stage)
    stage=nextTabStage(stage,k,result)
    return result
  })
  expect(actions).toEqual(['pickLeft','copy','j','breakLine','paste'])
})
test('the clipboard and undo stack belong to one document',()=>{
  const start=startDoc('Go|')
  const selection=apply(start,'pickLeft')
  const cut=apply(selection,'cut')
  expect(cut.clip).toBe('Go')
  expect(cut.text).toBe('')
  expect(apply(cut,'undoCut')).toMatchObject({...selection,clip:'Go'})
  expect(apply(cut,'paste').text).toBe('Go')
  expect(apply(start,'paste')).toEqual(start)
  expect(route(lessons.at(-1)!.rounds[0]).at(-1)!.text).toBe('Learn Kanata\nPractice daily\nKanata')
  expect(route(lessons.at(-1)!.rounds[1]).at(-1)!.text).toBe('Keep typing\nStay focused\ntyping')
})
test('one record per common lesson, separate modes and saved positions',()=>{
  expect(syllabus('basic').lessons).toHaveLength(22)
  expect(syllabus('plus').lessons).toHaveLength(34)
  expect(lessons[commonCount].num).toBe('5.1')
  const records={'1.1/1':{attempts:2,errors:1,ms:3000,solo:1}}
  const legacy={mode:'demo',light:true,live:{last:2,round:1,records},demo:{last:3,round:0,records:{}}}
  const data=readSettings(key=>key==='kanata-lab.1'?JSON.stringify(legacy):null)
  expect(data).toMatchObject({profile:'basic',light:true,mode:'demo',live:{basic:{last:2,round:1},plus:{last:22,round:0},records}})
  expect(data.demo.records).toEqual({})
  data.profile='plus'
  data.demo.plus={last:33,round:1}
  expect(readSettings(()=>JSON.stringify(data))).toEqual(data)
  expect(readSettings(()=>{throw Error('unavailable')})).toMatchObject({profile:'basic',mode:'live'})
})

test('the selection survives leaving S until the next ordinary move',()=>{
  const first=apply(startDoc('Edit |now!'),'so')
  const second=apply(first,'sh')
  expect([second.anchor,second.head]).toEqual([5,8])
  expect(apply(second,'l')).toMatchObject({anchor:8,head:8})
  expect(outputOf('so')).toBe(systemAction('End',false,true))
  expect(outputOf('di')).toBe(systemAction('Home',false,true))
  expect(outputOf('fi')).toBe(systemAction('Home',true,false))
  expect(apply(startDoc('Learn |Kanata'),'wordRight').head).toBe(12)
})
test('same result with a different route, and a fresh practice clipboard',()=>{
  const lesson=lessons.find(l=>l.num==='5.4')!
  const [initial,goal]=route(lesson.rounds[0])
  expect(match(apply(initial,'+o'),goal)).toBe(true)
  const copy=route(lessons.find(l=>l.num==='7.1')!.rounds[0])
  expect(match(copy[1],copy[2])).toBe(false)
  expect(copy.at(-1)!.text).toBe('GoGo')
  expect(lessons.every(l=>l.rounds.every(t=>route(t)[0].clip===''))).toBe(true)
})

test.each([['basic',44],['plus',68]] as const)('%s counts distinct tasks and both rounds for a lesson', (profile,totalTasks)=>{
  const course=syllabus(profile).lessons
  const records=readSettings(()=>null).live.records
  const progress=()=>summarizeProgress(course,records)
  const entry={attempts:1,errors:0,solo:0,ms:100}
  expect(progress()).toMatchObject({completed:0,totalTasks,totalMs:0})
  records['1.1/0']=entry
  expect(progress()).toMatchObject({completed:1,byLesson:{'1.1':1}})
  expect(progress().byChapter[0]).toBe(0)
  records['1.1/0']={...entry,attempts:2,ms:175}
  expect(progress()).toMatchObject({completed:1,totalMs:175})
  records['1.1/1']=entry
  expect(progress()).toMatchObject({completed:2,byLesson:{'1.1':2}})
  expect(progress().byChapter[0]).toBe(1)
  records['5.1/1']=entry
  expect(progress().completed).toBe(profile==='basic'?2:3)
  for(const lesson of course){
    for(const round of [0,1])records[lesson.num+'/'+round]=entry
  }
  expect(progress().completed).toBe(totalTasks)
  expect(progress().byChapter.reduce((a,b)=>a+b)).toBe(course.length)
})

test('practice Enter only advances after success and never repeats into another task',()=>{
  const key={key:'Enter',ctrlKey:false,metaKey:false,altKey:false,shiftKey:false,repeat:false}
  expect(enterCommand(key,false)).toBeUndefined()
  expect(enterCommand(key,true)).toBe('advance')
  for(const done of [true,false]){
    expect(enterCommand({...key,ctrlKey:true},done)).toBe('reset')
    expect(enterCommand(key,done,true)).toBe('reset')
    expect(enterCommand({...key,repeat:true},done)).toBe('ignore')
    expect(enterCommand({...key,repeat:true,ctrlKey:true},done)).toBe('ignore')
    expect(enterCommand({...key,key:'a'},done)).toBeUndefined()
    for(const mod of ['metaKey','shiftKey','altKey'])expect(enterCommand({...key,[mod]:true},done)).toBeUndefined()
  }
})
