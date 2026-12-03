// Original illustrative bowl in local east/north metres. One schematic serves all venues.
export function drawStadium(C, entities, venue) {
  const anchor = C.Cartesian3.fromDegrees(venue.lon, venue.lat);
  const frame = C.Transforms.eastNorthUpToFixedFrame(anchor);
  const at = (x,y,z=0) => C.Matrix4.multiplyByPoint(frame, new C.Cartesian3(x,y,z), new C.Cartesian3());
  function rim(rx, ry, a, z=0) {
    const x=Math.cos(a), y=Math.sin(a);
    return at(rx*Math.sign(x)*Math.pow(Math.abs(x),.75),ry*Math.sign(y)*Math.pow(Math.abs(y),.75),z);
  }
  function oval(rx, ry) {
    return Array.from({length:72}, (_,i) => {
      const a = i * Math.PI / 36;
      return rim(rx,ry,a);
    });
  }
  function surface(points, color, height, base, holes=[]) {
    entities.add({polygon:{hierarchy:new C.PolygonHierarchy(points, holes.map(h => new C.PolygonHierarchy(h))),
      material:C.Color.fromCssColorString(color), height, extrudedHeight:base}});
  }
  function line(points, color, width=1) {
    entities.add({polyline:{positions:points,width,arcType:C.ArcType.NONE,material:C.Color.fromCssColorString(color)}});
  }
  // A local drafting grid distinguishes this cutaway from the globe imagery.
  if (venue.id!=='orchard-park-2026') {
  surface(oval(1500,1500),'#101e2b',0.15,0);
  for (let d=-600;d<=600;d+=50) {
    line([at(d,-600,0.4),at(d,600,0.4)],'#283d4c');
    line([at(-600,d,0.4),at(600,d,0.4)],'#283d4c');
  }
  }
  surface(oval(141,151), '#293e4b', 1, 0);
  const tiers=[[51,77,5],[63,87,11],[76,99,17],[88,109,23],[100,119,29]];
  for (const [i,[rx,ry,h]] of tiers.entries()) {
    surface(oval(rx,ry),i%2?'#63838b':'#779b9f',h,1,[oval(rx-13,ry-11)]);
    const edge=oval(rx,ry).map((_,j)=>rim(rx,ry,j*Math.PI/36,h+.2));
    line([...edge,edge[0]],'#c4d1c0');
  }
  surface(oval(105,124),'#d6ac64',31,2,[oval(99,118)]);
  // Aisles run radially down the seating bowl.
  for (let j=0;j<32;j++) {
    const angle=j*Math.PI/16;
    line(tiers.map(([x,y,h])=>rim(x,y,angle,h+.5)),'#263946',2);
  }
  const rectangle = (x,y) => [at(-x,-y),at(x,-y),at(x,y),at(-x,y)];
  surface(rectangle(25.2,55.7),'#eaf2e1',2,1);
  surface(rectangle(24.4,54.9),'#2c704f',2.15,2);
  for (const sign of [-1,1]) {
    const y=sign*50.3;
    surface([at(-24.3,y-4.4),at(24.3,y-4.4),at(24.3,y+4.4),at(-24.3,y+4.4)],'#1b4d43',2.25,2);
    const end=sign*54.9;
    line([at(0,end,2.4),at(0,end,5.4)],'#ffcd63',2);
    line([at(-2.82,end,10.8),at(-2.82,end,5.4),at(2.82,end,5.4),at(2.82,end,10.8)],'#ffcd63',2);
  }
  for (let yard=-50; yard<=50; yard+=10) {
    const y=yard*0.9144;
    line([at(-24.2,y,2.4),at(24.2,y,2.4)],'#edf5e9',1.3);
  }
}

