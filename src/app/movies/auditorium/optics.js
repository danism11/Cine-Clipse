import {
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from 'three';

const vertexShader = `
varying vec2 coord;
void main(){
  coord=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`;

// A small, separable bloom buffer keeps bright trims soft without blurring the picture.
const diffusion = `
varying vec2 coord;
uniform sampler2D source;
uniform vec2 axis;
uniform bool extract;
void main(){
  vec3 bloom=vec3(0.);
  for(int i=-5;i<=5;i++){
    vec3 pixel=texture2D(source,coord+axis*float(i)).rgb;
    float intensity=max(pixel.r,max(pixel.g,pixel.b));
    if(extract)pixel*=smoothstep(.6,.95,intensity);
    bloom+=pixel*exp(-.10*float(i*i));
  }
  gl_FragColor=vec4(bloom*.18,1.);
}`;

const composite = `
varying vec2 coord;
uniform sampler2D source,glow;
uniform vec2 pixel;
uniform vec3 spill,lens;
uniform mat4 unproject;
uniform float phase,flash;


float random(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
void main(){
  vec4 sample0=texture2D(source,coord);
  float distanceToLens=sample0.a*28.;
  float coc=(1.-smoothstep(.55,3.8,distanceToLens))*pixel.y*.78;
  vec3 image=sample0.rgb;
  if(coc>0.00005){
    float angle=random(coord)*6.28;
    for(int i=1;i<=9;i++){
      angle+=2.39996;
      vec2 offset=vec2(cos(angle),sin(angle))*sqrt(float(i))*coc;
      image+=texture2D(source,coord+offset).rgb;
    }
    image*=.10;
  }
  vec3 bloom=texture2D(glow,coord).rgb;
  vec3 halo=vec3(0.);
  for(int i=0;i<6;i++){
    float a=1.0472*float(i);
    halo+=texture2D(glow,coord+vec2(cos(a),sin(a))*pixel*21.).rgb;
  }
  image+=.49*bloom+.042*halo;
  // Integrate the projected cone only in the air between the eye and the first surface.
  vec4 world=unproject*vec4(coord*2.-1.,1.,1.);
  vec3 ray=(world.xyz/world.w-lens)/50.;
  float light=0.;
  float jitter=random(gl_FragCoord.xy);
  for(int i=0;i<9;i++){
    float dist=distanceToLens*(float(i)+jitter)/9.;
    vec3 point=lens+ray*dist;
    float z=(26.-point.z)/26.;
    vec2 uv=vec2(point.x,point.y-11.65)/max(z,.01);
    vec2 edge=abs((uv+vec2(0.,4.65))/vec2(11.,4.96));
    float cone=1.-smoothstep(.88,1.04,max(edge.x,edge.y));
    light+=cone*(.87+.13*cos(3.2*uv.x+phase))*(1.-z*.78);
  }
  image+=spill*light*distanceToLens*.0020*(1.+flash*1.6);
  vec2 r=(coord-.5)*vec2(1.1,1.25);
  image*=1.02-.57*dot(r,r);
  image+=.012*(jitter-.5);
  gl_FragColor=vec4(image,1.);
}`;

export function createOptics(renderer, camera, uniforms, compact) {
  const target = new WebGLRenderTarget(1, 1, { samples: compact ? 0 : 4 });
  const a = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const b = a.clone();
  const screen = new Scene();
  const ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pass = new ShaderMaterial({
    vertexShader,
    fragmentShader: diffusion,
    uniforms: {
      source: { value: target.texture },
      axis: { value: new Vector2() },
      extract: { value: true },
    },
  });
  const finish = new ShaderMaterial({
    vertexShader,
    fragmentShader: composite,
    uniforms: {
      source: { value: target.texture },
      glow: { value: b.texture },
      pixel: { value: new Vector2() },
      spill: uniforms.spill,
      lens: { value: camera.position },
      phase: uniforms.phase,
      flash: uniforms.flash,
      unproject: { value: camera.projectionMatrixInverse.clone() },
    },
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), pass);
  quad.frustumCulled = false;
  screen.add(quad);
  return {
    resize(w, h) {
      target.setSize(w, h);
      a.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
      b.setSize(a.width, a.height);
      finish.uniforms.pixel.value.set(1 / w, 1 / h);
    },
    render(scene) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      quad.material = pass;
      pass.uniforms.source.value = target.texture;
      pass.uniforms.axis.value.set(1 / a.width, 0);
      pass.uniforms.extract.value = true;
      renderer.setRenderTarget(a);
      renderer.render(screen, ortho);
      pass.uniforms.source.value = a.texture;
      pass.uniforms.axis.value.set(0, 1 / a.height);
      pass.uniforms.extract.value = false;
      renderer.setRenderTarget(b);
      renderer.render(screen, ortho);
      quad.material = finish;
      finish.uniforms.unproject.value.multiplyMatrices(
        camera.matrixWorld,
        camera.projectionMatrixInverse,
      );
      renderer.setRenderTarget(null);
      renderer.render(screen, ortho);
    },
    dispose() {
      for (const resource of [target, a, b, pass, finish, quad.geometry]) resource.dispose();
    },
  };
}
