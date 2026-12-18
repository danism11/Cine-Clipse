import { DoubleSide, ShaderMaterial } from 'three';

// Colour values are display-referred throughout these passes. The alpha channel
// holds distance to the lens for the final focus pass.
const vertexShader = `
varying vec3 world, nrm;
varying vec2 st;
varying float seatId; varying float eye;
void main(){
  vec4 p=vec4(position,1.);
  vec3 n=normal; seatId=0.;
  #ifdef USE_INSTANCING
    seatId=mod(float(gl_InstanceID),23.); p=instanceMatrix*p;
    n=mat3(instanceMatrix)*n;
  #endif
  world=p.xyz;
  nrm=n;
  st=uv;
  vec4 view=viewMatrix*p;
  eye=-view.z;
  gl_Position=projectionMatrix*view;
}`;

const header = `
varying vec3 world, nrm;
varying vec2 st;
varying float eye;
uniform sampler2D first,second,labels; varying float seatId;
uniform float ratioA,ratioB,fade,flash,phase,house;
uniform vec3 spill;
const vec3 gold=vec3(1.,.51,.19);
float grain(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float sat(float v){return clamp(v,0.,1.);}
vec2 fitFrame(vec2 uv,float aspect){
  float k=aspect/2.23;
  return (uv-.5)*vec2(min(1.,1./k),min(1.,k))+.5;
}
vec3 film(vec2 uv, float bias){
  vec3 a=texture2D(first,fitFrame(uv,ratioA),bias).rgb;
  vec3 b=texture2D(second,fitFrame(uv,ratioB),bias).rgb;
  return mix(a,b,fade);
}

// GGX distribution with Schlick Fresnel and Smith masking for the brass details.
float specular(vec3 n,vec3 v,vec3 l,float roughness,float f0){
  vec3 h=normalize(v+l);
  float nh=max(dot(n,h),0.), nv=max(dot(n,v),.001), nl=max(dot(n,l),0.);
  float a=roughness*roughness;
  float d=nh*nh*(a*a-1.)+1.;
  float k=(roughness+1.)*(roughness+1.)*.125;
  float f=f0+(1.-f0)*pow(1.-sat(dot(v,h)),5.);
  return min(1.,a*a*f*nl/(12.566*d*d*mix(nv,1.,k)*mix(nl,1.,k)));
}
// Integrate narrow brass and light strips across the pixel footprint.
float line(float y,float width){
  float footprint=max(.001,fwidth(y));
  return sat((y+width)/footprint+.5)-sat((y-width)/footprint+.5);
}
void main(){
  vec3 p=world;
  vec3 v=normalize(cameraPosition-p);
  vec3 n=normalize(nrm);
  if(dot(n,v)<0.)n=-n;
  vec3 l=normalize(vec3(p.x*.4,7.,.3)-p);
  float noise=grain(gl_FragCoord.xy)-.5;
  float stair=abs(abs(p.x)-4.84);
  float aisle=exp(-1.5*abs(stair-.71));
  vec3 c=vec3(0.);
`;
const finishes = {
  thread: `
    c=vec3(.132,.009,.017)+spill*.045+gold*aisle*.035;
    c+=vec3(.28,.11,.08)*sat(dot(n,l));
  `,
  number: `
    vec2 grid=vec2(mod(seatId,6.),floor(seatId/6.));
    vec4 mark=texture2D(labels,(grid+st)/vec2(6.,4.));
    c=mix(vec3(.107,.011,.021),mark.rgb*(.43+.23*aisle),mark.a);
  `,
  screen: `
    vec3 picture=film(st,0.);
    float edge=length((st-.5)*vec2(.98,1.));
    float glow=1.045-.3*edge*edge;
    c=picture*glow+spill*.026+noise*.015;
    c*=1.-.33*house;
    c+=spill*flash*.25;
  `,
  black: `c=vec3(.023,.018,.02)+spill*.021;`,
  trim: `
    float t=st.y-.5;
    c=vec3(.024,.018,.02)+gold*(.2*line(t,.14)+.73*line(t,.05)+.12*exp(-abs(t)*7.));
  `,
  riser: `
    float t=st.y-.325;
    float intensity=.64+.18*cos(p.x*.43);
    c=vec3(.027,.016,.018)+gold*(.17*line(t+.21,.06)+intensity*line(t,.055)+.2*exp(-10.*abs(t)));
    c+=spill*.047;
  `,
  led: `c=vec3(1.,.64,.29)*(.84+.08*noise);`,
  lamp: `c=vec3(1.,.81,.49);`,
  metal: `
    vec3 r=reflect(-v,n);
    float h=pow(max(0.,r.y),4.);
    c=gold*(.15+.28*h+.20*abs(r.x)+.08*noise)+spill*.18;
    c+=vec3(.96,.75,.49)*specular(n,v,l,.31,.68);
  `,
  stage: `
    vec3 r=reflect(-v,n);
    vec3 projected=p+r*(-p.z/min(-.1,r.z));
    vec2 uv=vec2(projected.x/22.+.5,(projected.y-2.1)/9.85);
    uv.y+=noise*.044;
    vec3 reflection=film(clamp(uv,.012,.988),4.);
    c=vec3(.021,.017,.025)+reflection*.68*smoothstep(0.,.12,min(1.-uv.x,uv.x))+noise*.03;
    c+=gold*.09*pow(abs(sin(p.z*8.)),32.);
  `,
  carpet: `
    float tread=exp(-6.*abs(st.t-.11));
    c=vec3(.063,.023,.032)*(.7+noise*.49+max(n.y,0.)*.2);
    c+=gold*(.37*aisle+.09)*tread*step(stair,1.1);
    c+=spill*.055;
  `,
  panel: `
    float slat=fract(st.x*14.);
    float edge=exp(-5.*st.x);
    float light=.32+.68*pow(abs(st.y-.5)*2.,2.);
    c=vec3(.075,.043,.039)*(.5+slat)+gold*(edge*.45+.06)*light;
    c*=smoothstep(.0,.08,slat)+.18;
    c+=noise*.025+spill*.048+house*gold*.13;
  `,
  curtain: `
    float fold=.025+.975*sat(dot(n,normalize(vec3(-sign(p.x),0.,.12))));
    float pool=.12+.92*pow(abs(2.*st.y-1.),2.)+.23*exp(-st.x*5.);
    c=vec3(.53,.054,.03)*pool*(.17+.83*fold);
    c+=vec3(.34,.09,.024)*pow(sat(n.z),2.)*pool*.85;
    c*=.59+.40*sin(st.x*62.83+.28*sin(st.y*3.));
    c+=spill*.045*fold+noise*.017;
    c*=1.23+house*.85;
  `,
  roof: `c=vec3(.034,.024,.021)+gold*.39*exp(-5.*st.y);`,
  soffit: `
    float ribs=fract(p.x*3.5);
    c=vec3(.057,.048,.045)*(.45+ribs*.4)+spill*.056;
    c+=gold*(.16*exp(-st.y*5.)+.25*pow(st.y,12.));
    c+=noise*.015+gold*house*.18;
  `,
  velvet: `
    float rim=pow(1.-sat(dot(n,v)),2.6);
    float top=sat(dot(n,vec3(0.,.96,-.28)));
    float direct=sat(dot(n,l));
    float ao=.19+.81*smoothstep(.22,.85,st.y);
    float thread=pow(sat(1.-abs(st.y-.46)*220.),2.);
    float fibres=grain(floor(vec2(st.x*550.,st.y*410.)))-.5;
    float value=.225+.033*sin(p.x*5.+floor(p.z)*23.)+.037*noise+.065*fibres;
    float worn=sat(1.-eye*.15);
    value+=worn*.12*sin(st.x*42.)*sin(st.y*19.);
    vec3 velvet=vec3(.47,.035,.053);
    vec3 key=mix(spill,vec3(1.,.45,.21),.15);
    c=velvet*(value+.33*top+.22*direct+.23*rim)*(.87+.25*aisle);
    c+=key*(.29*rim+.16*top*top+.09*direct);
    c+=gold*aisle*(.073+.25*rim);
    c+=key*specular(n,v,l,.62,.045)*.76;
    c+=vec3(.17,.026,.015)*(top+.25+house*(1.+top));
    c*=ao*(1.-thread*.24)*(.96+.12*sin(2.1*p.z));
  `,
  arm: `
    c=vec3(.05,.024,.024)+.081*spill*sat(n.y)+gold*.08*aisle;
    c+=spill*specular(n,v,l,.36,.065)+noise*.014;
  `,
};
export function materials(uniforms) {
  return Object.fromEntries(
    Object.entries(finishes).map(([name, body]) => [
      name,
      new ShaderMaterial({
        uniforms,
        side: DoubleSide,
        vertexShader,
        fragmentShader:
          header +
          body +
          `
      float haze=smoothstep(3.,25.,eye);
      c+=spill*.027*haze;
      gl_FragColor=vec4(c,clamp(eye/28.,.001,1.));
    }`,
      }),
    ]),
  );
}
