import {expect,test} from 'vitest'
import layout from './layout.json'
import {readSettings} from './progress'
import {lessons,gesture,syllabus,commonCount} from './lessons'
import {apply,chord,match,outputOf,navLayer,route,same,startDoc,systemAction} from './engine'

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

test('enhanced layers replay the real layout including D, F, S and Ctrl+F5',()=>{
  const layers=layout.plus.layers
  expect(layout.base).toEqual(layout.plus.base)
  expect(layout.holdMs).toBe(layout.plus.holdMs)
  expect(layers.tab).toEqual({...layout.layers.tab,d:'',s:'',f:'',n:'LCtrl Left',m:'LCtrl Right',
    ',':'LCtrl LShift Left','.':'LCtrl LShift Right',c:'LCtrl C',v:'LCtrl V',x:'LCtrl X',z:'LCtrl Z',";":'BSpace',"'":'Delete'})
  expect(layout.layers.lctl['5']).toBe('F5')
  expect(layers.lctl['5']).toBe('LCtrl F5')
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
