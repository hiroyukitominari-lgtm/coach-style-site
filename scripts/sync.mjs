import {fetchNotes} from './note.mjs'
import fs from 'node:fs'
import {fetchShorts} from './shorts.mjs'
const file='src/social.json'
const data=JSON.parse(fs.readFileSync(file,'utf8'))
const [url,text]=process.argv.slice(2)
if(url){
  const id=/^https:\/\/x\.com\/coachstyle_jp\/status\/(\d{18,20})$/.exec(url)?.[1]
  if(!id || !text?.trim() || text.length>10000)throw Error('Invalid official post')
  if(BigInt(id)>BigInt(data.post.id))data.post={id,text:text.trim()}
}
try{data.shorts=await fetchShorts()}catch(e){console.warn('Keeping saved Shorts:',e.message)}
try{
  const notes=await fetchNotes()
  if(!data.notes?.length || notes[0].time>=data.notes[0].time)data.notes=notes
}catch(e){console.warn('Keeping saved note articles:',e.message)}
fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n')
