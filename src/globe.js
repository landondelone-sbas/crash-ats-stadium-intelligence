import {createViewer} from './upstream/viewer.js';
import {initialBearingDeg, destinationPoint, wrapLon} from './upstream/geoDistance.js';
import {mountSite,aerialCatalog} from './aerial.js';
import {drawStadium} from './stadium.js';
import {venues, tenancies} from '../data/league.js';

export async function mountGlobe(container, credits, status, onFail) {
  const C = window.Cesium;
  const viewer = createViewer(C, container, credits);
  viewer.scene.renderError.addEventListener((_scene,error) => onFail(error));
  const camera = viewer.camera;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const amber = C.Color.fromCssColorString('#ffbd4e');
  const cyan = C.Color.fromCssColorString('#8ef0eb');
  const imagery = await C.TileMapServiceImageryProvider.fromUrl('./cesium/Assets/Textures/NaturalEarthII/');
  const layer = viewer.imageryLayers.addImageryProvider(imagery);
  layer.saturation = 0.62;
  layer.brightness = 0.78;
  viewer.scene.globe.baseColor = C.Color.fromCssColorString('#334754');
  viewer.scene.globe.showGroundAtmosphere = false;
  const coord = (v,h=0) => C.Cartesian3.fromDegrees(v.lon,v.lat,h);
  const boundaries = await (await fetch('./data/boundaries.json')).json();
  for (const line of boundaries) viewer.entities.add({polyline:{
    positions:C.Cartesian3.fromDegreesArray(line.flat()), width:1, material:C.Color.WHITE.withAlpha(.25)
  }});
  const pins = new C.CustomDataSource('Home venues');
  const trip = new C.CustomDataSource('Selected game');
  await viewer.dataSources.add(pins);
  await viewer.dataSources.add(trip);
  let controller;
  let selection;
  let siteMesh;
  let surroundingsLayer;
  const surroundings=await (await fetch('./data/surroundings/index.json')).json();
  const closeLabel=()=>aerialCatalog[selection?.venue.id]?'Stadium aerial':'Stadium schematic';
  let markerDate;
  let markerSites;
  let routePoints;
  function stop() {
    viewer.scene.screenSpaceCameraController.enableInputs=true;
    controller?.abort();
    camera.cancelFlight();
    camera.lookAtTransform(C.Matrix4.IDENTITY);
  }
  function setStatus(name) {
    status.textContent = name;
    const phase=/globe|league/i.test(name)?'globe':/travel|route/i.test(name)?'route':/stadium|neighborhood|aerial|schematic/i.test(name)?'stadium':'';
    container.closest('.map-panel').dataset.flightPhase=phase;
  }
  function freeCamera() { if (controller && !controller.signal.aborted) {stop(); setStatus('Free camera');} }
  let pointerStart;
  container.addEventListener('pointerdown', event => {
    pointerStart={x:event.clientX,y:event.clientY};
  });
  container.addEventListener('pointermove', event => {
    if(pointerStart && event.buttons && Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)>8) {
      freeCamera();
      pointerStart=null;
    }
  });
  container.addEventListener('pointerup',()=>{pointerStart=null;});
  container.addEventListener('pointercancel',()=>{pointerStart=null;});
  container.addEventListener('wheel', event=>{
    if(event.ctrlKey || event.shiftKey) freeCamera();
  },{passive:true});
  function markers(date) {
    if (date === markerDate) return;
    markerDate = date;
    markerSites = new Set(tenancies.filter(t => t.from <= date && date < t.until).map(t => t.venue));
    pins.entities.removeAll();
    for (const v of venues.filter(v => markerSites.has(v.id))) {
      pins.entities.add({id:v.id, position:coord(v, 600), point:{pixelSize:5,color:C.Color.WHITE.withAlpha(.8),
        outlineWidth:1,outlineColor:C.Color.BLACK,distanceDisplayCondition:new C.DistanceDisplayCondition(4000,3e7)}});
    }
  }
  function tag(v, label, color) {
    trip.entities.add({position:coord(v,100),point:{color, pixelSize:10, outlineColor:C.Color.BLACK,outlineWidth:2,
      distanceDisplayCondition:new C.DistanceDisplayCondition(4000,4e7)},
      label:{text:label, font:'bold 14px sans-serif', fillColor:color, showBackground:true,
        backgroundColor:C.Color.fromCssColorString('#0d1724').withAlpha(.9), pixelOffset:new C.Cartesian2(0,-21),
        distanceDisplayCondition:new C.DistanceDisplayCondition(4000,3e7)}});
  }
  function overview() {
    stop();
    const sphere = C.BoundingSphere.fromPoints(routePoints?.length ? routePoints : [C.Cartesian3.fromDegrees(-98,39)]);
    camera.flyToBoundingSphere(sphere, {duration:reduced.matches ? 0 : 1.4,
      offset:new C.HeadingPitchRange(0,-Math.PI/2,Math.max(1500000,sphere.radius*3.8))});
    setStatus(selection ? 'Travel overview' : 'League overview');
  }
  function world() {
    stop();
    const v=selection?.venue || {lon:-98,lat:39};
    camera.flyTo({destination:coord(v,18200000),duration:reduced.matches ? 0 : 1.9});
    setStatus('League globe');
  }
  async function orbit() {
    if (!selection) return;
    stop();
    controller=new AbortController();
    const {signal}=controller;
    const target=coord(selection.venue);
    setStatus('Stadium approach');
    await fly(new C.BoundingSphere(target,135),.55,-.77,690,1.7);
    if (signal.aborted) return;
    if (reduced.matches) { setStatus(closeLabel()); return; }
    setStatus('Orbiting '+(aerialCatalog[selection.venue.id]?'stadium aerial':'stadium schematic'));
    const start=performance.now();
    function frame(now) {
      if (signal.aborted) return;
      const fraction=Math.min((now-start)/18000,1);
      camera.lookAt(target,new C.HeadingPitchRange(.55+fraction*Math.PI*2,-.77,690));
      if (fraction<1) requestAnimationFrame(frame);
      else {camera.lookAtTransform(C.Matrix4.IDENTITY);setStatus(closeLabel());}
    }
    requestAnimationFrame(frame);
  }
  function fly(sphere, heading, pitch, range, seconds) {
    return new Promise(resolve => camera.flyToBoundingSphere(sphere, {
      duration:reduced.matches ? 0 : seconds, easingFunction:C.EasingFunction.CUBIC_IN_OUT,
      offset:new C.HeadingPitchRange(heading,pitch,range), complete:resolve, cancel:resolve
    }));
  }
  function animateDot(dot, points, signal) {
    return new Promise(resolve => {
      const start = performance.now();
      function frame(now) {
        if (signal.aborted) return resolve();
        if (!points.length) return resolve();
        const t = Math.max(0,Math.min((now-start)/2800,1)) * (points.length-1);
        const i=Math.floor(t);
        dot.position=C.Cartesian3.lerp(points[i],points[Math.min(i+1,points.length-1)], t-i, new C.Cartesian3());
        if (t < points.length-1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }
  async function show(brief) {
    stop();
    selection=brief;
    controller=new AbortController();
    const signal=controller.signal;
    viewer.scene.screenSpaceCameraController.enableInputs=false;
    trip.entities.removeAll();
    if(surroundingsLayer) viewer.imageryLayers.remove(surroundingsLayer,true);
    surroundingsLayer=null;
    if(siteMesh) viewer.scene.primitives.remove(siteMesh);
    siteMesh=null;
    routePoints=[];
    markers(brief?.game.date || '2027-01-01');
    if (!brief) {
      viewer.scene.screenSpaceCameraController.enableInputs=true;
      setStatus('League overview');
      camera.flyTo({destination:C.Cartesian3.fromDegrees(-98,39,7800000),duration:reduced.matches?0:1});
      return;
    }
    const {origin,venue,game,km}=brief;
    const bearing=initialBearingDeg(origin.lat,origin.lon,venue.lat,venue.lon);
    for (let i=0;i<=160;i++) {
      const f=i/160;
      const point=destinationPoint(origin.lat,origin.lon,bearing,f*km*1000);
      point.lon=wrapLon(point.lon);
      routePoints.push(coord(point, 30+Math.sin(Math.PI*f)*Math.min(km*105,1000000)));
    }
    const shared=origin.id===venue.id;
    tag(venue, shared ? game.away+' / '+game.home : venue.city.split(',')[0],amber);
    let dot;
    if (!shared) {
      tag(origin,game.away,cyan);
      trip.entities.add({polyline:{positions:routePoints,arcType:C.ArcType.NONE,width:4,
        show:new C.CallbackProperty(()=>camera.positionCartographic.height>4500,false),
        material:new C.PolylineGlowMaterialProperty({color:amber,glowPower:.28})}});
      dot=trip.entities.add({position:routePoints[0],point:{color:C.Color.WHITE,pixelSize:11,outlineWidth:3,outlineColor:amber}});
    }
    if(surroundings[venue.id]){
      const provider=await C.SingleTileImageryProvider.fromUrl('./data/surroundings/'+venue.id+'.jpg',{
        rectangle:C.Rectangle.fromDegrees(...surroundings[venue.id].box)
      });
      if(signal.aborted)return;
      surroundingsLayer=viewer.imageryLayers.addImageryProvider(provider);
    }
    siteMesh=mountSite(C,viewer.scene,venue);
    if(!siteMesh || venue.id==='orchard-park-2026') drawStadium(C,trip.entities,venue);
    if (!reduced.matches && !shared) {
      setStatus('Globe approach');
      await fly(new C.BoundingSphere(coord(origin),1000),0,-Math.PI/2,18000000,1.5);
      if (signal.aborted) return;
      setStatus('Framing travel route');
      const sphere=C.BoundingSphere.fromPoints(routePoints);
      await fly(sphere,0,-1.47,Math.max(200000,sphere.radius*3.8),1.8);
      if (signal.aborted) return;
      setStatus('Animating travel');
      await animateDot(dot,routePoints,signal);
      if (signal.aborted) return;
    }
    if (dot) dot.show=false;
    if(!reduced.matches && surroundings[venue.id]){
      setStatus('Neighborhood approach');
      const approachHeading=venue.id==='inglewood' ? 0 : C.Math.toRadians(bearing);
      await fly(new C.BoundingSphere(coord(venue),135),approachHeading,C.Math.toRadians(-78),2250,3);
      if(signal.aborted)return;
      setStatus('Stadium approach');
      await fly(new C.BoundingSphere(coord(venue),135),approachHeading,C.Math.toRadians(-49),690,4);
      if(signal.aborted)return;
      await new Promise(resolve=>{
        const start=performance.now();
        setStatus('Scenic stadium orbit');
        function frame(now){
          if(signal.aborted){resolve();return;}
          const t=Math.min((now-start)/9000,1);
          const smooth=t*t*(3-2*t);
          camera.lookAt(coord(venue),new C.HeadingPitchRange(approachHeading+smooth*Math.PI*.8,C.Math.toRadians(-49),690));
          if(t<1)requestAnimationFrame(frame);
          else{camera.lookAtTransform(C.Matrix4.IDENTITY);resolve();}
        }
        requestAnimationFrame(frame);
      });
    }else{
      setStatus('Stadium approach');
      await fly(new C.BoundingSphere(coord(venue),135),C.Math.toRadians(32),C.Math.toRadians(-49),690,3.3);
    }
    if (!signal.aborted) {
      viewer.scene.screenSpaceCameraController.enableInputs=true;
      setStatus(closeLabel());
    }
  }
  camera.setView({destination:C.Cartesian3.fromDegrees(-101,35,13600000)});
  function focusVenue(venue){
    stop();
    setStatus('Stadium location');
    camera.flyToBoundingSphere(new C.BoundingSphere(coord(venue),135),{duration:reduced.matches?0:1.4,
      offset:new C.HeadingPitchRange(0,C.Math.toRadians(-55),7000)});
  }
  return {show,overview,world,orbit,focusVenue,resize:()=>viewer.resize()};
}
