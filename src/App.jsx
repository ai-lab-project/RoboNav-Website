import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,Play,Pause,RotateCcw,Shuffle,Grid3X3,Box,Route,SquarePen,Code2,GitCompareArrows,Layers3,CheckCircle2,Menu,X,Activity,Settings2,Navigation,Target} from 'lucide-react'
import {callPython} from './engine.js'
import {GridView,Legend,playbackState,same} from './GridView.jsx'
import {ArenaView,HeroRobot} from './RobotScene.jsx'

const DEFAULT={size:18,density:18,seed:0,kind:'random'}
const NAV=[['overview','Overview'],['simulator','Simulator'],['comparison','Comparison']]
const formatTime=n=>n===undefined?'—':n.toFixed(3)+' ms'
const getPage=()=>NAV.some(([id])=>id===location.hash.slice(1))?location.hash.slice(1):'overview'

function Button({children,primary=false,className='',...props}){
  return <button type="button" className={'button '+(primary?'primary':'secondary')+' '+className} {...props}>{children}</button>
}
function Metric({name,value,detail}){
  return <div className="metric"><span>{name}</span><strong>{value??'—'}</strong>{detail&&<small>{detail}</small>}</div>
}
function SectionTitle({kicker,title,description,actions}){
  return <div className="section-heading"><div><div className="eyebrow">{kicker}</div><h1>{title}</h1><p>{description}</p></div>{actions&&<div className="heading-actions">{actions}</div>}</div>
}
function Header({page,navigate,ready}){
  const [open,setOpen]=useState(false)
  return <header className="header"><div className="header-inner">
    <button className="brand" type="button" onClick={()=>navigate('overview')}><span className="logo"><Navigation size={21} strokeWidth={2.5}/></span><span>Robo<span className="brand-accent">Nav</span> Website</span></button>
    <nav className={open?'main-nav opened':'main-nav'} aria-label="Main navigation">{NAV.map(([id,text])=><button type="button" key={id} className={page===id?'active':''} onClick={()=>{navigate(id);setOpen(false)}}>{text}</button>)}</nav>
    <div className="header-right"><span className={'runtime-status '+(ready?'online':'')}><i/>{ready?'Python ready':'Python initializing'}</span><Button className="mobile-menu" onClick={()=>setOpen(v=>!v)} aria-label={open?'Close menu':'Open menu'}>{open?<X size={19}/>:<Menu size={19}/>}</Button></div>
  </div></header>
}
function Overview({navigate,ready}){
  return <main className="overview">
    <section className="hero">
      <div className="hero-content"><div className="eyebrow"><span className="tiny-dot"/> AI LAB PROJECT · ROBOT NAVIGATION</div><h1>Intelligent robot<br/>navigation,<br/><span>made visible.</span></h1><p>Explore how Greedy Best-First Search and A* guide an autonomous robot through an obstacle-filled environment.</p><div className="hero-actions"><Button primary onClick={()=>navigate('simulator')}>Launch simulator <ArrowRight size={18}/></Button><Button onClick={()=>navigate('comparison')}>Compare algorithms <GitCompareArrows size={17}/></Button></div><div className="hero-proof"><span><CheckCircle2 size={15}/> Actual Python algorithms</span><span><Grid3X3 size={15}/> 2D & 3D environment</span></div></div>
      <div className="hero-visual"><div className="hero-orbit"/><HeroRobot/><div className="hero-location"><span className="tiny-dot"/> VIRTUAL NAVIGATION ENVIRONMENT</div><div className="hero-bot-label"><span>RN-01</span><b>Autonomous explorer</b></div></div>
    </section>
    <section className="overview-strip"><div><Route size={23}/><strong>Two search strategies</strong><span>GBFS and A* with selectable heuristics.</span></div><div><Layers3 size={23}/><strong>One shared environment</strong><span>Fair head-to-head algorithm comparison.</span></div><div><Activity size={23}/><strong>Measurable performance</strong><span>Path cost, expanded nodes and frontier size.</span></div></section>
    <section className="overview-strategies"><div><div className="eyebrow">THE SEARCH STRATEGIES</div><h2>Same destination.<br/>Different decisions.</h2><p>Understand how a heuristic changes the order in which the robot explores its world.</p></div><div className="strategy-teasers"><article className="panel"><div className="algorithm-mini"><span>GBFS</span><Code2 size={20}/></div><h3>Greedy Best-First Search</h3><p>Moves toward the node that appears closest to the goal.</p><div className="formula">f(n) = h(n)</div></article><article className="panel"><div className="algorithm-mini"><span>A*</span><Target size={20}/></div><h3>A* Search</h3><p>Balances the distance already travelled with the estimated remaining cost.</p><div className="formula">f(n) = g(n) + h(n)</div></article></div></section>
  </main>
}
function Settings({config,setConfig,algorithm,setAlgorithm,heuristic,setHeuristic,mission,busy,ready,onGenerate,onRun,onReset,playing,onPause,results,progress,onPlay}){
  const change=(k,v)=>setConfig(c=>({...c,[k]:v}))
  return <aside className="panel config-panel">
    <div className="panel-title"><Settings2 size={18}/><h2>Mission settings</h2></div>
    <label className="field">Search algorithm<select aria-label="Search algorithm" value={algorithm} onChange={e=>setAlgorithm(e.target.value)} disabled={busy}><option value="astar">A* Search</option><option value="greedy">Greedy Best-First</option></select></label>
    <label className="field">Heuristic<select aria-label="Heuristic" value={heuristic} onChange={e=>setHeuristic(e.target.value)} disabled={busy}><option value="manhattan">Manhattan distance</option><option value="euclidean">Euclidean distance</option></select></label>
    <label className="field">Environment<select aria-label="Environment" value={config.kind} onChange={e=>change('kind',e.target.value)} disabled={busy}><option value="random">Random obstacles</option><option value="demo">Wall and detour</option><option value="empty">Empty environment</option></select></label>
    <label className="field">Grid size<select aria-label="Grid size" value={config.size} onChange={e=>change('size',Number(e.target.value))} disabled={busy}><option value={12}>12 × 12</option><option value={18}>18 × 18</option><option value={24}>24 × 24</option><option value={30}>30 × 30</option></select></label>
    <label className="field">Obstacle density <span className="field-value">{config.density}%</span><input aria-label="Obstacle density" type="range" min="0" max="45" step="1" value={config.density} onChange={e=>change('density',Number(e.target.value))} disabled={busy||config.kind!=='random'}/></label>
    <label className="field">Random seed<input aria-label="Random seed" type="number" min="0" max="999999" value={config.seed} disabled={busy||config.kind!=='random'} onChange={e=>change('seed',Math.min(999999,Math.max(0,Math.floor(Number(e.target.value)||0))))}/></label>
    <div className="button-stack"><Button onClick={onGenerate} disabled={busy}><Shuffle size={16}/> Generate environment</Button><Button primary disabled={!mission||busy||!ready} onClick={playing?onPause:results&&progress>0&&progress<1?onPlay:onRun}>{playing?<><Pause size={17}/> Pause simulation</>:<><Play size={17}/> {results&&progress>0&&progress<1?'Resume simulation':'Run simulation'}</>}</Button><Button onClick={onReset} disabled={!mission||busy}><RotateCcw size={16}/> Reset playback</Button></div>
    <div className="coordinates"><span><i className="swatch start"/> Start <b>{mission?'('+mission.start.join(', ')+')':'—'}</b></span><span><i className="swatch goal"/> Goal <b>{mission?'('+mission.goal.join(', ')+')':'—'}</b></span></div>
  </aside>
}
function Timeline({results,progress,setProgress,speed,setSpeed,playing,onPlay,state,disabled}){
  const active=!!results
  const name={ready:'Ready to search',search:'Exploring cells',movement:'Robot moving',complete:'Mission complete','no-path':'No path found'}[state.phase]||'Ready to search'
  return <div className="timeline"><Button onClick={onPlay} disabled={!active||disabled} aria-label={playing?'Pause playback':'Play playback'}>{playing?<Pause size={19}/>:<Play size={19}/>}</Button><div className="timeline-status"><b>{name}</b><small>{state.phase==='search'?state.visitedCount+' nodes explored':state.phase==='no-path'?'Path not found':active?'Robot step '+state.step:'Run to begin'}</small></div><input aria-label="Playback position" type="range" min="0" max="1000" value={Math.round(progress*1000)} disabled={!active||disabled} onChange={e=>setProgress(Number(e.target.value)/1000)}/><span className="timeline-percent">{Math.round(progress*100)}%</span><label className="speed-select"><select aria-label="Playback speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option></select></label></div>
}
function Simulator(props){
  const {mission,results,algorithm,progress,busy,ready,notice,view,setView,edit,setEdit,onCell}=props
  const result=results?.[algorithm],state=playbackState(result,progress)
  const obstacleCount=mission?.grid.flat().filter(Boolean).length
  return <main className="page-shell">
    <SectionTitle kicker="ROBOT NAVIGATION" title="Mission Control" description="Configure the environment, run a search and follow the robot's journey." actions={<span className="status-pill"><i className={'tiny-dot '+(busy?'pending':'')}/>{busy?'Computing':ready?'Engine ready':'Loading Python'}</span>}/>
    {notice&&<div className="notice" role="status">{notice}</div>}
    <div className="mission-layout"><Settings {...props}/>
      <div className="mission-main"><div className="panel map-panel"><div className="map-header"><div><h2>Navigation environment</h2><p>{mission?mission.grid.length+' × '+mission.grid[0].length+' grid · '+obstacleCount+' obstacles'+(mission.seed!==null?' · Seed '+mission.seed:''):'Preparing environment'}</p></div><div className="view-switch"><button type="button" className={view==='2d'?'selected':''} onClick={()=>setView('2d')}><Grid3X3 size={16}/> 2D</button><button type="button" className={view==='3d'?'selected':''} onClick={()=>{setView('3d');setEdit('none')}}><Box size={16}/> 3D</button></div></div>
      <div className="edit-toolbar"><span><SquarePen size={15}/> {view==='3d'?'Drag to orbit · scroll to zoom':'Map editing'}</span>{view==='2d'&&<div>{[['none','View'],['wall','Obstacle'],['start','Start'],['goal','Goal']].map(([id,t])=><button type="button" key={id} disabled={busy||!mission} className={edit===id?'selected':''} onClick={()=>setEdit(id)}>{t}</button>)}</div>}</div>
      <div className={view==='3d'?'arena-frame':'map-frame'}>{mission?(view==='3d'?<><ArenaView {...mission} result={result} playback={state}/><div className="minimap"><span>MINIMAP</span><GridView {...mission} result={result} playback={state} compact/></div></>:<GridView {...mission} result={result} playback={state} editing={edit!=='none'} onCell={onCell}/>):<div className="grid-placeholder">{busy?'Loading Python runtime…':'No environment yet'}</div>}</div>
      <Legend/><Timeline {...props} results={result} state={state} disabled={busy}/></div>
      <div className="metrics-grid"><Metric name="Path cost" value={result?result.cost??'No path':null} detail="Unit step cost"/><Metric name="Nodes explored" value={result?.nodes} detail="Unique expanded cells"/><Metric name="Max frontier" value={result?.frontier} detail="Peak heap size"/><Metric name="Execution time" value={result?formatTime(result.time):null} detail="Python computation"/></div>
      </div>
    </div>
  </main>
}
function Comparison(props){
  const {mission,results,progress,busy,ready,onRun,notice,heuristic,playing}=props
  const g=results?.greedy,a=results?.astar
  const summary=g&&a?(g.cost===null||a.cost===null?'The environment has no route between the chosen endpoints.':g.cost>a.cost?'A* found a route '+(g.cost-a.cost)+' steps shorter than GBFS on this environment.':g.cost===a.cost?'Both algorithms found a route with the same cost on this environment.':'GBFS found a shorter reported route on this environment; review the configuration.'):'Run both algorithms on the current environment to compare their actual results.'
  return <main className="page-shell">
    <SectionTitle kicker="SIDE-BY-SIDE ANALYSIS" title="Comparison Lab" description="Observe both algorithms on the same grid using synchronized playback." actions={<Button primary onClick={playing?props.onPause:results&&progress>0&&progress<1?props.onPlay:onRun} disabled={!mission||busy||!ready}>{playing?<Pause size={17}/>:<Play size={17}/>} {playing?'Pause':results&&progress>0&&progress<1?'Resume both':'Run both algorithms'}</Button>}/>
    {notice&&<div className="notice" role="status">{notice}</div>}
    <div className="comparison-context"><span><Grid3X3 size={16}/> {mission?mission.grid.length+' × '+mission.grid[0].length:'—'} environment</span><span><Target size={16}/> {heuristic==='manhattan'?'Manhattan':'Euclidean'} heuristic</span><span>Identical start, goal and obstacles</span></div>
    <div className="compare-grid">{[['greedy','Greedy Best-First Search','h(n)',g],['astar','A* Search','g(n) + h(n)',a]].map(([id,name,formula,r])=><article className="panel compare-panel" key={id}><div className="map-header"><div><h2>{name}</h2><p>Priority: {formula}</p></div><span className="status-pill">{id==='astar'?'A*':'GBFS'}</span></div>{mission?<GridView {...mission} result={r} playback={playbackState(r,progress)}/>:<div className="grid-placeholder">Loading environment</div>}<div className="compare-metrics"><Metric name="Path cost" value={r?r.cost??'No path':null}/><Metric name="Explored" value={r?.nodes}/><Metric name="Frontier" value={r?.frontier}/><Metric name="Time" value={r?formatTime(r.time):null}/></div></article>)}</div>
    <div className="panel comparison-playback"><Legend/><Timeline {...props} state={playbackState(a||g,progress)} disabled={busy}/></div>
    <div className="panel result-summary"><Activity size={24}/><div><h2>What the results show</h2><p>{summary} {g&&a&&'Execution time varies with browser performance; a single run is not a reliable speed benchmark.'}</p></div></div>
  </main>
}
export default function App(){
  const [page,setPage]=useState(getPage),[ready,setReady]=useState(false),[busy,setBusy]=useState(true),[notice,setNotice]=useState('')
  const [config,setConfig]=useState(DEFAULT),[mission,setMission]=useState(null),[algorithm,setAlgorithm]=useState('astar'),[heuristic,setHeuristicValue]=useState('manhattan')
  const [results,setResults]=useState(null),[progress,setProgressValue]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1),[view,setView]=useState('2d'),[edit,setEdit]=useState('none')
  const [appliedConfig,setAppliedConfig]=useState(DEFAULT)
  const generation=useRef(0)
  // Refresh navigation state on browser back/forward, including shared links.
  function navigate(id){if(page!==id)location.hash=id;setPage(id);window.scrollTo({top:0,behavior:'instant'})}
  useEffect(()=>{const update=()=>{setPage(getPage());window.scrollTo(0,0)};window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update)},[])
  async function generate(options=config,boot=false){
    const request=++generation.current;setBusy(true);setPlaying(false);setNotice('')
    try{
      const m=await callPython({action:'generate',rows:options.size,cols:options.size,kind:options.kind,density:options.density/100,seed:options.seed})
      if(request!==generation.current)return
      setMission(m);setAppliedConfig({...options});setResults(null);setProgressValue(0);setEdit('none');setReady(true)
      if(options.kind==='random'&&m.seed!==options.seed)setNotice('The requested seed was unsolvable. A reachable grid was generated using seed '+m.seed+'.')
    }catch(e){if(request===generation.current)setNotice('Python could not generate the environment: '+e.message)}
    finally{if(request===generation.current)setBusy(false)}
  }
  useEffect(()=>{generate(DEFAULT,true);return()=>{generation.current++}},[])
  // Playback combines exploration (40% of timeline) and robot motion (60%).
  // It starts automatically after a search completes and uses requestAnimationFrame.
  useEffect(()=>{
    if(!playing||!results)return
    let frame,last
    const duration=6500
    function tick(now){
      if(last===undefined)last=now
      const delta=Math.min(100,now-last);last=now
      setProgressValue(p=>Math.min(1,p+delta*speed/duration))
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return()=>cancelAnimationFrame(frame)
  },[playing,results,speed])
  useEffect(()=>{if(progress>=1&&playing)setPlaying(false)},[progress,playing])
  function reset(){setPlaying(false);setProgressValue(0)}
  function setProgress(p){setPlaying(false);setProgressValue(p)}
  function play(){if(!results)return;if(playing)setPlaying(false);else{if(progress>=1)setProgressValue(0);setPlaying(true)}}
  function setHeuristic(h){setHeuristicValue(h);setResults(null);reset()}
  async function run(){
    if(!mission||busy)return
    setBusy(true);setNotice('');setPlaying(false);setEdit('none')
    try{
      const data=await callPython({action:'compare',grid:mission.grid,start:mission.start,goal:mission.goal,heuristic})
      setResults(data);setProgressValue(0);setPlaying(true)
      if(!data.astar.path.length)setNotice('No path exists between the start and goal. Edit the map or generate a new environment.')
    }catch(e){setNotice('Search failed: '+e.message)}
    finally{setBusy(false)}
  }
  function cell(r,c){
    if(!mission||busy||edit==='none')return
    const p=[r,c],g=mission.grid.map(row=>[...row]);let start=mission.start,goal=mission.goal
    if(edit==='wall'&&!same(p,start)&&!same(p,goal))g[r][c]=1-g[r][c]
    else if(edit==='start'&&!same(p,goal)){g[r][c]=0;start=p}
    else if(edit==='goal'&&!same(p,start)){g[r][c]=0;goal=p}
    else return
    setMission({...mission,grid:g,start,goal,seed:null});setResults(null);reset();setNotice('')
  }
  const changed=Object.keys(DEFAULT).some(k=>config[k]!==appliedConfig[k])
  const displayNotice=notice||(changed&&page==='simulator'?'Settings changed. Select Generate environment to apply the new grid settings.':'')
  const common={config,setConfig,algorithm,setAlgorithm,heuristic,setHeuristic,mission,busy,ready,onGenerate:()=>generate(config),onRun:run,onReset:reset,onPause:()=>setPlaying(false),playing,onPlay:play,progress,setProgress,speed,setSpeed,results,notice:displayNotice,view,setView,edit,setEdit,onCell:cell}
  return <><Header page={page} navigate={navigate} ready={ready}/>{page==='overview'?<Overview navigate={navigate} ready={ready}/>:page==='simulator'?<Simulator {...common}/>:<Comparison {...common}/>}<footer className="footer"><span><Navigation size={15}/> RoboNav Website</span><span>AI Lab · Greedy Best-First and A* Search</span><span>Python-powered simulation</span></footer></>
}
