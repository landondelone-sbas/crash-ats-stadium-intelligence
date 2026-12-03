// Footprints are estimates traced against the 150px reference thumbnails.
// cx,cy are image pixels; radii run across and along field; bearing clockwise from north.
const shapes = {
 ari:[75,75,20,24,-34],atl:[72,75,25,25,0],bal:[75,75,18,22,-70],car:[74,75,17,22,-38],
 chi:[74,75,16,24,-9],cin:[74,75,16,22,-40],cle:[76,76,17,23,56],dal:[96,66,21,28,68],
 den:[75,74,19,23,0],det:[75,72,23,27,64],gb:[74,75,18,24,0],hou:[74,74,17,24,0],
 ind:[75,73,22,26,26],inglewood:[80,78,22,32,-22],jax:[74,75,17,23,17],kc:[74,75,16,22,-44],
 lv:[74,75,20,23,0],meadowlands:[76,75,20,24,-14],mia:[75,75,20,24,-58],min:[75,75,18,27,-50],
 ne:[75,74,17,23,-16],no:[76,76,20,20,0],'orchard-park-2026':[75,76,19,23,-15],
 phi:[75,76,17,23,-9],pit:[75,75,16,23,-28],sea:[75,71,17,24,0],sf:[78,74,17,24,-30],
 tb:[75,75,17,22,0],ten:[75,75,17,23,-25],was:[75,75,20,24,-65]
};
export const aerialCatalog = await (await fetch('./data/aerials/index.json')).json();
export function mountSite(C,scene,venue) {
  const shot=aerialCatalog[venue.id];
  if (!shot) return null;
  const [cx,cy,rx,ry,bearing]=shapes[venue.id];
  const [west,south,east,north]=shot.box;
  const a=bearing*Math.PI/180;
  const count=160,positions=[],uv=[],indices=[];
  const roof=venue.roof!=='Open air';
  for(let j=0;j<=count;j++) for(let i=0;i<=count;i++) {
    const u=i/count,v=j/count,x=u*150-cx,y=v*150-(150-cy);
    const side=(x*Math.cos(a)-y*Math.sin(a))/rx;
    const along=(x*Math.sin(a)+y*Math.cos(a))/ry;
    let radius=Math.pow(Math.abs(side)**2.6+Math.abs(along)**2.6,1/2.6);
    if(venue.id==='inglewood') radius=Math.hypot(side/(1-.25*Math.max(0,-along)),along);
    const wall=Math.max(0,Math.min(1,(1.02-radius)*7));
    let height=wall*(roof ? 36+16*(1-Math.min(1,radius)**2) : 34*Math.max(0,Math.min(1,(radius-.37)*2.6)));
    if(venue.id==='orchard-park-2026') height=0; // Construction-era ground under separate model.
    const p=C.Cartesian3.fromDegrees(west+(east-west)*u,south+(north-south)*v,1+height);
    positions.push(p.x,p.y,p.z);uv.push(u,v);
    if(i<count && j<count){const k=j*(count+1)+i;indices.push(k,k+1,k+count+1,k+1,k+count+2,k+count+1);}
  }
  const attr=(values,type,n)=>new C.GeometryAttribute({componentDatatype:type,componentsPerAttribute:n,values});
  const mesh=new C.Geometry({attributes:{position:attr(new Float64Array(positions),C.ComponentDatatype.DOUBLE,3),
    st:attr(new Float32Array(uv),C.ComponentDatatype.FLOAT,2)},indices:new Uint16Array(indices),
    primitiveType:C.PrimitiveType.TRIANGLES,boundingSphere:C.BoundingSphere.fromVertices(positions)});
  return scene.primitives.add(new C.Primitive({geometryInstances:new C.GeometryInstance({geometry:C.GeometryPipeline.computeNormal(mesh)}),
    appearance:new C.MaterialAppearance({flat:true,translucent:false,materialSupport:C.MaterialAppearance.MaterialSupport.TEXTURED,
      material:C.Material.fromType('Image',{image:'./data/aerials/'+venue.id+'.jpg'})}),
    asynchronous:false}));
}
