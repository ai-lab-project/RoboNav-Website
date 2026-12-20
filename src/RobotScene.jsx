import React, {useEffect, useRef, useState} from 'react'
import * as THREE from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {GridView} from './GridView.jsx'

// Original procedural robot: navy shell, soft white body, cyan illuminated face.
// No external assets are required, so the same model works with any deployment.
const navy=0x18384d, white=0xb8dae2, cyan=0x55e1e4
function mesh(parent,geometry,color,position,opts={}){
  const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.36,metalness:.35,...opts}))
  m.position.set(...position); m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
}
function robotModel(scale=1){
  const r=new THREE.Group()
  const body=mesh(r,new THREE.SphereGeometry(.37,32,24),navy,[0,.51,0]);body.scale.set(.88,.78,.82)
  const chest=mesh(r,new THREE.SphereGeometry(.30,32,24),white,[0,.55,.24]);chest.scale.set(.78,.69,.39)
  mesh(r,new THREE.BoxGeometry(.17,.055,.025),cyan,[0,.57,.369],{emissive:cyan,emissiveIntensity:.6})
  const head=mesh(r,new THREE.SphereGeometry(.38,40,28),white,[0,1.04,0]);head.scale.set(1,.78,.86)
  const visor=mesh(r,new THREE.SphereGeometry(.33,40,20),navy,[0,1.04,.155],{roughness:.17});visor.scale.set(.98,.50,.66)
  for(const x of [-.105,.105]){
    const eye=mesh(r,new THREE.SphereGeometry(.045,20,12),cyan,[x,1.055,.357],{emissive:cyan,emissiveIntensity:1.6});eye.scale.set(1,1.5,.5)
  }
  for(const x of [-.39,.39]){
    const arm=mesh(r,new THREE.CapsuleGeometry(.095,.22,6,14),navy,[x,.53,0]);arm.rotation.z=x*.70
    const side=mesh(r,new THREE.CylinderGeometry(.11,.11,.06,20),cyan,[x,1.04,0],{emissive:cyan,emissiveIntensity:.3});side.rotation.z=Math.PI/2
  }
  for(const x of [-.16,.16])mesh(r,new THREE.CapsuleGeometry(.11,.13,6,14),navy,[x,.14,0])
  const antenna=mesh(r,new THREE.CylinderGeometry(.023,.023,.16,12),navy,[0,1.39,0])
  mesh(r,new THREE.SphereGeometry(.055,18,12),cyan,[0,1.49,0],{emissive:cyan,emissiveIntensity:.9})
  r.scale.setScalar(scale)
  return r
}
function lighting(scene){
  scene.add(new THREE.HemisphereLight(0xc4f8ff,0x132437,2.3))
  const key=new THREE.DirectionalLight(0xdaf4ff,3.2);key.position.set(5,10,8);scene.add(key)
  const rim=new THREE.DirectionalLight(0x4ae0e7,1.5);rim.position.set(-4,3,-5);scene.add(rim)
}
function disposeScene(scene){
  scene.traverse(o=>{
    o.geometry?.dispose?.()
    if (Array.isArray(o.material)) o.material.forEach(m=>m.dispose())
    else o.material?.dispose?.()
  })
}
function createRenderer(host){
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
  renderer.setClearColor(0x08131f,0)
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  host.appendChild(renderer.domElement)
  return renderer
}
function RobotFallback(){
  return <div className="robot-fallback" role="img" aria-label="Stylized cyan and navy robot"><div className="rf-antenna"/><div className="rf-head"><div className="rf-visor"><i/><i/></div></div><div className="rf-body"><span/></div><div className="rf-platform"/></div>
}
export function HeroRobot(){
  const host=useRef(null),[failed,setFailed]=useState(false)
  useEffect(()=>{
    const container=host.current
    let renderer,scene,frame,observer
    try{
      renderer=createRenderer(container)
      scene=new THREE.Scene();lighting(scene)
      const camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(4,2.7,5.8);camera.lookAt(0,.7,0)
      const bot=robotModel(1.5);scene.add(bot)
      const floor=mesh(scene,new THREE.CylinderGeometry(1.52,1.72,.18,64),0x102c3d,[0,-.07,0])
      const floorTop=mesh(scene,new THREE.CylinderGeometry(1.39,1.39,.016,64),0x173747,[0,.025,0],{roughness:.65})
      for(const radius of [1.54,1.82,2.05]){
        const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.008,8,96),new THREE.MeshBasicMaterial({color:radius===1.54?cyan:0x2c5265,transparent:true,opacity:.72}))
        ring.rotation.x=Math.PI/2;ring.position.y=.018;scene.add(ring)
      }
      const grid=new THREE.GridHelper(6.5,18,0x2b4a5e,0x163043);grid.position.y=-.19;scene.add(grid)
      function resize(){const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
      observer=new ResizeObserver(resize);observer.observe(container);resize()
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const animate=t=>{
        const scroll=Math.min(1,window.scrollY/850)
        if(!reduced){bot.rotation.y=.22+scroll*Math.PI*2+Math.sin(t*.00065)*.16;bot.position.y=Math.sin(t*.0016)*.04}
        renderer.render(scene,camera);frame=requestAnimationFrame(animate)
      }
      frame=requestAnimationFrame(animate)
    }catch(err){setFailed(true);renderer?.dispose();renderer?.domElement.remove()}
    return ()=>{cancelAnimationFrame(frame);observer?.disconnect();if(scene)disposeScene(scene);renderer?.dispose();renderer?.domElement.remove()}
  },[])
  return <div className="hero-robot">{failed?<RobotFallback/>:<div className="three-host" ref={host}/>}</div>
}

const colors={free:0x142535,wall:0x43566b,explored:0x244b5e,path:0x55e1e4,start:0x78caa2,goal:0xe2b967}
const same=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1]
export function ArenaView({grid,start,goal,result,playback,editing,onCell}){
  const host=useRef(null),state=useRef(null),latest=useRef({}),[failed,setFailed]=useState(false)
  latest.current={result,playback}
  useEffect(()=>{
    if(!grid?.length || failed)return
    let renderer,scene,frame,observer,controls
    try{
      renderer=createRenderer(host.current)
      scene=new THREE.Scene();lighting(scene)
      scene.background=new THREE.Color(0x0a1623)
      const rows=grid.length,cols=grid[0].length,span=Math.max(rows,cols)
      const camera=new THREE.PerspectiveCamera(44,1,.1,300)
      camera.position.set(span*.74,span*1.14,span*1.09);camera.lookAt(0,-span*.035,0)
      controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false
      controls.minDistance=span*.90;controls.maxDistance=span*2.8;controls.maxPolarAngle=Math.PI*.45;controls.minPolarAngle=.15;controls.target.set(0,-span*.035,0)
      const point=(r,c)=>new THREE.Vector3(c-(cols-1)/2,.08,r-(rows-1)/2)
      const ground=mesh(scene,new THREE.BoxGeometry(cols+.5,.18,rows+.5),0x0b1b29,[0,-.17,0],{metalness:0})
      const cellGeometry=new THREE.BoxGeometry(.955,.08,.955),wallGeo=new THREE.BoxGeometry(.9,.82,.9)
      const tiles=[]
      for(let r=0;r<rows;r++){
        for(let c=0;c<cols;c++){
          const p=point(r,c);let color=colors.free
          if(same([r,c],start))color=colors.start
          else if(same([r,c],goal))color=colors.goal
          const tile=mesh(scene,cellGeometry,color,[p.x,-.02,p.z],{metalness:.05,roughness:.82});tiles.push({r,c,tile})
          if(grid[r][c])mesh(scene,wallGeo,colors.wall,[p.x,.44,p.z],{metalness:.12,roughness:.7})
        }
      }
      const bot=robotModel(.86);bot.position.copy(point(...start));scene.add(bot)
      // Goal marker floating just above the gold cell.
      const beacon=new THREE.Mesh(new THREE.TorusGeometry(.32,.035,8,40),new THREE.MeshBasicMaterial({color:colors.goal}))
      beacon.rotation.x=Math.PI/2;beacon.position.copy(point(...goal));beacon.position.y=.18;scene.add(beacon)
      const s={tiles,bot,result:null,previousProgress:null,point};state.current=s
      function resize(){const w=host.current?.clientWidth,h=host.current?.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=camera.aspect<1.2?57:44;camera.updateProjectionMatrix()}
      observer=new ResizeObserver(resize);observer.observe(host.current);resize()
      const animate=()=>{
        const {result:r,playback:p}=latest.current
        if(r!==s.result||p!==s.previousProgress){
          s.result=r;s.previousProgress=p
          const visitedCount=p?.visitedCount||0,routeVisible=p?.phase!=='search'&&p?.phase!=='ready'
          const visited=new Set((r?.order||[]).slice(0,visitedCount).map(x=>x.join(',')))
          const route=new Set(routeVisible?(r?.path||[]).map(x=>x.join(',')):[])
          const completed=new Set((r?.path||[]).slice(0,(p?.step||0)+1).map(x=>x.join(',')))
          for(const {r:row,c,tile} of tiles){
            const k=row+','+c
            let color=colors.free
            if(grid[row][c])color=0x253b4c
            else if(visited.has(k))color=colors.explored
            if(route.has(k))color=completed.has(k)?colors.path:0x397e87
            if(same([row,c],start))color=colors.start
            if(same([row,c],goal))color=colors.goal
            tile.material.color.setHex(color)
          }
        }
        const step=p?.step||0,path=r?.path||[],pos=path[step]||start
        const target=point(...pos);bot.position.lerp(target,.22)
        const next=path[Math.min(step+1,path.length-1)]||pos
        const dr=next[0]-pos[0],dc=next[1]-pos[1]
        if(dr||dc)bot.rotation.y=Math.atan2(dc,dr)
        controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(animate)
      }
      frame=requestAnimationFrame(animate)
    }catch(e){setFailed(true);renderer?.dispose();renderer?.domElement.remove()}
    return()=>{cancelAnimationFrame(frame);observer?.disconnect();controls?.dispose();if(scene)disposeScene(scene);renderer?.dispose();renderer?.domElement.remove();state.current=null}
  },[grid,start,goal,failed])
  if(failed)return <div className="arena-fallback"><p className="notice">3D rendering is unavailable on this device. The 2D simulator remains fully usable.</p><GridView grid={grid} start={start} goal={goal} result={result} playback={playback} editing={editing} onCell={onCell}/></div>
  return <div ref={host} className="arena-host" aria-label="Three-dimensional robot grid. Drag to orbit and scroll to zoom."/>
}
