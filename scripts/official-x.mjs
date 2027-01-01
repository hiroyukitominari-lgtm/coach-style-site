import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'

const account='coachstyle_jp'
export async function officialX(token,since,request=fetch){
  if(!token)throw Error('Missing X_BEARER_TOKEN')
  async function read(path){
    const res=await request('https://api.x.com/2/'+path,{
      headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)
    })
    if(!res.ok) throw Error('X API response: '+res.status)
    const json=await res.json()
    if(json.errors?.length) throw Error('X API returned errors')
    return json
  }
  const {data:user}=await read('users/by/username/'+account)
  if(user?.username?.toLowerCase()!==account || !/^\d+$/.test(user.id)) throw Error('Unexpected account')
  const params=new URLSearchParams({since_id:since,exclude:'retweets,replies',max_results:'5','tweet.fields':'author_id,note_tweet,referenced_tweets'})
  const response=await read('users/'+user.id+'/tweets?'+params)
  if(response.meta?.result_count===0)return null
  const item=response.data.filter(p=>p.author_id===user.id && /^\d{18,20}$/.test(p.id) &&
    BigInt(p.id)>BigInt(since) && !p.referenced_tweets?.some(r=>['retweeted','replied_to'].includes(r.type)))
    .sort((a,b)=>BigInt(a.id)>BigInt(b.id)?-1:1)[0]
  if(!item)throw Error('No verified posts in non-empty result')
  return ['https://x.com/'+account+'/status/'+item.id,item.note_tweet?.text||item.text]
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const {post}=JSON.parse(fs.readFileSync('src/social.json','utf8'))
  const data=await officialX(process.env.X_BEARER_TOKEN,post.id)
  delete process.env.X_BEARER_TOKEN
  if(data){
    console.log('Official post:',data[0])
    execFileSync(process.execPath,['scripts/sync.mjs','--x-only',...data],{stdio:'inherit'})
  }else console.log('No newer official post')
}
