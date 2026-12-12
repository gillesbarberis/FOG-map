(async()=>{
'use strict';
const $=s=>document.querySelector(s),canvas=$('#map'),ctx=canvas.getContext('2d'),detail=$('#detail'),M=window.FogAtlas,FM=window.FogMap;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data;try{const r=await fetch('atlas-data.json?v=20261212');if(!r.ok)throw Error();data=await r.json()}catch{detail.textContent='The atlas could not be loaded. Reload to try again.';$('#loading').textContent='ATLAS UNAVAILABLE';return}
const G=M.create(data),N=G.nodes,E=G.edges,B=G.byId,located=M.located;
let W=0,H=0,dpr=1,zoom=0,map=null,selected=null,hovered=null,query='',filter='all',hits=[],scheduled=false,routeKey='';
const labelElements=new Map(),arcCache=new Map(),projections=new Map();
const center=()=>map?.getCenter()||{lng:-20,lat:25};
const project=n=>{if(!map)return {x:-100,y:-100,v:-1};if(!projections.has(n.id))projections.set(n.id,FM.project(map,n));return projections.get(n.id)};
const stage=ep=>FM.stage(ep,center(),zoom);
const move=options=>map?.easeTo({...options,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:700});
const relatedEpisodes=n=>G.episodeIds(n).map(id=>B[id]);
const match=n=>(filter==='all'||filter===n.type)&&(!query||[n.name,n.city,n.country,...(n.aliases||[]),...relatedEpisodes(n).map(e=>e.name+' '+e.country)].join(' ').toLowerCase().includes(query));
function requestDraw(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;draw()})}
function activeNetwork(){
  const nodeIds=new Set(),edgeIds=new Set();
  for(const id of new Set([selected,hovered].filter(Boolean))){const network=G.visualNetwork(id);network.nodeIds.forEach(n=>nodeIds.add(n));network.edgeIds.forEach(e=>edgeIds.add(e));}
  return {nodeIds,edgeIds};
}
function syncRoutes(active){
  if(!map?.getSource('fog-routes'))return 0;
  const edges=G.visualEdges.filter(e=>{
    const ambient=!active.nodeIds.size&&(e.source===data.hub?.id||e.target===data.hub?.id)&&[B[e.source],B[e.target]].some(n=>n.type==='episode');
    return (ambient||active.edgeIds.has(e.id))&&located(B[e.source])&&located(B[e.target]);
  });
  const key=edges.map(e=>e.id).join('|')+(active.nodeIds.size?'active':'ambient');
  if(key!==routeKey){
    routeKey=key;
    const features=edges.map(e=>{
      if(!arcCache.has(e.id))arcCache.set(e.id,FM.routeCoordinates(M.arc(B[e.source],B[e.target])));
      return {type:'Feature',properties:{opacity:active.nodeIds.size?.64:.32},geometry:{type:'LineString',coordinates:arcCache.get(e.id)}};
    });
    map.getSource('fog-routes').setData({type:'FeatureCollection',features});
  }
  return edges.length;
}
function visibleNodes(active,stages){
  return G.all.filter(n=>{
    if(!located(n)||!FM.pointVisible(n,zoom))return false;
    if(n.type==='hub'||n.id===selected)return true;
    if(n.type==='episode')return stages[n.id]!=='detail';
    if(active.nodeIds.has(n.id))return true;
    const role=G.role(n);
    if(role==='producer'&&n.appearances.length&&zoom>=4&&project(n).v>0)return true;
    return G.episodes.some(ep=>{
      if(stages[ep.id]==='episodes')return false;
      if([...ep.focusIds,...ep.guestIds].includes(n.id))return true;
      return stages[ep.id]==='detail'&&role==='producer'&&n.appearances.length&&n.country===ep.country;
    });
  }).map(n=>({n,p:project(n)})).filter(({p})=>p.v>.025&&p.x>8&&p.x<W-8&&p.y>45&&p.y<H-65);
}
function marker(n,p,active){
  const role=G.role(n),emphasis=n.id===selected||n.id===hovered,dim=active.nodeIds.size&&!active.nodeIds.has(n.id);
  const style={episode:{r:4.5,color:'#ffd17e',alpha:1,glow:16},focus:{r:4.8,color:n.type==='artist'?'#e0ecf8':'#ffd17e',alpha:1,glow:16},guest:{r:3.5,color:'#e0ecf8',alpha:.85,glow:10},producer:{r:2.5,color:'#d4e3f2',alpha:.58,glow:6}}[role];
  if(n.type==='hub'){style.r=6;style.glow=22}
  ctx.globalAlpha=dim?.24:emphasis?1:active.nodeIds.has(n.id)?Math.max(.8,style.alpha):style.alpha;ctx.fillStyle=style.color;ctx.shadowColor=style.color;ctx.shadowBlur=emphasis?20:style.glow;
  ctx.beginPath();ctx.arc(p.x,p.y,style.r+(emphasis?1.3:0),0,Math.PI*2);if(n.location?.status==='provided_unverified'){ctx.strokeStyle=style.color;ctx.setLineDash([2,2]);ctx.stroke();ctx.setLineDash([])}else ctx.fill();ctx.shadowBlur=0;
  if(role==='episode'||emphasis){ctx.strokeStyle=style.color;ctx.lineWidth=.8;ctx.beginPath();ctx.arc(p.x,p.y,style.r+5,0,Math.PI*2);ctx.stroke()}
  ctx.globalAlpha=1;hits.push({n,x:p.x,y:p.y});
}
function placeLabels(visible,active){
  const used=new Set(),frame=canvas.getBoundingClientRect();
  // Keep geography labels clear of the caption, search and navigation controls.
  const boxes=[...document.querySelectorAll('.atlas-caption,.map-context,.explore-wrap,.map-bottom,.zoom,.maplibregl-ctrl-bottom-left,.maplibregl-ctrl-bottom-right')].map(el=>el.getBoundingClientRect()).map(r=>({x:r.left-frame.left,y:r.top-frame.top,w:r.width,h:r.height}));
  const sorted=[...visible].sort((a,b)=>(b.n.id===selected)-(a.n.id===selected)||(b.n.type==='hub')-(a.n.type==='hub')||(b.n.type==='episode')-(a.n.type==='episode'));
  for(const {n,p} of sorted){
    const role=G.role(n),inScene=G.episodes.some(ep=>stage(ep)!=='episodes'&&[...ep.focusIds,...ep.guestIds].includes(n.id)),wanted=n.type==='hub'||role==='episode'||((role==='focus'||role==='guest')&&(inScene||active.nodeIds.has(n.id)))||(role==='producer'&&(active.nodeIds.has(n.id)||(zoom>=4&&p.v>0)||G.episodes.some(ep=>stage(ep)==='detail'&&n.country===ep.country)))||n.id===selected||n.id===hovered;
    if(!wanted)continue;
    let el=labelElements.get(n.id);
    if(!el){el=document.createElement('button');el.className='map-label '+role+(n.type==='artist'?' is-artist':'');el.dataset.node=n.id;el.setAttribute('aria-label',`Open ${n.name}${n.type==='episode'?' · '+n.country:''}`);el.innerHTML=`<span>${esc(n.name)}</span><small>${esc(n.type==='episode'?n.country:n.location?.precision==='country'?n.country:n.city)+(n.type==='episode'?'':n.location?.status==='provided_unverified'?' · to verify':' · approx.')}</small>`;$('#map-labels').append(el);labelElements.set(n.id,el)}
    el.hidden=false;el.classList.toggle('selected',n.id===selected);el.classList.toggle('lit',active.nodeIds.has(n.id));el.classList.toggle('dimmed',active.nodeIds.size>0&&!active.nodeIds.has(n.id));
    const w=el.offsetWidth,h=el.offsetHeight,offsets=[[15,-h/2],[-w-15,-h/2],[15,20],[-w-15,20],[15,-h-20],[-w-15,-h-20],[15,h+18],[-w-15,h+18],[15,-2*h-18],[-w-15,-2*h-18],[15,2*h+30],[-w-15,2*h+30]];
    let box;
    for(const [dx,dy] of offsets){const q={x:p.x+dx,y:p.y+dy,w,h};if(q.x<8||q.x+w>W-8||q.y<48||q.y+h>H-70)continue;if(boxes.some(b=>q.x<b.x+b.w+5&&q.x+w+5>b.x&&q.y<b.y+b.h+3&&q.y+h+3>b.y))continue;box=q;break}
    if(!box){if(n.type!=='episode'&&n.type!=='hub'&&n.id!==selected){el.hidden=true;continue}box={x:Math.max(8,Math.min(W-w-8,p.x+15)),y:Math.max(48,Math.min(H-h-70,p.y-h/2)),w,h}}
    boxes.push(box);el.style.transform=`translate(${Math.round(box.x)}px,${Math.round(box.y)}px)`;used.add(n.id);
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(box.x>p.x?box.x:box.x+box.w,box.y+box.h/2);ctx.strokeStyle='rgba(164,184,204,.32)';ctx.lineWidth=.6;ctx.stroke();
  }
  for(const [id,el] of labelElements)if(!used.has(id))el.hidden=true;
}
function draw(){
  if(!W||!H)return;zoom=map?.getZoom()??0;projections.clear();ctx.clearRect(0,0,W,H);hits=[];
  const active=activeNetwork(),stages=Object.fromEntries(G.episodes.map(e=>[e.id,stage(e)]));
  const arcCount=syncRoutes(active);
  const visible=visibleNodes(active,stages);visible.forEach(({n,p})=>marker(n,p,active));placeLabels(visible,active);
  const nearby=G.episodes.filter(e=>stages[e.id]!=='episodes').sort((a,b)=>Math.hypot(project(a).x-W/2,project(a).y-H/2)-Math.hypot(project(b).x-W/2,project(b).y-H/2))[0];
  const context=selected?(B[selected].type==='episode'?B[selected]:relatedEpisodes(B[selected])[0]):nearby;
  $('#map-level').textContent=FM.scaleName(zoom)+' / FOG';$('#map-precision').hidden=zoom<7;
  $('#episode-return').hidden=!context||zoom<3;if(context){$('#episode-return').dataset.node=context.id;$('#episode-return').textContent=`${context.name} · EPISODE ↗`}
  $('#coordinates').textContent=`LAT ${center().lat.toFixed(2)}°   LON ${FM.wrap(center().lng).toFixed(2)}°`;
  $('#zoom-value').textContent=FM.scaleName(zoom);canvas.dataset.zoom=zoom.toFixed(2);
  // Readable state on the rendered surface also supports regression checks.
  canvas.dataset.visibleProducers=visible.filter(({n})=>G.role(n)==='producer').map(({n})=>n.id).join('|');canvas.dataset.selected=selected||'';canvas.dataset.hovered=hovered||'';canvas.dataset.arcCount=String(arcCount);canvas.dataset.level=nearby?stages[nearby.id]:'episodes';
}
function size(){const r=canvas.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);map?.resize();ctx.setTransform(dpr,0,0,dpr,0,0);requestDraw()}new ResizeObserver(size).observe(canvas);
function row(n,subtitle){return `<button class="network-row" data-node="${esc(n.id)}"><i class="${n.type==='episode'?'ring':n.type==='artist'?'white':'gold'}"></i><span>${esc(n.name)}<small>${esc(subtitle||locationLabel(n))}</small></span><span class="arrow" aria-hidden="true">→</span></button>`}
let currentRecording=null,playerTimer=null;
function soundCloudURL(r,autoplay=false){
  const url=new URL(r.url);if(url.protocol!=='https:'||url.hostname!=='soundcloud.com')throw Error('Invalid recording URL');
  return 'https://w.soundcloud.com/player/?url='+encodeURIComponent(r.url)+'&color=%23ffc568&auto_play='+autoplay+'&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false';
}
function player(r){
  if(r.provider==='fog')return `<div class="recording"><div class="eyebrow">FOG SELECTION · ${r.track_count} TRACKS</div><h3>${esc(r.title)}</h3><a class="play-recording" href="${esc(r.url)}" target="_blank" rel="noopener" aria-label="Listen to ${esc(r.title)}"><span aria-hidden="true">▶</span><span>LISTEN & EXPLORE THE TRACKLIST</span><span class="arrow" aria-hidden="true">↗</span></a><small class="audio-source">Interactive cues, producer profiles & release details.</small></div>`;
  return `<div class="recording"><div class="eyebrow">${r.role==='guest'?'GUEST MIX':'FOG SELECTION'}</div><h3>${esc(r.title)}</h3><button class="play-recording" data-play="${esc(r.id)}" aria-label="Play ${esc(r.title)}"><span aria-hidden="true">▶</span><span>LISTEN ON SOUNDCLOUD</span><span class="arrow" aria-hidden="true">→</span></button><small class="audio-source">${sourceLink(r.url,'Open recording & tracklist')}</small></div>`;
}
function playRecording(id){
  const r=G.recordings[id];if(!r||r.provider==='fog')return;
  const dock=$('#listening-player');dock.hidden=false;dock.classList.remove('minimized');document.body.classList.add('listening');$('#minimize-player').textContent='−';$('#minimize-player').setAttribute('aria-expanded','true');
  $('#playing-title').textContent=r.title;$('#player-source').href=r.url;
  if(currentRecording!==id){currentRecording=id;clearTimeout(playerTimer);$('#player-status').hidden=false;$('#player-status').textContent='Loading SoundCloud…';const frame=document.createElement('iframe');frame.id='soundcloud-frame';frame.title='SoundCloud player: '+r.title;frame.height='166';frame.allow='autoplay';frame.onload=()=>{clearTimeout(playerTimer);$('#player-status').hidden=true};frame.src=soundCloudURL(r,true);$('#soundcloud-host').replaceChildren(frame);playerTimer=setTimeout(()=>{$('#player-status').textContent='SoundCloud is taking longer to load. Try another browser, or open the recording below.'},15000);}
}
$('#minimize-player').onclick=()=>{const min=$('#listening-player').classList.toggle('minimized');$('#minimize-player').textContent=min?'+':'−';$('#minimize-player').setAttribute('aria-expanded',String(!min))};
$('#close-player').onclick=()=>{clearTimeout(playerTimer);$('#soundcloud-host').replaceChildren();$('#listening-player').hidden=true;document.body.classList.remove('listening');currentRecording=null};
function players(ids){return [...new Set(ids)].map(id=>G.recordings[id]).filter(Boolean).map(player).join('')}
function sourceLink(url,label){try{const u=new URL(url);return u.protocol==='https:'?'<a target="_blank" rel="noopener" href="'+esc(u.href)+'">'+esc(label)+' ↗</a>':''}catch{return ''}}
function trackEvidence(n){return n.appearances.map(id=>{const r=G.recordings[id];if(!r)return '';const credits=(r.credits||[]).filter(c=>c.nodeId===n.id);return '<div class="proof"><strong>'+esc(r.title)+'</strong>'+credits.map(c=>'<p>#'+c.position+' · '+esc(c.printed)+(c.role==='remixer'?' · Remix credit':'')+'</p>').join('')+'<small>'+sourceLink(r.url,'Published tracklist')+'</small></div>'}).join('')}
function relationEvidence(e,n){const forward=e.source===n.id,other=B[forward?e.target:e.source];const verbs={released_on:['Released on','Release credit'],founder_of:['Founder of','Founded by'],member_of:['Member of','Member'],profile_on:['Profile on','Artist profile'],festival_context:['Festival context','Festival context']};return '<div class="proof">'+row(other,verbs[e.kind]?.[forward?0:1]||e.kind.replaceAll('_',' '))+'<small>'+esc(e.evidence||'')+' · '+esc((e.verification_status||'unreviewed').replaceAll('_',' '))+((e.sources||[]).length?' · '+e.sources.map((u,i)=>sourceLink(u,'Source '+(i+1))).join(' · '):' · Archive entry — source to verify')+'</small></div>'}
const discography='<section class="section"><h2>FOLLOW A RELEASE CREDIT</h2><h3>Things That Almost Exist · ST106</h3><p class="note">Secuencias Temporales released the record by Zuma Studio, the duo of Gilles Barberis and Lizard. Euroeffe features on “Slampan”; Arsène Martinet interprets “Dumvot” and “Flaw Chord”. These are catalogue credits, separate from the Mexico tracklist.</p>'+sourceLink('https://secuenciastemporales.bandcamp.com/album/zuma-studio-things-that-almost-exist-st106','Read the label credits')+'</section>';
const trail=[];
function overview(){
  detail.innerHTML=`<div class="eyebrow">FOG ATLAS / RADIO ARCHIVE</div><h2 class="panel-title">Follow the music.<br>Across borders.</h2><p class="intro">Choose an episode, listen to its recordings, then follow a credit to another episode. Country markers locate the editorial focus; artist markers describe reported bases.</p><div class="stats"><div><strong>${G.episodes.length}</strong><span>COUNTRIES</span></div><div><strong>${data.recordings.length}</strong><span>RECORDINGS</span></div></div><section class="section"><h2>PUBLISHED EPISODES · NEW ADDITION FIRST</h2>${G.episodes.map(e=>row(e,(e.added_at===data.updated_at?'New · ':'')+e.country+' · '+e.focusIds.map(id=>B[id].name).join(' / '))).join('')}</section><p class="note">Hover to trace connections. Click to keep them lit. Zoom closer to reveal the local scene.</p><button class="network-row" id="pending"><span>Explore all producers<small>Across every FOG tracklist</small></span><span class="arrow">→</span></button>`;
  $('#pending').onclick=()=>{filter='artist';$('#type').value=filter;query='';$('#search').value='';openSearch();results()};
}
function locationLabel(n){return n.location?.display_label||n.city+(n.country&&n.city!==n.country?' · '+n.country:'')}
function choose(n,focus=true,remember=true){
  if(remember&&selected&&selected!==n.id)trail.push({id:selected,center:[center().lng,center().lat],zoom,scroll:$('#panel').scrollTop});
  selected=n.id;hovered=null;
  if(focus&&located(n))move({center:[n.lon,n.lat],zoom:n.type==='episode'?Math.min(3.4,zoom):Math.min(zoom,10)});
  // An unlocated artist keeps the current view; an episode is never a substitute base.
  const close='<button class="back" id="close-detail" aria-label="Close details"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m2 2 12 12M14 2 2 14"/></svg></button>';
  if(n.type==='hub'){
    detail.innerHTML=`${close}<div class="eyebrow">FOG / BOLOGNA</div><h2 class="panel-title">FOG</h2><div class="location">Bologna · Italy</div><p class="intro">The radio archive of Effe and Gilles. From Bologna, FOG connects every episode, artist, label, collective and festival in this atlas.</p><section class="section"><h2>EXPLORE THE EPISODES</h2>${G.episodes.map(ep=>row(ep,ep.country)).join('')}</section><section class="section"><h2>LISTEN</h2>${players(data.recordings.map(r=>r.id))}</section>`;
  }else if(n.type==='episode'){
    const members=N.filter(p=>p.appearances.some(id=>n.recordingIds.includes(id))),pending=members.filter(p=>!located(p));
    detail.innerHTML=`${close}<div class="eyebrow">FOG / COUNTRY EPISODE</div><h2 class="panel-title">${esc(n.name)}</h2><p class="episode-country">${esc(n.country)}</p><p class="intro">${esc(n.focusIds.map(id=>B[id].name).join(' / '))}</p><button class="scene-button" data-scene="${esc(n.id)}">EXPLORE THE LOCAL SCENE +</button><section class="section"><h2>LISTEN / ${n.recordingIds.length} ${n.recordingIds.length===1?'RECORDING':'RECORDINGS'}</h2>${players(n.recordingIds)}</section><section class="section"><h2>FOCUS & GUEST</h2>${[...new Set([...n.focusIds,...n.guestIds])].map(id=>row(B[id],n.guestIds.includes(id)?'Guest mix'+(n.focusIds.includes(id)?' / episode focus':''):'Episode focus')).join('')}</section><section class="section"><h2>PRODUCERS IN THESE RECORDINGS <span class="muted">/ ${members.length}</span></h2><p class="note">Connections follow the tracklists, wherever each artist is based.${pending.length?' '+pending.length+' locations are still being researched.':''}</p>${members.map(p=>row(p,located(p)?locationLabel(p):'Location to verify')).join('')}</section>`;
  }else{
    const eps=relatedEpisodes(n),relationships=E.filter(e=>e.kind!=='appears_in'&&e.kind!=='episode_focus'&&e.kind!=='guest_mix'&&(e.source===n.id||e.target===n.id));
    detail.innerHTML=`${close}<h2 class="panel-title">${esc(n.name)}</h2><div class="eyebrow">${n.type==='artist'?'ARTIST / PRODUCER':n.type.toUpperCase()}</div><div class="location"><svg viewBox="0 0 16 20" fill="none" aria-hidden="true"><path d="M8 18S2 11 2 7a6 6 0 1 1 12 0c0 4-6 11-6 11Z"/><circle cx="8" cy="7" r="2"/></svg><span>${esc(located(n)?locationLabel(n):'Location to verify')}</span></div><section class="section"><h2>CONNECTED TO</h2>${relationships.filter(e=>e.kind!=='part_of_fog').map(e=>relationEvidence(e,n)).join('')||'<p class="note">More connections will be added as the archive is researched.</p>'}</section><section class="section"><h2>FOG EPISODES</h2>${eps.map(ep=>row(ep,ep.country)).join('')||'<p class="note">Episode links are being researched.</p>'}${players(G.recordingIds(n))}</section>`;
  }
  if(located(n)&&n.type!=='episode'){if(n.location?.status==='provided_unverified')detail.insertAdjacentHTML('afterbegin','<p class="note location-unverified">Location supplied in the archive · still to verify.</p>');const country=n.location?.precision==='country';detail.querySelector('.location').insertAdjacentHTML('afterend','<button class="scene-button place-button" data-place="'+esc(n.id)+'">'+(country?'EXPLORE THE COUNTRY':'EXPLORE THE CITY')+' ↗</button><p class="note">Approximate '+(country?'country':'city')+' reference, not a street address.</p>')}
  if(n.links?.length)detail.insertAdjacentHTML('beforeend','<section class="section"><h2>ARTIST & ORGANISATION LINKS</h2>'+n.links.map(l=>sourceLink(l.url,l.label)).join(' · ')+'</section>');
  if(n.id==='st'||n.id==='FOG_MEX')detail.insertAdjacentHTML('beforeend',discography);
  if(n.type==='artist'){const ev=trackEvidence(n);if(ev)detail.insertAdjacentHTML('beforeend','<section class="section"><h2>WHY THIS ARTIST APPEARS</h2>'+ev+'</section>');if(n.location)detail.insertAdjacentHTML('beforeend','<section class="section"><h2>LOCATION EVIDENCE</h2><p class="note">'+esc(n.location.precision)+' · '+esc(n.location.status.replaceAll('_',' '))+'</p>'+(n.location.sources||[]).map(u=>sourceLink(u,'Location source')).join(' · ')+'</section>')}
  if(trail.length){const prev=trail.at(-1);detail.insertAdjacentHTML('afterbegin','<button class="trail-back" id="trail-back">← '+esc(B[prev.id].name)+'</button>');$('#trail-back').onclick=()=>{trail.pop();choose(B[prev.id],false,false);move({center:prev.center,zoom:prev.zoom});$('#panel').scrollTop=prev.scroll;requestDraw()}}
  $('#close-detail').onclick=()=>{trail.length=0;selected=null;hovered=null;overview();requestDraw()};$('#panel').scrollTop=0;closeSearch();requestDraw();
  if(focus&&innerWidth<=760)$('#panel').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
}
function scene(ep){move({center:[ep.lon,ep.lat],zoom:FM.sceneZoom(ep)});hovered=null;requestDraw();if(innerWidth<=760)$('#atlas').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
function delegatedClick(e){const place=e.target.closest('[data-place]');if(place){const n=B[place.dataset.place];if(located(n)){move({center:[n.lon,n.lat],zoom:n.location?.precision==='country'?5:10});if(innerWidth<=760)$('#atlas').scrollIntoView({behavior:'smooth'});}return}const play=e.target.closest('[data-play]');if(play){playRecording(play.dataset.play);return}const b=e.target.closest('[data-node]');if(b&&B[b.dataset.node])choose(B[b.dataset.node]);const s=e.target.closest('[data-scene]');if(s)scene(B[s.dataset.scene])}
detail.addEventListener('click',delegatedClick);$('#episode-return').addEventListener('click',delegatedClick);
const layer=$('#map-labels');layer.addEventListener('click',delegatedClick);
layer.addEventListener('pointerover',e=>{const b=e.target.closest('[data-node]');if(b){hovered=b.dataset.node;requestDraw()}});
layer.addEventListener('pointerout',e=>{const b=e.target.closest('[data-node]');if(b&&!b.contains(e.relatedTarget)){hovered=null;requestDraw()}});
layer.addEventListener('focusin',e=>{const b=e.target.closest('[data-node]');if(b){hovered=b.dataset.node;requestDraw()}});
layer.addEventListener('focusout',()=>{hovered=null;requestDraw()});
function results(){const rows=G.all.filter(match);$('#count').textContent=`${rows.length} ${rows.length===1?'result':'results'}`;$('#results').innerHTML=rows.map(n=>`<button class="result" data-node="${esc(n.id)}">${esc(n.name)}<small>${esc(n.type==='episode'?n.country+' · '+n.recordingIds.length+' recordings':located(n)?locationLabel(n):relatedEpisodes(n).map(e=>e.name).join(' / ')+' · location to verify')}</small></button>`).join('')||'<p class="note">No results. Try another name.</p>'}
$('#results').addEventListener('click',delegatedClick);
function openSearch(){$('#explorer').hidden=false;$('#explore').setAttribute('aria-expanded','true');$('#search').focus()}
function closeSearch(){$('#explorer').hidden=true;$('#explore').setAttribute('aria-expanded','false')}
$('#explore').onclick=()=>$('#explorer').hidden?openSearch():closeSearch();$('#close-search').onclick=()=>{closeSearch();$('#explore').focus()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#explorer').hidden){closeSearch();$('#explore').focus()}});
$('#search').oninput=e=>{query=e.target.value.trim().toLowerCase();results()};$('#type').onchange=e=>{filter=e.target.value;results()};
function reset(){trail.length=0;move({center:[-20,25],zoom:FM.overviewZoom(W,H)});selected=null;hovered=null;query='';filter='all';$('#search').value='';$('#type').value='all';overview();results();requestDraw()}
$('#reset').onclick=reset;$('#west').onclick=()=>move({center:[center().lng-25,center().lat]});$('#east').onclick=()=>move({center:[center().lng+25,center().lat]});$('#plus').onclick=()=>move({zoom:Math.min(18,zoom+1)});$('#minus').onclick=()=>move({zoom:Math.max(-.5,zoom-1)});
function hitAt(x,y){return hits.filter(o=>Math.hypot(o.x-x,o.y-y)<16).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]}
$('#archive-totals').textContent=G.episodes.length+' EPISODES / '+data.recordings.length+' RECORDINGS';$('#total').textContent=String(G.episodes.length);overview();results();size();
try{
  map=await FM.create('cartography',requestDraw,state=>{
    $('#loading').hidden=state==='ready';
    if(state==='error')$('#loading').textContent='Some map detail could not load. The archive remains available.';
  });
  map.on('mousemove',e=>{if(map.isMoving())return;const hit=hitAt(e.point.x,e.point.y),next=hit?.n.id||null;if(next!==hovered){hovered=next;requestDraw()}map.getCanvas().style.cursor=hit?'pointer':''});
  map.on('mouseout',()=>{hovered=null;requestDraw()});
  map.on('movestart',()=>{hovered=null;requestDraw()});
  map.on('click',e=>{const hit=hitAt(e.point.x,e.point.y);if(hit)choose(hit.n)});
  size();
}catch{$('#loading').hidden=false;$('#loading').textContent='Map unavailable · use Explore FOG or the episode list.';}
})();
