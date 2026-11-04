/* Geographic presentation only. Editorial evidence stays in atlas-data.json. */
(function(root){
'use strict';
const VERSION='6.16.0';
const wrap=lon=>((lon+180)%360+360)%360-180;
const overviewZoom=(width,height)=>Math.max(-.4,Math.log2(Math.min(width,height)/150));
const sceneZoom=ep=>Math.max(3,Math.min(6.5,Math.log2(360/ep.angularSpan)+.7));
const scaleName=zoom=>zoom<3?'WORLD':zoom<7?'COUNTRIES':zoom<11?'CITIES':'STREETS';
// A city/country reference must not become an apparent street address at close zoom.
const pointVisible=(n,zoom)=>n.type==='episode'||n.location?.precision==='country'?zoom<7:zoom<11||n.location?.precision==='venue';
function stage(ep,center,zoom){
  const radius=Math.max(ep.angularSpan*.4,3),dx=wrap(ep.lon-center.lng)*Math.cos(center.lat*Math.PI/180),dy=ep.lat-center.lat;
  if(Math.hypot(dx,dy)>radius)return 'episodes';
  if(zoom>=sceneZoom(ep))return 'detail';
  return zoom>=Math.max(2.5,sceneZoom(ep)-1.2)?'scene':'episodes';
}
function project(map,n){
  const p=map.project([n.lon,n.lat]);
  // Public API round-trip distinguishes the front of the globe from its hidden side.
  const back=map.unproject(p),visible=Math.abs(wrap(back.lng-n.lon))<.01&&Math.abs(back.lat-n.lat)<.01;
  return {x:p.x,y:p.y,v:visible?1:-1};
}
function routeCoordinates(points){
  // Unwrap the dateline before passing a great circle to the tiled renderer.
  return points.reduce((out,p)=>{
    let lon=p.lon;const prev=out.at(-1);
    if(prev){while(lon-prev[0]>180)lon-=360;while(lon-prev[0]<-180)lon+=360;}
    out.push([lon,p.lat]);return out;
  },[]);
}
async function create(container,onDraw,onStatus){
  const [lib,response]=await Promise.all([
    import('https://unpkg.com/maplibre-gl@'+VERSION+'/dist/maplibre-gl.mjs'),
    fetch('map-style.json')
  ]);
  if(!response.ok)throw Error('Cartographic style unavailable');
  const style=await response.json();
  // Resolve the local z0 raster against the page, including GitHub Pages subpaths.
  style.sources['fog-night'].tiles=[new URL('assets/earth-night-mercator.jpg',location.href).href];
  const element=document.getElementById(container);
  const map=new lib.Map({container,style,center:[-20,25],zoom:overviewZoom(element.clientWidth,element.clientHeight),minZoom:-.5,maxZoom:18,maxPitch:0,dragRotate:false,touchZoomRotate:true,renderWorldCopies:false,attributionControl:false,canvasContextAttributes:{antialias:true}});
  map.touchZoomRotate.disableRotation();
  map.addControl(new lib.AttributionControl({compact:true}),'bottom-right');
  map.addControl(new lib.ScaleControl({maxWidth:100,unit:'metric'}),'bottom-left');
  map.on('render',onDraw);
  map.once('style.load',()=>map.jumpTo({center:[-20,25],zoom:overviewZoom(element.clientWidth,element.clientHeight)}));
  map.on('load',()=>{element.dataset.ready='true';onStatus('ready');onDraw()});
  map.on('error',()=>onStatus('error'));
  map.on('idle',()=>onStatus('ready'));
  map.getCanvas().setAttribute('aria-label','FOG map. Use arrow keys to move and plus or minus to zoom. Explore FOG lists all entries.');
  return map;
}
const api={VERSION,wrap,overviewZoom,sceneZoom,scaleName,pointVisible,stage,project,routeCoordinates,create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FogMap=api;
})(typeof window==='undefined'?globalThis:window);
