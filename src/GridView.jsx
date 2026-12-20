import React from 'react'
import {Bot, Flag, CircleDot} from 'lucide-react'
export const PALETTE=[['free','Free cell'],['wall','Obstacle'],['explored','Explored'],['route','Final path'],['start','Start'],['goal','Goal'],['robot','Robot']]
export function Legend(){return <div className="legend" aria-label="Grid color legend">{PALETTE.map(([type,label])=><span key={type}><i className={'swatch '+type}/>{label}</span>)}</div>}
const key=p=>p?.join(',')
export const same=(a,b)=>key(a)===key(b)
export function playbackState(result,progress){
  if(!result)return {phase:'ready',visitedCount:0,step:0,position:null}
  const path=result.path||[],order=result.order||[]
  if(!path.length)return {phase:progress>=1?'no-path':'search',visitedCount:Math.floor(order.length*progress),step:0,position:null}
  if(progress<.4)return {phase:'search',visitedCount:Math.floor(order.length*progress/.4),step:0,position:path[0]||null}
  const step=path.length?Math.min(path.length-1,Math.floor((progress-.4)/.6*(path.length-1)+1e-8)):0
  return {phase:progress>=1?'complete':path.length?'movement':'no-path',visitedCount:order.length,step,position:path[step]||null}
}
export function GridView({grid,start,goal,result,playback,editing=false,onCell,compact=false}){
  if(!grid?.length)return <div className="grid-placeholder">Waiting for Python environment</div>
  const rows=grid.length,cols=grid[0].length
  const visited=new Set((result?.order||[]).slice(0,playback?.visitedCount||0).map(key))
  const path=new Set(playback?.phase!=='search'&&playback?.phase!=='ready'?(result?.path||[]).map(key):[])
  const complete=new Set((result?.path||[]).slice(0,(playback?.step||0)+1).map(key))
  const position=playback?.position||start
  return <div className={'grid-wrap '+(compact?'compact':'')} style={{'--rows':rows,'--cols':cols}}>
    <div className="grid-board" role="group" aria-label={editing?'Editable navigation grid':'Navigation grid'}>
      {grid.flatMap((line,r)=>line.map((wall,c)=>{
        const k=r+','+c;let type=wall?'wall':visited.has(k)?'explored':'free'
        if(path.has(k))type=complete.has(k)?'route traversed':'route'
        if(same([r,c],start))type='start'
        if(same([r,c],goal))type='goal'
        const text=same([r,c],start)?'S':same([r,c],goal)?'G':''
        const props={className:'grid-cell '+type,title:'('+k+') '+type,'aria-label':'Row '+r+', column '+c+': '+type}
        return editing?<button key={k} {...props} type="button" onClick={()=>onCell?.(r,c)}>{text}</button>:<div key={k} {...props}>{text}</div>
      }))}
      {position&&<div className="grid-robot" style={{left:(position[1]+.5)*100/cols+'%',top:(position[0]+.5)*100/rows+'%','--cell':100/cols+'%'}} title="Robot"><Bot aria-hidden="true"/></div>}
    </div>
  </div>
}
