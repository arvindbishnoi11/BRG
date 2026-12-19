import * as T from './three.module.min.js'
const presets=[
 [0x196bce,0xffe4b0,0xaac8d2,.94],[0x446dad,0xf2faff,0xc2d9e5,.76],[0x3453a4,0xffb271,0xddaf8d,.65],
 [0x285f9a,0xffeed3,0xbfc7c2,.84],[0x038aad,0xffe5be,0xa5cabe,.88],[0x373781,0xff9576,0xbba8b1,.49],[0x124374,0xffddac,0x849ba8,.64]
]
export function atmosphere(scene){
 const params={zenith:{value:new T.Color()},edge:{value:new T.Color()},rock:{value:new T.Color()},clock:{value:0},offset:{value:0}}
 const sky=new T.Mesh(new T.SphereGeometry(230,48,24),new T.ShaderMaterial({
  uniforms:params,side:T.BackSide,depthWrite:false,depthTest:true,
  vertexShader:`varying vec3 v;
   void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;
   uniform vec3 zenith, edge, rock;
   uniform float clock, offset;
   float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
   float fbm(vec2 p){
    float a=.52,n=0.;
    for(int i=0;i<5;i++){n+=a*noise(p);p=mat2(1.65,1.23,-1.23,1.65)*p+8.9;a*=.49;}
    return n;
   }
   void main(){
    vec3 d=normalize(v);float h=max(0.,d.y);
    vec3 col=mix(edge,zenith,smoothstep(0.,.72,pow(h,.74)));
    float light=max(0.,dot(d,normalize(vec3(cos(offset),.33,sin(offset)))));
    col+=vec3(1.,.66,.29)*(.4*pow(light,12.)+.8*pow(light,120.)+4.*pow(light,3200.));
    vec2 uv=d.xz/(.08+h)*1.5+vec2(clock*.022,offset);
    float n=fbm(uv);
    vec3 cloud=mix(rock,vec3(1.,.99,.95),smoothstep(.42,.79,n));
    col=mix(col,cloud,smoothstep(.48,.72,n)*smoothstep(.01,.22,h)*.86);
    vec2 dir=normalize(d.xz+vec2(.0001));
    float ridge=fbm(dir*6.+offset)*.31-.028;
    if(d.y<ridge)col=mix(rock,edge,.33+.22*smoothstep(.11,.16,ridge));
    float hill=fbm(dir*9.-offset)*.2-.04;
    if(d.y<hill)col=mix(rock,zenith,.34)*.78;
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=10;sky.frustumCulled=false;scene.add(sky);sky.visible=false
 return {
  open(i,sun){
   const [a,b,c,k]=presets[i];params.zenith.value.set(a);params.edge.value.set(b);params.rock.value.set(c);params.offset.value=i*2.73+.4
   scene.fog=new T.FogExp2(c,.0075);sky.visible=true;sun.color.set(b).lerp(new T.Color(0xffffff),.48);sun.intensity=2*k
  },
  move(cam,t){sky.position.copy(cam.position);params.clock.value=t},
  close(sun){sky.visible=false;sun.color.set(0xffe8cd);sun.intensity=2.15}
 }
}
