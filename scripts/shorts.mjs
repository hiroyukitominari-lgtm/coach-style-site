const channel='UCishIBk04Y9wB20MVcLmuVA'
const uploads='UU'+channel.slice(2)
export function latest(xml){
 const items=[]
 for(const part of xml.matchAll(/<entry>([\s\S]+?)<\/entry>/g)){
  const entry=part[1]
  const id=entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1]
  if(!id || !entry.includes('<yt:channelId>'+channel+'</yt:channelId>') ||
    !entry.includes('href="https://www.youtube.com/shorts/'+id+'"')) continue
  const title=entry.match(/<title>(.*?)<\/title>/s)?.[1].replace(/&(amp|lt|gt|quot|apos);/g,(_,k)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[k])
  const time=Date.parse(entry.match(/<published>(.*?)<\/published>/)?.[1])
  if(title && Number.isFinite(time))items.push({id,title,time})
 }
 if(!items.length)throw Error('No official Shorts in feed')
 return items.sort((a,b)=>b.time-a.time).slice(0,2).map(({id,title})=>[id,title])
}
function seconds(duration){
 const match=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration||'')
 return match ? Number(match[1]||0)*3600+Number(match[2]||0)*60+Number(match[3]||0) : Infinity
}
async function api(path,params,key){
 const url='https://www.googleapis.com/youtube/v3/'+path+'?'+new URLSearchParams({...params,key})
 const res=await fetch(url,{signal:AbortSignal.timeout(10000),headers:{Accept:'application/json'}})
 if(!res.ok)throw Error('YouTube API '+res.status)
 return res.json()
}
async function fetchShortsFromApi(key){
 const list=await api('playlistItems',{part:'snippet,contentDetails',playlistId:uploads,maxResults:'25'},key)
 const ids=(list.items||[]).map(item=>item.contentDetails?.videoId).filter(Boolean)
 if(!ids.length)throw Error('No uploads in YouTube API response')
 const videos=await api('videos',{part:'snippet,contentDetails,player',id:ids.join(',')},key)
 const byId=new Map((videos.items||[]).map(video=>[video.id,video]))
 const clips=[]
 for(const id of ids){
  const video=byId.get(id)
  if(!video || video.snippet?.channelId!==channel || !video.snippet?.title)continue
  const width=video.player?.embedWidth
  const height=video.player?.embedHeight
  const vertical=!width || !height || height>width
  if(vertical && seconds(video.contentDetails?.duration)<=180)clips.push([id,video.snippet.title])
  if(clips.length===2)break
 }
 if(clips.length<2)throw Error('No official Shorts in YouTube API response')
 return clips
}
async function fetchShortsFromFeed(){
 const res=await fetch('https://www.youtube.com/feeds/videos.xml?channel_id='+channel,{signal:AbortSignal.timeout(6500),headers:{'User-Agent':'Mozilla/5.0 (compatible; coach-style-site/1.0)','Accept':'application/atom+xml, application/xml;q=0.9, */*;q=0.8'}})
 if(!res.ok)throw Error('YouTube '+res.status)
 return latest(await res.text())
}
export async function fetchShorts(){
 const key=process.env.YOUTUBE_API_KEY
 if(!key)return fetchShortsFromFeed()
 try{
  return await fetchShortsFromApi(key)
 }catch(apiError){
  try{
   return await fetchShortsFromFeed()
  }catch(feedError){
   throw Error(apiError.message+'; '+feedError.message)
  }
 }
}
