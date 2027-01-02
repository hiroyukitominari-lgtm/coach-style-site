import {setTimeout as pause} from 'node:timers/promises'
import fs from 'node:fs'
import {fetchShorts} from './shorts.mjs'
const file='src/social.json'
const original=fs.readFileSync(file,'utf8')
const data=JSON.parse(original)
const args=process.argv.slice(2)
const mode=args[0]?.startsWith('--') ? args.shift() : 'all'
if(!['all','--x-only','--shorts-only'].includes(mode) ||
    (mode==='--shorts-only' && args.length) || (mode==='--x-only' && !args[0]))
  throw Error('Invalid sync arguments')
const [url,text]=args
if(url){
  const id=/^https:\/\/x\.com\/coachstyle_jp\/status\/(\d{18,20})$/.exec(url)?.[1]
  if(!id || !text?.trim() || text.length>10000)throw Error('Invalid official post')
  if(BigInt(id)>BigInt(data.post.id))data.post={id,text:text.trim()}
}
if(mode!=='--x-only'){
  for(let attempt=1;attempt<=5;attempt++){
    try{
      const clips=await fetchShorts()
      if(clips.length<data.shorts.length || new Set(clips.map(([id])=>id)).size!==clips.length)
        throw Error('Incomplete Shorts feed')
      data.shorts=clips
      break
    }catch(e){
      if(attempt<5){await pause(Math.min(2000*2**(attempt-1),20000));continue}
      console.warn('Keeping saved Shorts:',e.message)
      if(mode==='--shorts-only')process.exitCode=1
    }
  }
}
if(mode==='all')try{
  const {fetchNotes}=await import('./note.mjs')
  const notes=await fetchNotes()
  if(!data.notes?.length || notes[0].time>=data.notes[0].time)data.notes=notes
}catch(e){console.warn('Keeping saved note articles:',e.message)}
const next=JSON.stringify(data,null,2)+'\n'
if(original!==fs.readFileSync(file,'utf8'))throw Error('Social data changed during sync')
if(next!==original)fs.writeFileSync(file,next)
