// Replay the same pinned engine used in the repository tests. The browser never loads WASM.
import {readFileSync,writeFileSync, mkdirSync} from "node:fs"
import {createHash} from "node:crypto"
import {strict as assert} from "node:assert"
import {loadSimulator, readLayout} from "../../scripts/read-layout.mjs"

const hash = data => createHash("sha256").update(data).digest("hex")
const engine = await loadSimulator()
function readProfile(name) {
  const config = readLayout(name)
  const plus = name === "plus"
  const status = engine.check_config(config)
  assert.match(status,/Config is good!/,status)
  function play(input, silent=false) {
    const seq = input.split(" ").map(k=>k.startsWith("+") ? "d:"+k.slice(1) : k.startsWith("-") && k.length>1 ? "u:"+k.slice(1) : "d:"+k+" t:30 u:"+k)
    const output = engine.simulate(config,seq.join(" t:25 ")+" t:500")
    const result=[],held=new Set(),mods=[]
    for(const [,event,key] of output.matchAll(/^out:.\((press|release)\)\s*([^\s]+)/gmu)){
      if(event==="release")held.delete(key)
      else if(/^[LR](Ctrl|Shift|Alt|Gui)$/.test(key)) {held.add(key);mods.push(key)}
      else result.push([...held,key].join(" "))
    }
    assert.equal(held.size,0,"Stuck modifier: "+input)
    if (silent) assert(!result.length && !mods.length,input+" should only change the navigation state")
    else assert(result.length || mods.length, input+" has no output")
    return (result.length ? result : mods).join(" ")
  }
  // Each layout has a flat list of source keys with either atoms or parenthesized actions.
  // Only enumerate source keys here. All actual behavior comes from the engine.
  const clean = config.replace(/;;[^\n]*/g,"")
  function layer(name) {
    const parts = clean.split("(deflayermap ("+name+")")
    assert.equal(parts.length,2,"Expected a single "+name+" layer")
    let depth=0, src=""
    for (const ch of parts[1]) {
      if(ch==="(") { if(!depth) src+=" action "; ++depth }
      if(ch===")") { if(!depth) break; --depth;continue }
      if(!depth) src+=ch
    }
    const fields=src.trim().split(/\s+/)
    assert.equal(fields.length%2,0)
    return fields.filter((_,i)=>i%2===0)
  }
  const nav = Object.fromEntries(layer("nav").map(k=>[k,play("+tab "+k+" -tab",plus&&["s","d","f"].includes(k))]))
  const base = Object.fromEntries(layer("base").map(k=>[k,play(k)]))
  const checks = {
    "+lctl spc -lctl":"CapsLock", "+lsft bspc -lsft":"Delete", "+caps a -caps":"LCtrl A",
    "+ralt +tab l -tab -ralt":"LCtrl LShift Right", "+tab h h -tab h":"Left Left H"
  }
  for (const [seq,expected] of Object.entries(checks)) assert.equal(play(seq),expected,"Lesson mismatch: "+seq)
  const layers = {tab:nav}
  for(const mod of ["lsft","lctl","ralt"]){
    layers[mod] = Object.fromEntries("hjkluiop".split("").map(k=>[k,play("+tab +"+mod+" "+k+" -"+mod+" -tab")]))
  }
  const fnKeys="1234567890-=".split("")
  layers.lctl = {...layers.lctl,...Object.fromEntries(fnKeys.map(k=>[k,play("+tab +lctl "+k+" -lctl -tab")]))}
  const tapKeys=clean.match(/\(tap-on-press\s+([^()]+)\)/)?.[1].trim().split(/\s+/)
  assert(tapKeys,"Check Tab tap-on-press group")
  const deferred=[], singleEdits=[], rollKeys=[], prefixes=[]
  if(plus){
    const punctuation={",":"Comma",".":"Dot",";":"SColon","'":"Quote"}
    for(const key of [..."dfsnm,.zxcv;'"]){
      const roll=play("+tab +"+key+" -tab -"+key)
      assert.equal(roll,"Tab "+(punctuation[key]??key.toUpperCase()),"Check release order for "+key)
      deferred.push(key)
      const down="+tab +"+key+" +"
      const up=" -tab -"+key+" -"
      assert.equal(play(down+"spc"+up+"spc"),roll+" Space","Unexpected space overlap with "+key)
      if(play(down+"h"+up+"h")===roll+" H")rollKeys.push(key)
      else {
        prefixes.push(key)
        play("+tab "+key+" x 5 spc -tab",true)
      }
    }
    for(const key of [..."zxcv;'"]){
      assert.equal(play("+tab +lsft "+key+" -lsft -tab"),"LShift","Check edit guard for "+key)
      const output=nav[key]
      assert.equal(play("+tab "+key+" spc -tab"),output,"Check edit + space: "+key)
      assert.equal(play("+tab "+key+" j spc -tab"),output+" Down"+(key==="v"?"":" End Enter"))
      singleEdits.push(key)
    }
    for(const state of ["d","f","df","s","sf"]){
      const down = [...state].map(k=>k==="s"?"s":"+"+k)
      const up = [...state].reverse().filter(k=>k!=="s").map(k=>"-"+k)
      layers[state]=Object.fromEntries([..."hjkluiopnm"].map(k=>[k,play(["+tab",...down,k,...up,"-tab"].join(" "))]))
    }
    assert.equal(play("+tab v h spc -tab +tab spc -tab"),"LCtrl V Left End Enter")
    assert.equal(play("+tab +, +c -, -c o v -tab"),"LCtrl LShift Left LCtrl C End LCtrl V")
    assert.equal(play("+tab +x +i -tab -x -i"),"Tab X I")
    assert.equal(play("+tab s l s l -tab"),"LShift Right Right")
    assert.equal(play("+tab s h -tab +tab h -tab"),"LShift Left Left")
  }
  const hold = clean.match(/\(tap-hold-keys\s+0\s+(\d+)\s+tab\s+@navhold/)
  assert(hold,"Recheck the Tab threshold and the tap/hold lesson")
  return {base,layers,tapKeys,deferred,singleEdits,rollKeys,prefixes,holdMs:Number(hold[1]),hash:hash(config).slice(0,10)}
}
const data = {...readProfile("basic"),plus:readProfile("plus")}
const dir=new URL("../src/",import.meta.url)
mkdirSync(dir,{recursive:true})
const file = new URL("layout.json",dir)
const text = JSON.stringify(data,null,2)+"\n"
let old=""
try { old=readFileSync(file,"utf8") } catch (e) { if(e.code!=="ENOENT")throw e }
if(old!==text)writeFileSync(file,text)
console.log("Kanata Lab · basic",data.hash,"· plus",data.plus.hash)
