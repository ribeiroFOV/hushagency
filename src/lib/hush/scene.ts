import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import earth from '@/assets/planet.glb.asset.json';
import night from '@/assets/planet-lights.glb.asset.json';
import cloud from '@/assets/planet-clouds.png.asset.json';
import wasm from '@/assets/draco_decoder.wasm.asset.json';
import wrapper from '@/assets/draco_wasm_wrapper.js.asset.json';
import decoder from '@/assets/draco_decoder.js.asset.json';
import { CONFIG as C, STOPS_X,STOPS_Y,STOPS_S,interpolate } from './config';

// Shared simplex noise for terrain/ocean/cloud and composition shaders.
const noise=`vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;} vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;} vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);} vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;} float snoise(vec3 v){const vec2 K=vec2(1.0/6.0,1.0/3.0);vec3 i=floor(v+dot(v,K.yyy));vec3 x0=v-i+dot(i,K.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy),i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+K.xxx,x2=x0-i2+K.yyy,x3=x0-0.5;i=mod289(i);vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));float n_=0.142857142857;vec3 ns=n_*vec3(2.0,0.5,1.0)-vec3(0.0,1.0,0.0);vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z),y_=floor(j-7.0*x_);vec4 x=x_*ns.x+ns.yyyy,y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy),b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.0+1.0,s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy,a1=b1.xzyw+s1.xzyw*sh.zzww;vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w);vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}`;
export function mountPlanet(host: HTMLDivElement) {
  const mobile=innerWidth<720, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer=new THREE.WebGL1Renderer({antialias:!mobile,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1:1.5)); renderer.setClearColor('#050505');
  renderer.outputEncoding=THREE.LinearEncoding; renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  host.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,0.1,100);
  camera.position.z=10; const group=new THREE.Group();group.rotation.z=C.tilt;scene.add(group);
  scene.add(new THREE.AmbientLight('#9fc4ff',0.7));
  const sun=new THREE.DirectionalLight('#c1faff',2.8);sun.position.set(-4,6,5);scene.add(sun);
  const fill=new THREE.DirectionalLight('#3a6cff',1.5);fill.position.set(5,0,-3);scene.add(fill);
  const uniforms={time:{value:0}};
  const fallback=new THREE.Mesh(new THREE.SphereGeometry(C.planetRadius,64,48),new THREE.MeshStandardMaterial({color:'#18375c',roughness:0.65,metalness:0.35}));group.add(fallback);
  const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(C.planetRadius*1.065,64,48),new THREE.ShaderMaterial({
    uniforms:{color:{value:new THREE.Color(C.glowColor)},power:{value:C.rimPower}},
    vertexShader:'varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform vec3 color;uniform float power;varying vec3 n;varying vec3 v;void main(){float rim=pow(max(0.,1.-dot(normalize(n),normalize(v))),power);gl_FragColor=vec4(color*2.,rim*.55);}',
    transparent:true,depthWrite:false,side:THREE.FrontSide,blending:THREE.AdditiveBlending,
  }));atmosphere.layers.set(1);group.add(atmosphere);
  let alive=true; const manager=new THREE.LoadingManager();
  manager.setURLModifier(url=>url.endsWith('draco_wasm_wrapper.js')?wrapper.url:url.endsWith('draco_decoder.wasm')?wasm.url:url.endsWith('draco_decoder.js')?decoder.url:url);
  const draco=new DRACOLoader(manager);draco.setDecoderPath('/draco/');draco.setDecoderConfig({type:'wasm'});
  const loader=new GLTFLoader(manager);loader.setDRACOLoader(draco);
  function normalize(root:THREE.Object3D){const box=new THREE.Box3().setFromObject(root);const size=box.getSize(new THREE.Vector3());const center=box.getCenter(new THREE.Vector3());const scale=C.planetRadius*2/Math.max(size.x,size.y,size.z);const holder=new THREE.Group();root.position.sub(center);holder.add(root);holder.scale.setScalar(scale);return holder;}
  function particles(count:number,radius:number,size:number,color:string,layer:number){const positions=new Float32Array(count*3);for(let i=0;i<count;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(radius+Math.random()*radius*.3);v.toArray(positions,i*3);}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));const mat=new THREE.ShaderMaterial({uniforms:{time:uniforms.time,color:{value:new THREE.Color(color)},size:{value:size}},vertexShader:'uniform float size;uniform float time;varying float a;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=size*(10./max(1.,-p.z));a=.55+.35*sin(time+position.x*6.);}',fragmentShader:'uniform vec3 color;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(color,a*smoothstep(.5,.08,d));}',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});const points=new THREE.Points(geo,mat);points.layers.set(layer);return points;}
  const stars=particles(mobile?500:C.starCount,24,C.starSize,C.starColor,0);scene.add(stars);
  const dust=particles(mobile?80:C.atmoCount,C.planetRadius*1.12,2.3,C.atmoColor,2);group.add(dust);
  const cloudLayers:THREE.Mesh[]=[];
  const textureLoader=new THREE.TextureLoader(manager);
  textureLoader.load(cloud.url,texture=>{if(!alive){texture.dispose();return;}for(const [h,o] of [[C.cloud1Height,C.cloud1Opacity],[C.cloud2Height,C.cloud2Opacity],[C.cloud3Height,C.cloud3Opacity]]){if(h===undefined||o===undefined)continue;const material=new THREE.MeshPhongMaterial({map:texture,transparent:true,opacity:o*.65,depthWrite:false,blending:THREE.NormalBlending});material.onBeforeCompile=shader=>{shader.uniforms['time']=uniforms.time;shader.fragmentShader='uniform float time;\n'+noise+'\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a *= smoothstep(.12,.8,diffuseColor.r) * (.88+.12*snoise(vec3(vUv*12.,time*.02)));');};const mesh=new THREE.Mesh(new THREE.SphereGeometry(C.planetRadius*h,64,48),material);group.add(mesh);cloudLayers.push(mesh);}},undefined,error=>console.error('HUSH: falha nas nuvens',error));
  Promise.all([loader.loadAsync(earth.url),loader.loadAsync(night.url)]).then(([globe,lights])=>{
    if(!alive)return;let nightMap:THREE.Texture|null=null;
    lights.scene.traverse(obj=>{if(obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial)nightMap=obj.material.map;});
    globe.scene.traverse(obj=>{if(!(obj instanceof THREE.Mesh)||!(obj.material instanceof THREE.MeshStandardMaterial))return;
      const mat=obj.material;mat.side=THREE.FrontSide;mat.normalScale.set(C.terrainDepth,C.terrainDepth);mat.roughness=.8;mat.metalness=.15;
      mat.emissiveMap=nightMap;mat.emissive=new THREE.Color('#ffcc80');mat.emissiveIntensity=C.nightLights*.32;
      mat.onBeforeCompile=shader=>{shader.uniforms['time']=uniforms.time;shader.fragmentShader='uniform float time;\n'+noise+'\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance *= 1.-smoothstep(-.15,.4,dot(normal,normalize(vec3(-.6,.7,.5))));');
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>');
        shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>','float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.4); float ocean=step(diffuseColor.r*1.15,diffuseColor.b);float flow=snoise(vec3(vUv*2.1,time*.08)); outgoingLight += vec3(.12,.3,.5)*rim*.65 + ocean*max(0.,flow)*.045;\n#include <output_fragment>');};
      if(mat.map){const image=mat.map.image as HTMLImageElement;const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d');if(ctx){ctx.drawImage(image,0,0,512,256);const pixels=ctx.getImageData(0,0,512,256).data;const pos:number[]=[];for(let tries=0;tries<10000&&pos.length<C.markerCount*3;tries++){const u=Math.random(),v=Math.random();const i=(Math.floor(v*256)*512+Math.floor(u*512))*4;const r=pixels[i]??0,b=pixels[i+2]??0;if(r<b*1.1||r<45)continue;const phi=u*Math.PI*2,theta=v*Math.PI;const radius=C.planetRadius*1.012;pos.push(-radius*Math.cos(phi)*Math.sin(theta),radius*Math.cos(theta),radius*Math.sin(phi)*Math.sin(theta));}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));const markers=particles(0,1,4,C.markerColor,2);markers.geometry.dispose();markers.geometry=geo;group.add(markers);}}
    });group.remove(fallback);fallback.geometry.dispose();fallback.material.dispose();group.add(normalize(globe.scene));host.dataset['assetsLoaded']='true';
  }).catch(error=>{console.error('HUSH: falha ao carregar planeta original; fallback 3D ativo.',error);host.dataset['assetsLoaded']='fallback';});
  const torusComposer=new EffectComposer(renderer);torusComposer.renderToScreen=false;torusComposer.addPass(new RenderPass(scene,camera,undefined,new THREE.Color('#000000')));torusComposer.addPass(new UnrealBloomPass(new THREE.Vector2(512,512),.22,.2,0));
  const bloomComposer=new EffectComposer(renderer);bloomComposer.renderToScreen=false;bloomComposer.addPass(new RenderPass(scene,camera,undefined,new THREE.Color('#000000')));bloomComposer.addPass(new UnrealBloomPass(new THREE.Vector2(512,512),.5,.6,0));
  const finalComposer=new EffectComposer(renderer);finalComposer.addPass(new RenderPass(scene,camera));
  const combine=new ShaderPass({uniforms:{tDiffuse:{value:null},torus:{value:torusComposer.renderTarget2.texture},bloom:{value:bloomComposer.renderTarget2.texture},time:uniforms.time},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D tDiffuse;uniform sampler2D torus;uniform sampler2D bloom;uniform float time;varying vec2 vUv;'+noise+'void main(){vec4 base=texture2D(tDiffuse,vUv);vec3 glow=texture2D(torus,vUv).rgb+texture2D(bloom,vUv).rgb;float corners=pow(abs(vUv.x-.5)*2.,9.)*pow(1.-vUv.y,3.);float flame=(.5+.5*snoise(vec3(vUv*5.,time*.06)))*corners*.15;gl_FragColor=vec4(base.rgb+glow+vec3(.035,.08,.22)*flame,1.);}' });const torusUniform=combine.uniforms['torus'],bloomUniform=combine.uniforms['bloom'];if(torusUniform)torusUniform.value=torusComposer.renderTarget2.texture;if(bloomUniform)bloomUniform.value=bloomComposer.renderTarget2.texture;combine.uniforms['time']=uniforms.time;finalComposer.addPass(combine);finalComposer.addPass(new ShaderPass(GammaCorrectionShader));
  function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();torusComposer.setSize(w*.65,h*.65);bloomComposer.setSize(w*.65,h*.65);finalComposer.setSize(w,h);}
  resize();addEventListener('resize',resize);
  let frame=0,prev=performance.now(),start=prev,p=0,phase=0;
  function animate(now:number){if(!alive)return;const dt=Math.min((now-prev)/1000,.05);prev=now;const target=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight);p+=(target-p)*(1-Math.exp(-5*dt));if(!reduced)phase+=dt*C.spin;
    uniforms.time.value=reduced?0:(now-start)/1000;
    const intro=reduced?1:1-Math.pow(1-Math.min((now-start)/1900,1),3);
    group.position.set(interpolate(STOPS_X,p)*(mobile?.48:1),-6.5+(interpolate(STOPS_Y,p)+6.5)*intro,0);
    group.scale.setScalar(interpolate(STOPS_S,p)*(mobile?.72:1));group.rotation.y=C.initRotation+phase+p*Math.PI*1.6;
    cloudLayers.forEach((mesh,i)=>{if(!reduced)mesh.rotation.y+=dt*([C.cloud1Spin,C.cloud2Spin,C.cloud3Spin][i]??.06);});
    camera.layers.set(1);torusComposer.render();camera.layers.set(2);bloomComposer.render();camera.layers.set(0);finalComposer.render();host.dataset['sceneReady']='true';frame=requestAnimationFrame(animate);
  }frame=requestAnimationFrame(animate);
  return()=>{alive=false;cancelAnimationFrame(frame);removeEventListener('resize',resize);draco.dispose();scene.traverse(obj=>{if(obj instanceof THREE.Mesh||obj instanceof THREE.Points){obj.geometry.dispose();const materials=Array.isArray(obj.material)?obj.material:[obj.material];for(const m of materials){for(const value of Object.values(m))if(value instanceof THREE.Texture)value.dispose();m.dispose();}}});for(const composer of [torusComposer,bloomComposer,finalComposer]){composer.renderTarget1.dispose();composer.renderTarget2.dispose();for(const pass of composer.passes){if(pass instanceof UnrealBloomPass)pass.dispose();if(pass instanceof ShaderPass){pass.material.dispose();if(pass.fsQuad instanceof FullScreenQuad)pass.fsQuad.dispose();}}}renderer.dispose();renderer.domElement.remove();};
}
