const fs=require("fs"),ids=["KKK","Slave"],levels=[1,2,3,4,5].map(l=>fs.readFileSync("game/.godot/balance_"+l+".jsonl","utf8").trim().split("\n").map(JSON.parse)),all=levels.flat()
const sum=a=>a.reduce((x,y)=>x+y,0),mean=a=>sum(a)/a.length, max=a=>Math.max(0,...a), fmt=x=>x.toFixed(2).replace(".",","),pct=(n,d)=>fmt(n*100/d)+"%", total=(a,k)=>sum(a.map(r=>r[k]||0)),moves=(a,k,m)=>sum(a.map(r=>r[k][m]||0)),times=a=>a.flatMap(r=>r.times)

const assert=require("node:assert/strict")
const out=[]
function table(header,rows){
 out.push("| "+header.join(" | ")+" |","|"+header.map(()=>"---").join("|")+"|")
 for(const row of rows) out.push("| "+row.join(" | ")+" |")
 out.push("")
}
levels.forEach(a=>{
 assert.equal(a.length,200)
 a.forEach((r,i)=>{
  assert.equal(r.side,i%2)
  assert.equal(r.pair,Math.floor(i/2))
  assert.equal(r[r.winner].rounds,2)
  for(const id of ids){
   const f=r[id]
   if(f.best>=2) assert.equal(max(f.combos.map(c=>c[0])),f.best)
  }
 })
})
const groups=[...levels,all],label=i=>i===5?"Totale":i+1
out.push("## Risultati per livello","")
table(["CPU","Round","KKK","Slave","Vittorie P1","Coppie con esito diverso","Secondi reali¹","Secondi timer"],groups.map((a,i)=>{
 const k=a.filter(x=>x.winner==="KKK").length,t=times(a)
 return [label(i),t.length,pct(k,a.length),pct(a.length-k,a.length),a.filter(x=>x.winner===ids[x.side]).length,a.filter((x,j)=>j%2&&x.winner!==a[j-1].winner).length,...[0,1].map(n=>fmt(mean(t.map(x=>x[n]))/60))]
}))
out.push("¹ Tempo simulato a 60 Hz dal primo comando alla fine del round, incluse le pause dei colpi e delle Super. Il timer di gioco esclude le pause. Entrambe le durate sono medie per round. Round finiti per tempo scaduto "+total(all,"timeouts")+".","","## Combo e danni","")
table(["CPU","Personaggio","Combo","Danno medio","Danno massimo","Max colpi","HP tolti per incontro"],groups.flatMap((a,i)=>ids.map(id=>{
 const s=a.map(x=>x[id]),c=s.flatMap(x=>x.combos).map(x=>x[1])
 return [label(i),id,c.length,c.length?fmt(mean(c)):"—",c.length?max(c):"—",max(s.map(x=>x.best)),fmt(total(s,"hp_damage")/a.length)]
})))
out.push("Le combo partono da due colpi. Il danno del contatore può superare la vita residua al KO. Gli HP tolti misurano invece la perdita effettiva di vita. La combo più lunga di ogni incontro è verificata contro il contatore del motore.","","## Speciali e Super","")
const specials=[["Purification","Hellfire","SpectralMarch","PhantomKick","Inferno","JudgmentDay","BurningCross"],["ChainHook","ChainUppercut","IronCyclone","GroundBreaker","IronBarrage","Tempest","Unchained"]]
table(["Personaggio","Mossa","Avvii","Colpi a segno","Danno per avvio"],ids.flatMap((id,i)=>specials[i].map(m=>{
 const a=all.map(x=>x[id]),n=moves(a,"moves",m)
 return [id,m,n,moves(a,"hits",m),n?fmt(moves(a,"damage",m)/n):"—"]
})))
out.push("Gli avvii sono ingressi nello stato della mossa. I colpi includono solo impatti con danno senza parata. Una Super può colpire più volte. Spectral March è uno spostamento, il calcio successivo viene contato come Phantom Kick. Chain Uppercut è contato separatamente da Chain Hook.","","## Risorse e difesa","")
table(["Personaggio","Shatter","Surge","Deflect avviati","Impatti deviati","Di cui perfetti","Sovraccarichi"],ids.map(id=>{
 const a=all.map(x=>x[id])
 return [id,...["drive","rush","Parry"].map(m=>moves(a,"moves",m)),total(a,"parried"),total(a,"perfect"),moves(a,"moves","overload")]
}))
out.push("## Pressione in angolo","")
table(["Personaggio","Incontri in angolo","Secondi in angolo","Secondi sotto pressione","Max continuo in secondi"],ids.map(id=>{
 const a=all.map(x=>x[id])
 return [id,a.filter(x=>x.corner>0).length,fmt(total(a,"corner")/60),fmt(total(a,"pressure")/60),fmt(max(a.map(x=>x.longest))/60)]
}))
out.push("Tempo totale entro 100 unità dal limite fisico dello stage. La pressione conta solo i fotogrammi in guardia o nelle quattro reazioni a un colpo a terra, pause incluse. Non misura la libertà di uscita, le cadute o la distanza dal bordo della telecamera.","")
const path="BILANCIAMENTO.md",doc=fs.readFileSync(path,"utf8")
const marker="<!-- dati -->"
assert.equal(doc.split(marker).length,3)
fs.writeFileSync(path,doc.split(marker)[0]+marker+"\n\n"+out.join("\n")+"\n"+marker+doc.split(marker)[2])
