import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const feed=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
const posts=feed.items.filter(item=>/^https:\/\/(?:twitter|x)\.com\/coachstyle_jp\/status\/\d{18,20}$/.test(item.url))
  .sort((a,b)=>BigInt(a.url.split('/').pop())>BigInt(b.url.split('/').pop())?-1:1)
if(!posts.length)throw Error('No verified official posts')
const item=posts[0]
const url=item.url.replace('https://twitter.com/','https://x.com/')
const text=item.content_text || item.content_html?.split(/<blockquote|<video|<img/i)[0]
  .replace(/<br\s*\/?>|<\/p>/gi,'\n').replace(/<[^>]*>/g,'')
  .replace(/&(amp|lt|gt|quot|apos|#39|nbsp);/g,(_,k)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",'#39':"'",nbsp:' '})[k]).trim()
if(!text || /^RT @/.test(text))throw Error('Missing original text')
console.log('Official post:',url)
execFileSync(process.execPath,['scripts/sync.mjs',url,text],{stdio:'inherit'})
