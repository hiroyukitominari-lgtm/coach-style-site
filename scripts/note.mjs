import sax from 'sax'

export function latestNotes(xml) {
  const parser = sax.parser(true, {strictEntities:true})
  parser.onerror = error => { throw error }
  const items = []
  let item, field
  parser.onopentag = ({name}) => {
    if (name === 'item') item = {title:'',link:'',pubDate:'','media:thumbnail':''}
    field = name
  }
  parser.ontext = parser.oncdata = text => {
    if (item && Object.hasOwn(item,field)) item[field] += text
  }
  parser.onclosetag = name => {
    field = null
    if (name !== 'item') return
    const id = /^https:\/\/note\.com\/coach_style\/n\/(n[a-z0-9]+)$/.exec(item.link.trim())?.[1]
    const time = Date.parse(item.pubDate)
    const title = item.title.trim()
    const image = item['media:thumbnail'].trim()
    const thumbnail = image.startsWith('https://assets.st-note.com/') ? image : ''
    if (id && title && Number.isFinite(time)) items.push({id,title,time,thumbnail})
    item = null
  }
  parser.write(xml).close()
  const newest = items.sort((a,b)=>b.time-a.time)
    .filter((entry,i,list)=>list.findIndex(other=>other.id===entry.id)===i).slice(0,2)
  if (newest.length !== 2) throw Error('Incomplete COACH STYLE note feed')
  return newest
}

export async function fetchNotes() {
  const response = await fetch('https://note.com/coach_style/rss',{signal:AbortSignal.timeout(8000)})
  if (!response.ok) throw Error('note ' + response.status)
  return latestNotes(await response.text())
}
