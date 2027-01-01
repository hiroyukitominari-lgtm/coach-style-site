import test from 'node:test'
import assert from 'node:assert/strict'
import {latest} from './shorts.mjs'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const entry=(id,day,type='shorts',author='UCishIBk04Y9wB20MVcLmuVA')=>
  `<entry><yt:videoId>${id}</yt:videoId><yt:channelId>${author}</yt:channelId><title>A &amp; B</title><link href="https://www.youtube.com/${type}/${id}"/><published>2026-12-${day}T10:00:00Z</published></entry>`
test('only two most recent official Shorts',()=>{
  const xml=entry('aaaaaaaaaaa',10)+entry('bbbbbbbbbbb',12)+entry('ccccccccccc',11)+entry('ddddddddddd',13,'watch')+entry('eeeeeeeeeee',14,'shorts','other')
  assert.deepEqual(latest(xml),[['bbbbbbbbbbb','A & B'],['ccccccccccc','A & B']])
  assert.throws(()=>latest(''))
})
test('official X updates only move forward, and keep clips offline',()=>{
  const cwd=mkdtempSync(join(tmpdir(),'cs-social-'))
  mkdirSync(join(cwd,'src'))
  const file=join(cwd,'src/social.json')
  writeFileSync(file,JSON.stringify({post:{id:'1000000000000000000',text:'old'},shorts:[]}))
  writeFileSync(join(cwd,'offline.mjs'),'globalThis.fetch=async()=>{throw Error("offline")}')
  const run=(account,id)=>spawnSync(process.execPath,['--import','./offline.mjs',join(process.cwd(),'scripts/sync.mjs'),'https://x.com/'+account+'/status/'+id,'updated'],{cwd}).status
  assert.notEqual(run('other','3000000000000000000'),0)
  assert.equal(run('coachstyle_jp','2000000000000000000'),0)
  assert.equal(run('coachstyle_jp','1000000000000000000'),0)
  assert.deepEqual(JSON.parse(readFileSync(file)),{post:{id:'2000000000000000000',text:'updated'},shorts:[]})
})
import {officialX} from './official-x.mjs'
test('X API rejects foreign authors, reposts and old IDs',async()=>{
  const id='2136054292708515845'
  const newer='2136054292708515846'
  const request=async url=>({ok:true,json:async()=>url.includes('/by/username/')?
    {data:{username:'coachstyle_jp',id:'123'}}:{data:[
      {id:'2136054292708515849',author_id:'222'},
      {id:'2136054292708515848',author_id:'123',referenced_tweets:[{type:'retweeted'}]},
      {id,author_id:'123'},
      {id:newer,author_id:'123',text:'verified'}]}})
  assert.deepEqual(await officialX('test',id,request),['https://x.com/coachstyle_jp/status/'+newer,'verified'])
  await assert.rejects(officialX('test',newer,request))
  await assert.rejects(officialX('',id,request))
})

import {latestNotes} from './note.mjs'
test('note selects two distinct official articles by date, decoding XML titles',()=>{
  const article=(id,date,account='coach_style')=>`<item><title>A &amp; B</title><link>https://note.com/${account}/n/${id}</link><pubDate>2026-12-${date}T00:00:00Z</pubDate></item>`
  const feed='<rss><channel>'+article('na',11)+article('nb',13)+article('nb',13)+article('nc',12)+article('nd',14,'other')+'</channel></rss>'
  const notes=latestNotes(feed)
  assert.deepEqual(notes.map(n=>n.id),['nb','nc'])
  assert.equal(notes[0].title,'A & B')
  assert.throws(()=>latestNotes('<rss/>'))
  assert.throws(()=>latestNotes(feed.slice(0,-4)))
})

test('note keeps the matching cover, never a profile image or unrelated host',()=>{
  const item=(id,day,host)=>`<item><link>https://note.com/coach_style/n/${id}</link><title>${id}</title><pubDate>2026-12-${day}T00:00:00Z</pubDate><media:thumbnail>https://${host}/${id}.png?w=800&amp;q=90</media:thumbnail><note:creatorImage>other</note:creatorImage></item>`
  const notes=latestNotes('<rss>'+item('na',11,'assets.st-note.com.example.org')+item('nb',12,'assets.st-note.com')+'</rss>')
  assert.deepEqual(notes.map(n=>n.thumbnail),['https://assets.st-note.com/nb.png?w=800&q=90',''])
})

test('separate sources retry temporary failures and preserve unrelated cards',()=>{
  const cwd=mkdtempSync(join(tmpdir(),'cs-sources-'))
  mkdirSync(join(cwd,'src'))
  const file=join(cwd,'src/social.json')
  const data={post:{id:'1000000000000000000',text:'saved'},shorts:[['aaaaaaaaaaa','A'],['bbbbbbbbbbb','B']],notes:[{title:'unchanged'}]}
  writeFileSync(file,JSON.stringify(data,null,2)+'\n')
  const run=(mock,...args)=>{
    writeFileSync(join(cwd,'mock.mjs'),mock)
    return spawnSync(process.execPath,['--import','./mock.mjs',join(process.cwd(),'scripts/sync.mjs'),...args],{cwd}).status
  }
  const feed=entry('ccccccccccc',12)+entry('aaaaaaaaaaa',11)
  const mock="let calls=0;globalThis.fetch=async url=>{if(!url.startsWith('https://www.youtube.com/'))process.exit(2);return ++calls<3?{ok:false,status:503}:{ok:true,text:async()=>"+JSON.stringify(feed)+"}}"
  assert.equal(run(mock,'--shorts-only'),0)
  data.shorts=latest(feed)
  assert.deepEqual(JSON.parse(readFileSync(file)),data)
  assert.equal(run('globalThis.fetch=async()=>{throw Error("offline")}','--shorts-only'),1)
  assert.deepEqual(JSON.parse(readFileSync(file)),data)
  const text='本文 $HOME "quoted"'
  assert.equal(run('globalThis.fetch=()=>process.exit(2)','--x-only','https://x.com/coachstyle_jp/status/2000000000000000000',text),0)
  assert.deepEqual(JSON.parse(readFileSync(file)),{...data,post:{text,id:'2000000000000000000'}})
})
