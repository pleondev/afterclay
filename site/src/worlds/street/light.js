// Street light, shared by facades, road, pavement, cars and rain.
// Everything is computed in one frame: u along the street, y up, h metres out from the building line.
export const HALF = 7.0, WALL = 10.4, BLOCK = 104, TALL = 34, LAMP = { gap: 26, y: 7.1, x: 6.0 };
const f = (x) => (+x).toFixed(3);
export const LIGHT = /* glsl */`
const float BL=${f(BLOCK)}, SH=${f(TALL)}, WX=${f(WALL)};
uniform sampler2D tStripR,tStripL; uniform float uD;
const vec3 LAMPC=vec3(1.,.66,.36);
// One luminaire: bright below, almost nothing sideways and up, like a real street head.
vec3 lamp(vec3 p,vec3 L0,vec3 n,vec3 v,float al,inout vec3 sp,float vis){ vec3 L=L0-p; float d2=dot(L,L)+.15; vec3 l=L/sqrt(d2); float cut=smoothstep(.10,.55,l.y)+.012; float nl=max(dot(n,l),0.); vec3 E=LAMPC*88.*cut/d2*nl*vis;
  vec3 h=normalize(l+v); float nh=max(dot(n,h),0.), a2=al*al*al*al, q=nh*nh*(a2-1.)+1.; sp+=E*min(a2/(3.1416*q*q),60.)*.25*(.04+.96*pow(1.-max(dot(h,v),0.),5.)); return E; }
vec3 lampsAt(vec3 p,vec3 n,vec3 v,float al,float ph,out vec3 sp){ sp=vec3(0.); vec3 E=vec3(0.); for(int s=0;s<2;s++){ float o=s==0?ph:13.-ph, h=s==0?WX-${f(LAMP.x)}:WX+${f(LAMP.x)}; float k=floor((p.x-o)/26.+.5); for(int j=-1;j<=1;j++) E+=lamp(p,vec3(o+(k+float(j))*26.,${f(LAMP.y)},h),n,v,al,sp,1.); } return E; }
vec3 toFrame(vec3 w){ return vec3(w.z-uD,w.y,WX-w.x); } vec3 dirFrame(vec3 d){ return vec3(d.z,d.y,-d.x); }
vec3 stripR(float u,float y,float lod){ return textureLod(tStripR,vec2(u/BL,y/SH),lod).rgb*step(y,SH)*step(0.,y); }
vec3 stripL(float u,float y,float lod){ return textureLod(tStripL,vec2(-u/BL,y/SH),lod).rgb*step(y,SH)*step(0.,y); }
vec3 nightSky(vec3 d){ return mix(vec3(.030,.030,.033),vec3(.006,.008,.012),smoothstep(0.,.6,d.y)); }
// What a ray sees in the street: lit facades, sky, lamp heads. World space.
vec3 streetRay(vec3 o,vec3 d,float lod){ float s=d.x>0.?1.:-1.; float t=(s*WX-o.x)/(abs(d.x)<1e-4?1e-4*s:d.x); vec3 p=o+d*t; float u=p.z-uD; float lo=lod+clamp(log2(1.+t*.05),0.,3.); float yy=abs(p.y);
  vec3 c=s>0.?stripR(u,yy,lo):stripL(u,yy,lo); float in_=1.-smoothstep(SH-6.,SH,yy); c=mix(nightSky(vec3(d.x,abs(d.y),d.z)),c,in_*step(.0005,c.r+c.g+c.b)); c*=exp(-t*.012); if(d.y<0.) c*=.10+.25*pow(1.+d.y,3.);
  float w=.00005+exp2(lod*2.)*.00007; for(int k=0;k<2;k++){ float x=k==0?${f(LAMP.x)}:-${f(LAMP.x)}, ph=k==0?13.:0.; float tz=(${f(LAMP.y)}-o.y)/max(d.y,.03); float z=o.z+d.z*tz; float b=floor((z-uD-ph)/26.+.5); for(int j=0;j<2;j++){ vec3 L=vec3(x,${f(LAMP.y)},uD+ph+(b+float(j)*sign(d.z))*26.)-o; float D=length(L); float a=1.-dot(L/D,d); c+=LAMPC*step(0.,d.y)*exp(-a/w)*min(9.,9.*.0006/w)*exp(-D*.012); } } return c; }
`;
