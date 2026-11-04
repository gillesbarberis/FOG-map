const test=require('node:test');
const assert=require('node:assert/strict');
const F=require('../atlas-map.js');
const M=require('../atlas-model.js');
const data=require('../atlas-data.json');

test('approximate geography cannot become a street pin',()=>{
  const city={type:'artist',location:{precision:'city'}};
  const country={type:'artist',location:{precision:'country'}};
  assert.equal(F.pointVisible(city,10),true);
  assert.equal(F.pointVisible(city,11),false);
  assert.equal(F.pointVisible(country,7),false);
  assert.equal(F.pointVisible({type:'episode'},7),false);
  assert.equal(F.pointVisible({type:'venue',location:{precision:'venue'}},18),true);
});

test('local scene zoom is country-specific and does not assign Berlin to France',()=>{
  for(const ep of data.episodes){
    const center={lng:ep.lon,lat:ep.lat};
    assert.equal(F.stage(ep,center,F.sceneZoom(ep)),'detail');
    assert.equal(F.stage(ep,center,1),'episodes');
  }
  const france=data.episodes.find(e=>e.id==='FOG_FRA');
  assert.equal(F.stage(france,{lng:13.405,lat:52.52},10),'episodes');
  assert.ok(F.sceneZoom(data.episodes.find(e=>e.id==='FOG_KOR'))>F.sceneZoom(data.episodes.find(e=>e.id==='FOG_CHN')));
});

test('great circles crossing the dateline never draw across the whole world',()=>{
  const coords=F.routeCoordinates(M.arc({lat:35,lon:170},{lat:42,lon:-160}));
  assert.deepEqual(coords[0],[170,35]);
  assert.ok(Math.abs(coords.at(-1)[0]-200)<1e-6);
  for(let i=1;i<coords.length;i++)assert.ok(Math.abs(coords[i][0]-coords[i-1][0])<180);
});

test('globe overlay rejects occluded coordinates and accepts wrapped longitude',()=>{
  const map={project:()=>({x:200,y:150}),unproject:()=>({lng:181,lat:20})};
  assert.equal(F.project(map,{lon:-179,lat:20}).v,1);
  assert.equal(F.project(map,{lon:1,lat:20}).v,-1);
});

test('street view has vector roads, attribution, and no approximate routes',()=>{
  const style=require('../map-style.json');
  assert.equal(style.projection.type,'globe');
  assert.equal(style.sources.openmaptiles.type,'vector');
  assert.ok(style.sources.openmaptiles.attribution.includes('openstreetmap.org/copyright'));
  assert.ok(style.layers.some(l=>l.id==='highway_name_other'));
  assert.equal(style.layers.find(l=>l.id==='fog-routes-core').maxzoom,11);
  assert.equal(F.scaleName(14),'STREETS');
});
