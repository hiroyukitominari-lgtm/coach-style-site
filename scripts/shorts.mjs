const channel='UCishIBk04Y9wB20MVcLmuVA'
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
export async function fetchShorts(){
  const res=await fetch('https://www.youtube.com/feeds/videos.xml?channel_id='+channel,{signal:AbortSignal.timeout(6500),headers:{'User-Agent':'Mozilla/5.0 (compatible; coach-style-site/1.0)','Accept':'application/atom+xml, application/xml;q=0.9, */*;q=0.8'}})
  if(!res.ok)throw Error('YouTube '+res.status)
  return latest(await res.text())
}
