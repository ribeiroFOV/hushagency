export const CONFIG = {
  rimColor: '#c1faff', rimPower: 2.4, nightLights: 10, terrainDepth: 0.33, terrainShade: 1.3,
  oceanGlint: 0.45, oceanDeep: 0.12, oceanFlow: 3, oceanFlowSpeed: 0.8, oceanFlowScale: 2.1,
  glowColor: '#3a6cff', glowIntensity: 3.35, planetRadius: 1.95, spin: 0.03, initRotation: 2.07,
  tilt: 0.37, autoRotate: 0, cloud1Height: 1.005, cloud1Opacity: 0.6, cloud1Spin: 0.06,
  cloud2Height: 1.03, cloud2Opacity: 0.5, cloud2Spin: 0.14, cloud3Height: 1.075,
  cloud3Opacity: 0.5, cloud3Spin: 0.1, bgColor: '#040a1e', flameColor: '#3a6cff',
  flameColor2: '#c1faff', flameAmt: 0.15, atmoColor: '#9fc4ff', atmoCount: 320,
  atmoSize: 22, atmoSpeed: 0.8, starColor: '#cfe0ff', starCount: 1400, starSize: 1.6,
  starFlicker: 1, markerColor: '#ffd27a', markerCount: 60, markerSize: 16, markerSpeed: 0.5,
};
export const STOPS_X = [{p:0,v:0},{p:0.32,v:-3.1},{p:0.64,v:3.2},{p:1,v:0}];
export const STOPS_Y = [{p:0,v:-4.5},{p:0.32,v:0.55},{p:0.64,v:0.45},{p:1,v:0.15}];
export const STOPS_S = [{p:0,v:2.15},{p:0.32,v:1},{p:0.64,v:0.92},{p:1,v:1.12}];
export function interpolate(stops: {p:number;v:number}[], p:number) {
  const first=stops[0]; if (!first) return 0;
  for(let i=1;i<stops.length;i++){ const a=stops[i-1],b=stops[i]; if(a && b && p<=b.p){ if(p===b.p)return b.v; const t=Math.max(0,Math.min(1,(p-a.p)/(b.p-a.p))); return a.v+(b.v-a.v)*t*t*(3-2*t); }}
  return stops.at(-1)?.v ?? first.v;
}
export const CONTACT = {
  primary:'https://wa.me/555198920490', secondary:'https://wa.me/555193325841',
  instagram:'https://www.instagram.com/hushagencyy/',
  project:'https://wa.me/555198920490?text='+encodeURIComponent('Olá, HUSH! Quero conversar sobre um novo projeto.'),
};
