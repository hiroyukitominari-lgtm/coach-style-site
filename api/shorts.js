import {fetchShorts} from '../scripts/shorts.mjs'
export default async function handler(req,res){
  try{
    const clips=await fetchShorts()
    res.setHeader('Cache-Control','public, max-age=60, s-maxage=900, stale-while-revalidate=60')
    res.status(200).json(clips)
  }catch(error){
    console.warn(error.message)
    res.setHeader('Cache-Control','public, max-age=30, s-maxage=120')
    res.status(503).json([])
  }
}
