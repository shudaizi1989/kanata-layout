// Replay the same pinned engine used in the repository tests. The browser never loads WASM.
import {readFileSync,writeFileSync, mkdirSync} from "node:fs"
import {createHash} from "node:crypto"
import {strict as assert} from "node:assert"
const read = path => readFileSync(new URL("../../" + path, import.meta.url))
const pins = JSON.parse(read("tests/simulator.json"))
const hash = data => createHash("sha256").update(data).digest("hex")
function component(name){
  const bytes = read(".local/simulator/" + name)
  assert.equal(hash(bytes),pins[name],name+" checksum mismatch")
  return bytes
}
const engine = await import("data:text/javascript;base64,"+component("kanata_wasm.mjs").toString("base64"))
engine.initSync({module:component("kanata_wasm_bg.wasm")})
engine.init()
const config = read("config/kanata.kbd").toString("utf8")
const status = engine.check_config(config)
assert.match(status,/Config is good!/,status)
function play(input) {
  const seq = input.split(" ").map(k=>k.startsWith("+") ? "d:"+k.slice(1) : k.startsWith("-") && k.length>1 ? "u:"+k.slice(1) : "d:"+k+" t:30 u:"+k)
  const output = engine.simulate(config,seq.join(" t:25 ")+" t:500")
  const result=[],held=new Set(),mods=[]
  for(const [,event,key] of output.matchAll(/^out:.\((press|release)\)\s*([^\s]+)/gmu)){
    if(event==="release")held.delete(key)
    else if(/^[LR](Ctrl|Shift|Alt|Gui)$/.test(key)) {held.add(key);mods.push(key)}
    else result.push([...held,key].join(" "))
  }
  assert(result.length || mods.length, input+" has no output")
  return (result.length ? result : mods).join(" ")
}
// The basic layout has a flat list of source keys with either atoms or parenthesized actions.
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
const nav = Object.fromEntries(layer("nav").map(k=>[k,play("+tab "+k+" -tab")]))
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
const hold = clean.match(/\(tap-hold-keys\s+0\s+(\d+)\s+tab\s+@navhold/)
assert(hold,"Recheck the Tab threshold and the tap/hold lesson")
const data = {base,layers,holdMs:Number(hold[1]),hash:hash(config).slice(0,10)}
const dir=new URL("../src/",import.meta.url)
mkdirSync(dir,{recursive:true})
const file = new URL("layout.json",dir)
const text = JSON.stringify(data,null,2)+"\n"
let old=""
try { old=readFileSync(file,"utf8") } catch (e) { if(e.code!=="ENOENT")throw e }
if(old!==text)writeFileSync(file,text)
console.log("Kanata Lab ·",Object.keys(nav).length,"Tab bindings ·",data.hash)
