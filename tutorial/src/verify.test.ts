import {expect,test} from 'vitest'
import layout from './layout.json'
import {lessons,gesture} from './lessons'
import {apply,chord,match,route,same,startDoc,systemAction} from './engine'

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
        expect(chord(keys.slice(0,-1),keys.at(-1)!)).toBe(action)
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
  expect(apply(startDoc('a|b'),'breakLine')).toEqual(startDoc('ab\n|'))
  expect(apply(startDoc('|苹果'),'delete').text).toBe('果')
  expect(apply(startDoc('x|y'),'indent').text).toBe('x\ty')
})
