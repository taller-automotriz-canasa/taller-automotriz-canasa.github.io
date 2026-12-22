/* Auto 3D interactivo (Three.js). Se carga solo cuando el visitante llega a esa parte de la página. */
const stage = document.getElementById("stage");
const loader = document.getElementById("loader");
const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fallo = msg => { loader.innerHTML = `<p>${msg}</p>`; stage.classList.add("sin3d"); };

let THREE, OrbitControls, RoomEnvironment, RoundedBoxGeometry;
try {
  THREE = await import("three");
  [{ OrbitControls }, { RoomEnvironment }, { RoundedBoxGeometry }] = await Promise.all([
    import("three/addons/controls/OrbitControls.js"),
    import("three/addons/environments/RoomEnvironment.js"),
    import("three/addons/geometries/RoundedBoxGeometry.js"),
  ]);
} catch (e) { fallo("No se pudo cargar el auto 3D. Revisa tu conexión y vuelve a cargar la página."); throw e; }

let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:"high-performance" }); }
catch (e) { fallo("Este navegador no puede mostrar gráficos 3D. El resto de la página funciona normal."); throw e; }

const { PARTES, ORDEN } = window.TALLER;
const FONDO = 0x000000;
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(FONDO);
stage.prepend(renderer.domElement);
renderer.domElement.setAttribute("aria-hidden", "true");

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(FONDO, 10, 22);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .85;

const camera = new THREE.PerspectiveCamera(30, 1, .1, 60);
const VISTA0 = { pos:new THREE.Vector3(5.4, 2.35, 5.9), tgt:new THREE.Vector3(0, .6, 0) };
let zoom = 1;
const vistaInicial = () => VISTA0.tgt.clone().add(VISTA0.pos.clone().sub(VISTA0.tgt).multiplyScalar(zoom));

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = .07;
controls.enablePan = false; controls.enableZoom = false;
controls.minPolarAngle = .3; controls.maxPolarAngle = 1.45;
controls.rotateSpeed = .6; controls.autoRotateSpeed = .5;
controls.target.copy(VISTA0.tgt);
renderer.domElement.style.touchAction = "pan-y";   // en celular se puede seguir bajando por la página

/* luces */
scene.add(new THREE.HemisphereLight(0xd5e7ea, 0x101010, .7));
const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(4, 7, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0x8fd3e0, 2.4); rim.position.set(-6, 3, -5); scene.add(rim);
const calida = new THREE.DirectionalLight(0xffd27a, .9); calida.position.set(-3, 2, 6); scene.add(calida);

/* texturas generadas */
function lienzo(w, h, dibujar){ const c = document.createElement("canvas"); c.width = w; c.height = h; dibujar(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const texSombra = lienzo(256, 256, (g,w,h) => { const r = g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2); r.addColorStop(0,"rgba(0,0,0,.75)"); r.addColorStop(.55,"rgba(0,0,0,.35)"); r.addColorStop(1,"rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0,0,w,h); });
const texAletas = lienzo(256, 256, (g,w,h) => { g.fillStyle = "#9aa3a6"; g.fillRect(0,0,w,h); g.fillStyle = "#3d4548"; for (let y=0;y<h;y+=4) g.fillRect(0,y,w,1.6); g.fillStyle = "#c3cacc"; for (let x=0;x<w;x+=24) g.fillRect(x,0,3,h); });
const texPiso = lienzo(512, 512, (g,w,h) => { const r = g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2); r.addColorStop(0,"#24262a"); r.addColorStop(.6,"#0e0f11"); r.addColorStop(1,"#000000"); g.fillStyle = r; g.fillRect(0,0,w,h); });

/* piso de taller: degradado, cuadrícula y marcas amarillas de la bahía */
const piso = new THREE.Mesh(new THREE.CircleGeometry(11, 64), new THREE.MeshStandardMaterial({ map:texPiso, roughness:.9, metalness:0 }));
piso.rotation.x = -Math.PI/2; scene.add(piso);
const grid = new THREE.GridHelper(22, 44, 0x3d4046, 0x1c1e21); grid.position.y = .002; grid.material.transparent = true; grid.material.opacity = .5; scene.add(grid);
const sombra = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.9), new THREE.MeshBasicMaterial({ map:texSombra, transparent:true, depthWrite:false }));
sombra.rotation.x = -Math.PI/2; sombra.position.y = .004; scene.add(sombra);
const matBahia = new THREE.MeshBasicMaterial({ color:0xFFC524, transparent:true, opacity:.85 });
for (const sx of [-1,1]) for (const sz of [-1,1]){
  const a = new THREE.Mesh(new THREE.PlaneGeometry(.55, .05), matBahia); a.rotation.x = -Math.PI/2; a.position.set(sx*(2.95-.275), .005, sz*1.6); scene.add(a);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(.05, .55), matBahia); b.rotation.x = -Math.PI/2; b.position.set(sx*2.95, .005, sz*(1.6-.275)); scene.add(b);
}

/* ---------- materiales ---------- */
const BASE = {
  aluminio:{ color:0x8d979b, metalness:.9, roughness:.38 },
  fundicion:{ color:0x4f585b, metalness:.8, roughness:.55 },
  acero:{ color:0xb9c2c5, metalness:1, roughness:.26 },
  aro:{ color:0xd2d9dc, metalness:1, roughness:.2 },
  disco:{ color:0x9aa3a6, metalness:1, roughness:.34 },
  negro:{ color:0x1a2023, metalness:.25, roughness:.55 },
  goma:{ color:0x15191b, metalness:0, roughness:.9 },
  bat:{ color:0x5f6a6e, metalness:.1, roughness:.6 },
  amarillo:{ color:0xFFC524, metalness:.1, roughness:.32, clearcoat:1, clearcoatRoughness:.1 },
  petroleo:{ color:0x1b4f8f, metalness:.5, roughness:.32, clearcoat:.7 },
  azul:{ color:0x3B7EA1, metalness:.4, roughness:.38, clearcoat:.6 },
  verde:{ color:0x2F6B4F, metalness:.35, roughness:.38, clearcoat:.9 },
  rojo:{ color:0xC8402C, metalness:.2, roughness:.45 },
  escape:{ color:0x8a7f74, metalness:.9, roughness:.45 },
  tela:{ color:0x2b3438, metalness:0, roughness:.95 },
};
const nuevoMat = n => ("clearcoat" in BASE[n]) ? new THREE.MeshPhysicalMaterial({ ...BASE[n] }) : new THREE.MeshStandardMaterial({ ...BASE[n] });

/* registro de piezas */
const P = {};
const parte = id => (P[id] ??= { id, mats:new Map(), meshes:[], h:0, d:0, col:new THREE.Color(0xFFC524), ancla:null });
function pieza(id, geo, mat, padre, x=0, y=0, z=0){
  const p = parte(id); let m = p.mats.get(mat);
  if (!m){ m = nuevoMat(mat); p.mats.set(mat, m); }
  const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.userData.parte = id;
  p.meshes.push(me); padre.add(me); return me;
}
function grupo(padre, x=0, y=0, z=0){ const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; }
const EXP = []; const separa = (obj, x, y, z) => EXP.push({ obj, base:obj.position.clone(), ex:new THREE.Vector3(x, y, z) });
function ancla(id, obj, x, y, z){ const a = new THREE.Object3D(); a.position.set(x, y, z); obj.add(a); parte(id).ancla = a; }
const RB = (w, h, d, r=.02, s=3) => new RoundedBoxGeometry(w, h, d, s, r);
const cilY = (r, l, s=28) => new THREE.CylinderGeometry(r, r, l, s);
const cilZ = (rt, rb, l, s=32) => { const g = new THREE.CylinderGeometry(rt, rb, l, s); g.rotateX(Math.PI/2); return g; };
const cilX = (r, l, s=32) => { const g = new THREE.CylinderGeometry(r, r, l, s); g.rotateZ(Math.PI/2); return g; };
const tubo = (pts, r, seg=64, cerrado=false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), cerrado), seg, r, 10, cerrado);
class Helice extends THREE.Curve {
  constructor(r, h, vueltas){ super(); this.r = r; this.h = h; this.v = vueltas; }
  getPoint(t, o = new THREE.Vector3()){ const a = t*this.v*Math.PI*2; return o.set(Math.cos(a)*this.r, t*this.h, Math.sin(a)*this.r); }
}

const auto = grupo(scene);

/* ================= CARROCERÍA =================
   Perfil lateral (en unidades del plano 2D) → superficie 3D por secciones. */
const S = 4.4/700, CX = 412, GY = 301;
const X = sx => (sx - CX)*S, Y = sy => (GY - sy)*S;
const sup = new THREE.SplineCurve([[58,214],[61,190],[78,173],[175,160],[205,155],[232,140],[300,94],[318,85],[342,83],[468,83],[497,85],[522,97],[590,145],[606,152],[624,154],[728,166],[749,172],[759,190],[764,222]].map(([x,y]) => new THREE.Vector2(X(x), Y(y))));
const tp = sup.getPoints(900).sort((a,b) => a.x - b.x);
function topY(x){
  if (x <= tp[0].x) return tp[0].y; if (x >= tp.at(-1).x) return tp.at(-1).y;
  let lo = 0, hi = tp.length - 1; while (hi - lo > 1){ const m = (lo+hi) >> 1; if (tp[m].x <= x) lo = m; else hi = m; }
  const a = tp[lo], b = tp[hi]; return a.y + (b.y - a.y)*((x - a.x)/((b.x - a.x) || 1));
}
const XR = tp[0].x, XF = tp.at(-1).x;
const EJE_D = X(600), EJE_T = X(200), RW = Y(250), ARCO = 66*S, BASEY = Y(252);
const ss = THREE.MathUtils.smoothstep;
function botY(x){
  let y = Y(254);
  for (const wx of [EJE_D, EJE_T]){ const d = x - wx; if (Math.abs(d) < ARCO) y = Math.max(y, BASEY + Math.sqrt(ARCO*ARCO - d*d)); }
  y += (1 - ss(x, XR, XR + .22))*.13 + ss(x, XF - .22, XF)*.11;
  return y;
}
const W0 = .87, N = 4.6;
function pf(x){   // planta redondeada en la trompa y la cola
  if (x > 1.7){ const u = Math.min(1, (x - 1.7)/(XF - 1.7)); return Math.pow(1 - Math.pow(u, 2.6), 1/2.6); }
  if (x < -1.78){ const u = Math.min(1, (-1.78 - x)/(-1.78 - XR)); return Math.pow(1 - Math.pow(u, 2.4), 1/2.4); }
  return 1;
}
const gY = y => 1 - .24*ss(y, .95, 1.38);   // la cabina se angosta hacia el techo
function seccion(x){ const yt = topY(x), yb = Math.min(botY(x), yt - .02); return { ym:(yt + yb)/2, hh:(yt - yb)/2, w:W0*pf(x) }; }
function zSup(x, y){ const { ym, hh, w } = seccion(x); const yf = Math.min(1, Math.abs((y - ym)/hh)); return w*gY(y)*Math.pow(1 - Math.pow(yf, N), 1/N); }

/* zonas de color de la carrocería: vidrios, faros, stops, parrilla */
const ventana = new THREE.Shape();
ventana.moveTo(X(246), Y(146)); ventana.lineTo(X(306), Y(102)); ventana.quadraticCurveTo(X(320), Y(93), X(342), Y(93));
ventana.lineTo(X(464), Y(93)); ventana.quadraticCurveTo(X(489), Y(94), X(505), Y(105)); ventana.lineTo(X(566), Y(146)); ventana.lineTo(X(246), Y(146));
const polVentana = ventana.getPoints(16);
function dentro(pol, x, y){ let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++){ const a = pol[i], b = pol[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x)*(y - a.y)/(b.y - a.y) + a.x) c = !c; } return c; }
const C_PINT = [1,1,1], C_VID = [.05,.07,.08], C_FARO = [1.4,1.4,1.3], C_STOP = [.75,.05,.04], C_NEG = [.12,.13,.14];
function colorEn(x, y, z, sn){
  const az = Math.abs(z), ancho = W0*pf(x)*gY(y);
  if (az > .3 && dentro(polVentana, x, y) && Math.abs(x - X(402)) > .035) return C_VID;
  if (sn > 0 && y > .985 && az < ancho*.8 && x > .72 && x < 1.06) return C_VID;            // parabrisas
  if (sn > 0 && y > 1.0 && az < ancho*.8 && x > -1.09 && x < -.76) return C_VID;            // luneta
  if (x > 2.0 && y > .6 && y < .7 && az > .4 && az < .78) return C_FARO;
  if (x < -2.07 && y > .66 && y < .8 && az > .42) return C_STOP;
  if (x > 2.1 && y > .42 && y < .56 && az < .42) return C_NEG;
  if (y < .37) return C_NEG;
  return C_PINT;
}

const NS = 240, NR = 80;
const vPos = new Float32Array(NS*NR*3), vCol = new Float32Array(NS*NR*3), idx = [];
for (let i = 0; i < NS; i++){
  const x = XR + (XF - XR)*i/(NS - 1); const { ym, hh, w } = seccion(x);
  for (let j = 0; j < NR; j++){
    const th = j/NR*Math.PI*2, c = Math.cos(th), sn = Math.sin(th);
    const zf = Math.sign(c)*Math.pow(Math.abs(c), 2/N), yf = Math.sign(sn)*Math.pow(Math.abs(sn), 2/N);
    const y = ym + hh*yf, z = w*gY(y)*zf, k = (i*NR + j)*3;
    vPos[k] = x; vPos[k+1] = y; vPos[k+2] = z;
    const col = colorEn(x, y, z, sn); vCol[k] = col[0]; vCol[k+1] = col[1]; vCol[k+2] = col[2];
  }
}
for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++){
  const a = i*NR + j, b = i*NR + (j + 1)%NR, c = (i + 1)*NR + j, d = (i + 1)*NR + (j + 1)%NR;
  idx.push(a, c, b, b, c, d);
}
const geoCuerpo = new THREE.BufferGeometry();
geoCuerpo.setAttribute("position", new THREE.BufferAttribute(vPos, 3));
geoCuerpo.setAttribute("color", new THREE.BufferAttribute(vCol, 3));
geoCuerpo.setIndex(idx); geoCuerpo.computeVertexNormals();

const carro = grupo(auto); separa(carro, 0, 1.55, 0);
const matPintura = new THREE.MeshPhysicalMaterial({ color:0xa7b2b7, metalness:.6, roughness:.3, clearcoat:1, clearcoatRoughness:.06, vertexColors:true, transparent:true, opacity:1 });
const solido = new THREE.Mesh(geoCuerpo, matPintura); carro.add(solido);
const matRayos = new THREE.ShaderMaterial({
  uniforms:{ uCol:{ value:new THREE.Color(0x8FD3E0) }, uOp:{ value:0 } },
  vertexShader:`varying vec3 vN; varying vec3 vV;
    void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader:`uniform vec3 uCol; uniform float uOp; varying vec3 vN; varying vec3 vV;
    void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.3); gl_FragColor = vec4(uCol, (.03 + f*.6)*uOp); }`,
  transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending,
});
const rayosX = new THREE.Mesh(geoCuerpo, matRayos); carro.add(rayosX);

/* líneas de carrocería: puertas, ventanas, arcos — dan el aspecto de plano técnico */
const matLin = new THREE.LineBasicMaterial({ color:0x8FD3E0, transparent:true, opacity:.6 });
const C_LIN_X = new THREE.Color(0x8FD3E0), C_LIN_S = new THREE.Color(0x1c2427);
function lineaLado(pts2, lado, cerrar=false){
  const v = pts2.map(([x, y]) => new THREE.Vector3(x, y, lado*(zSup(x, y) + .006)));
  if (cerrar) v.push(v[0].clone());
  carro.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), matLin));
}
const muestra = (fn, n) => Array.from({ length:n + 1 }, (_, i) => fn(i/n));
const lerp2 = (a, b) => t => [X(a[0] + (b[0] - a[0])*t), Y(a[1] + (b[1] - a[1])*t)];
for (const lado of [-1, 1]){
  lineaLado(polVentana.map(p => [p.x, p.y]), lado, true);
  lineaLado(muestra(lerp2([402,93],[402,146]), 8), lado);
  lineaLado(muestra(lerp2([402,146],[402,246]), 12), lado);
  lineaLado(muestra(lerp2([566,146],[548,246]), 12), lado);
  lineaLado(muestra(lerp2([246,146],[262,246]), 12), lado);
  lineaLado(muestra(lerp2([262,246],[548,246]), 30), lado);
  lineaLado(muestra(t => [X(80 + 676*t), Y(201 - 14*Math.sin(Math.PI*t))], 60), lado);       // línea de carácter
  for (const sx of [360, 500]) lineaLado(muestra(lerp2([sx,178],[sx+22,178]), 3), lado);      // manijas
  for (const wx of [200, 600]) lineaLado(muestra(t => { const a = Math.PI*t; return [X(wx) + Math.cos(a)*(ARCO + .02), BASEY + Math.sin(a)*(ARCO + .02)]; }, 40), lado);
}
{ const v = tp.filter((_, i) => i % 6 === 0).map(p => new THREE.Vector3(p.x, p.y + .004, 0)); carro.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), matLin)); }

/* ================= RUEDAS, FRENOS Y SUSPENSIÓN ================= */
function rueda(x, lado, delantera){
  const g = grupo(auto, x, RW, lado*.74); separa(g, 0, 0, lado*.4);
  const ll = grupo(g); separa(ll, 0, 0, lado*.62);
  const neu = pieza("llantas", new THREE.TorusGeometry(.232, .088, 24, 64), "goma", ll); neu.scale.z = 1.18;
  pieza("llantas", cilZ(.19, .19, .15, 48), "aro", ll);
  const geoRayo = new THREE.BoxGeometry(.034, .32, .02);
  for (let k = 0; k < 5; k++){ const r = pieza("llantas", geoRayo, "aro", ll, 0, 0, lado*.078); r.rotation.z = k/5*Math.PI; }
  pieza("llantas", cilZ(.048, .048, .04, 24), "negro", ll, 0, 0, lado*.09);
  for (let k = 0; k < 4; k++){ const a = k/4*Math.PI*2 + .4; pieza("llantas", cilZ(.012, .012, .03, 8), "acero", ll, Math.cos(a)*.075, Math.sin(a)*.075, lado*.09); }
  const fr = grupo(g, 0, 0, -lado*.04); separa(fr, 0, 0, lado*.18);
  pieza("frenos", cilZ(.165, .165, .028, 48), "disco", fr);
  pieza("frenos", cilZ(.07, .07, .06, 24), "fundicion", fr);
  const pinza = pieza("frenos", new THREE.TorusGeometry(.152, .042, 12, 24, 1.05), "amarillo", fr); pinza.rotation.z = 1.75; pinza.scale.z = 1.5;
  const su = grupo(auto, x, 0, lado*.55); separa(su, 0, .3, lado*.55);
  pieza("suspension", new THREE.TubeGeometry(new Helice(.068, .34, 6.5), 240, .013, 8), "azul", su, 0, .46, 0);
  pieza("suspension", cilY(.026, .5), "negro", su, 0, .64, 0);
  pieza("suspension", cilY(.09, .02), "acero", su, 0, .82, 0);
  pieza("suspension", RB(.08, .04, .4, .012), "fundicion", su, 0, .3, -lado*.18);
  if (lado === 1 && delantera) ancla("frenos", fr, 0, .2, .04);
  if (lado === 1 && !delantera){ ancla("llantas", ll, 0, -.12, .12); ancla("suspension", su, 0, .86, 0); }
}
for (const lado of [-1, 1]){ rueda(EJE_D, lado, true); rueda(EJE_T, lado, false); }

/* ================= MOTOR ================= */
const mot = grupo(auto, 1.55, -.05, 0); separa(mot, .25, 1.05, 0); ancla("motor", mot, 0, .98, 0);
pieza("motor", RB(.4, .32, .58, .03), "fundicion", mot, 0, .56, 0);
pieza("motor", RB(.34, .11, .58, .025), "aluminio", mot, 0, .77, 0);
pieza("motor", RB(.28, .07, .54, .03), "petroleo", mot, 0, .855, 0);
for (const z of [-.2, -.067, .067, .2]) pieza("motor", cilY(.022, .05), "negro", mot, .02, .9, z);
pieza("motor", cilY(.032, .03), "amarillo", mot, -.08, .9, -.12);
pieza("motor", RB(.34, .09, .5, .02), "fundicion", mot, 0, .36, 0);
pieza("motor", cilZ(.055, .055, .5), "aluminio", mot, -.3, .72, 0);
for (const z of [-.2, -.067, .067, .2]) pieza("motor", tubo([[-.3, .76, z], [-.28, .85, z], [-.17, .8, z]], .021, 16), "aluminio", mot);
pieza("motor", cilZ(.042, .042, .09), "negro", mot, -.3, .72, .29);
pieza("motor", cilZ(.075, .075, .03), "acero", mot, .02, .42, -.32);
pieza("motor", cilZ(.045, .045, .03), "acero", mot, .15, .64, -.32);
pieza("motor", cilZ(.05, .05, .03), "acero", mot, -.07, .63, -.32);
pieza("motor", tubo([[.02,.345,-.335],[.095,.39,-.335],[.19,.63,-.335],[.16,.685,-.335],[-.07,.68,-.335],[-.115,.6,-.335],[-.07,.4,-.335]], .006, 90, true), "negro", mot);
pieza("motor", cilZ(.06, .06, .13), "aluminio", mot, .17, .62, -.24);

/* ================= CAJA Y PALIERES ================= */
const cj = grupo(auto, 1.55, 0, 0); separa(cj, -.15, .6, .9); ancla("caja", cj, -.06, .7, .52);
pieza("caja", cilZ(.14, .2, .26, 40), "aluminio", cj, -.02, .5, .43);
pieza("caja", RB(.3, .22, .16, .03), "aluminio", cj, -.12, .44, .56);
const ejeL = EJE_D - 1.55;
pieza("caja", cilZ(.022, .022, .14), "acero", cj, ejeL, .32, .6);
pieza("caja", cilZ(.022, .022, .36), "acero", cj, ejeL, .32, -.48);
pieza("caja", cilZ(.042, .03, .07), "negro", cj, ejeL, .32, .55);
pieza("caja", cilZ(.03, .042, .07), "negro", cj, ejeL, .32, -.33);

/* ================= RADIADOR ================= */
const rd = grupo(auto, 2.0, 0, 0); separa(rd, .95, .35, 0); ancla("radiador", rd, 0, .8, 0);
const panal = pieza("radiador", new THREE.BoxGeometry(.05, .36, 1.0), "aluminio", rd, 0, .56, 0);
panal.material.map = texAletas; panal.material.color.set(0xffffff); panal.material.needsUpdate = true;
for (const z of [-.53, .53]) pieza("radiador", RB(.07, .4, .06, .015), "negro", rd, 0, .56, z);
pieza("radiador", cilX(.17, .04, 40), "negro", rd, -.07, .56, 0);
for (let k = 0; k < 7; k++){ const a = k/7*Math.PI*2; const b = pieza("radiador", new THREE.BoxGeometry(.012, .15, .05), "negro", rd, -.1, .56 + Math.cos(a)*.085, Math.sin(a)*.085); b.rotation.x = a; b.rotation.y = .4; }
pieza("radiador", tubo([[0, .72, .35], [-.2, .82, .3], [-.42, .78, .18]], .024, 24), "negro", rd);

/* ================= BATERÍA ================= */
const bt = grupo(auto, 1.8, 0, -.5); separa(bt, .35, .9, -.6); ancla("bateria", bt, 0, .9, 0);
pieza("bateria", RB(.25, .18, .17, .015), "negro", bt, 0, .72, 0);
pieza("bateria", RB(.25, .028, .17, .01), "bat", bt, 0, .82, 0);
pieza("bateria", cilY(.018, .036), "rojo", bt, .08, .845, -.04);
pieza("bateria", cilY(.018, .036), "acero", bt, -.08, .845, -.04);
pieza("bateria", tubo([[.08, .86, -.04], [.02, .875, .1], [-.2, .82, .3]], .009, 20), "rojo", bt);

/* ================= ESCAPE ================= */
const es = grupo(auto); separa(es, 0, 0, 0); ancla("escape", es, -1.82, .36, .33);
for (const z of [-.2, -.067, .067, .2]) pieza("escape", tubo([[1.72, .76, z], [1.8, .74, z*.8], [1.84, .6, z*.3], [1.84, .52, 0]], .018, 20), "escape", es);
pieza("escape", tubo([[1.84, .52, 0], [1.83, .3, .04], [1.6, .17, .12], [1.0, .16, .15], [.2, .16, .18], [-.6, .17, .22], [-1.2, .2, .3], [-1.58, .23, .33]], .03, 180), "escape", es);
pieza("escape", cilX(.07, .34), "escape", es, .7, .165, .16);
pieza("escape", cilX(.06, .3), "escape", es, -.4, .175, .21);
pieza("escape", RB(.5, .15, .28, .05), "escape", es, -1.82, .24, .33);
pieza("escape", cilX(.032, .3), "acero", es, -2.18, .22, .4);

/* ================= TANQUE DE GASOLINA (sistema de combustible) ================= */
const tq = grupo(auto, -.78, 0, 0); separa(tq, 0, .35, 0); ancla("combustible", tq, 0, .3, 0);
pieza("combustible", RB(.56, .15, .8, .04), "negro", tq, 0, .3, 0);
/* tubo de llenado del tanque */
pieza("combustible", tubo([[-.5, .35, .35], [-.7, .55, .35], [-.85, .75, .3]], .025, 24), "negro", tq);

/* ================= INTERIOR (no seleccionable) ================= */
const it = grupo(auto); separa(it, 0, .85, 0);
for (const lado of [-1, 1]){
  pieza("interior", RB(.46, .12, .46, .04), "tela", it, .05, .48, lado*.38);
  const r = pieza("interior", RB(.12, .56, .46, .05), "tela", it, -.2, .78, lado*.38); r.rotation.z = .18;
}
pieza("interior", RB(.5, .12, 1.2, .04), "tela", it, -.85, .48, 0);
{ const r = pieza("interior", RB(.12, .52, 1.2, .05), "tela", it, -1.12, .77, 0); r.rotation.z = .2; }
pieza("interior", RB(.28, .2, 1.5, .05), "negro", it, .68, .86, 0);
{ const v = grupo(it, .42, .98, -.38); v.rotation.z = .45; const t = pieza("interior", new THREE.TorusGeometry(.16, .018, 10, 40), "negro", v); t.rotation.y = Math.PI/2; }

/* ================= interacción ================= */
const SEL = ORDEN.filter(id => P[id]);
const clicables = SEL.flatMap(id => P[id].meshes);
const AMARILLO = new THREE.Color(0xFFC524), ROJO = new THREE.Color(0xC9352B);
const VISTAS = {   // desde dónde mira la cámara a cada pieza (solo gasolina)
  motor:[[1, .85, .75], 4.4], combustible:[[-.78, .5, .8], 4.2], radiador:[[1.2, .55, .45], 4.2], escape:[[-.7, .45, 1], 4.8], bateria:[[.9, .9, -.9], 4],
};

/* puntos sobre el auto */
const capaPins = document.getElementById("pins"), pins = new Map();
SEL.forEach(id => {
  const b = document.createElement("button"); b.type = "button"; b.className = "pin";
  b.setAttribute("aria-label", PARTES[id].nombre); b.innerHTML = `<span>${PARTES[id].nombre}</span>`;
  b.addEventListener("click", () => window.ui?.elegirParte(id));
  capaPins.appendChild(b); pins.set(id, b);
});

let sel = new Set(), foco = null, autoGiro = !reducido;
let e = 0, eT = 0, b = 1, bT = 1;
const tv = new THREE.Vector3(), tv2 = new THREE.Vector3();

function rayos(on){ bT = on ? 0 : 1; window.ui?.estadoRayos(on); }
function enfocar(id){ const [d, dist] = VISTAS[id]; foco = { ancla:P[id].ancla, dir:new THREE.Vector3(...d).normalize(), dist:dist*(eT ? 1.45 : 1)*Math.max(1, zoom*1.1), vel:2.4 }; }
function inicial(vel = 2){
  const pos = vistaInicial(); if (eT){ pos.sub(VISTA0.tgt).multiplyScalar(1.25).add(VISTA0.tgt); pos.y += 1; }
  foco = { tgt:VISTA0.tgt.clone().add(new THREE.Vector3(0, eT ? .5 : 0, 0)), pos, vel };
}
window.auto3d = {
  seleccionar(ids, u = 0){
    sel = new Set(ids.filter(id => P[id]));
    sel.forEach(id => P[id].col.copy(u === 3 ? ROJO : AMARILLO));
    pins.forEach((el, id) => { el.classList.toggle("on", sel.has(id)); el.classList.toggle("u3", sel.has(id) && u === 3); });
    capaPins.classList.toggle("hay", sel.size > 0);
    if (sel.size){ rayos(true); autoGiro = false; enfocar([...sel][0]); } else { autoGiro = !reducido; inicial(); }
  },
  separar(on){ eT = on ? 1 : 0; if (sel.size) enfocar([...sel][0]); else inicial(); },
  rayos,
  reiniciar(){ this.seleccionar([]); eT = 0; rayos(true); autoGiro = !reducido; inicial(); },
};

controls.addEventListener("start", () => { foco = null; autoGiro = false; });

/* clic y puntero sobre piezas */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let abajo = null, hover = false;
const cv = renderer.domElement;
function fijarPtr(ev){ const r = cv.getBoundingClientRect(); ptr.set(((ev.clientX - r.left)/r.width)*2 - 1, -((ev.clientY - r.top)/r.height)*2 + 1); }
function tocada(){
  ray.setFromCamera(ptr, camera);
  const h = ray.intersectObjects(b > .5 ? [solido, ...clicables] : clicables, false)[0];
  return h && h.object !== solido ? h.object.userData.parte : null;
}
cv.addEventListener("pointerdown", ev => abajo = { x:ev.clientX, y:ev.clientY });
cv.addEventListener("pointerup", ev => {
  if (abajo && Math.hypot(ev.clientX - abajo.x, ev.clientY - abajo.y) < 6){ fijarPtr(ev); const id = tocada(); if (id) window.ui?.elegirParte(id); }
  abajo = null;
});
cv.addEventListener("pointermove", ev => { if (ev.pointerType === "mouse" && !ev.buttons){ fijarPtr(ev); hover = true; } });

/* tamaño */
let W = 1, H = 1;
function medir(){
  W = stage.clientWidth; H = stage.clientHeight;
  renderer.setSize(W, H, false);
  const asp = W/H; camera.aspect = asp;
  camera.fov = asp < .8 ? 40 : asp < 1.3 ? 34 : 30;
  zoom = asp < .8 ? 1.45 : asp < 1.3 ? 1.15 : 1;
  camera.updateProjectionMatrix();
}
new ResizeObserver(medir).observe(stage); medir();

/* entrada: la cámara se acerca y la carrocería pasa a rayos X */
if (reducido){ camera.position.copy(vistaInicial()); b = bT = 0; window.ui?.estadoRayos(true); }
else {
  camera.position.copy(vistaInicial()).sub(VISTA0.tgt).multiplyScalar(1.7).add(VISTA0.tgt); camera.position.y += 2;
  inicial(1.1);
  setTimeout(() => { if (bT === 1 && !sel.size) rayos(true); }, 2600);
}

/* ---------- cuadro a cuadro ---------- */
/* cambiar 'transparent' obliga a recompilar el material (si no, la opacidad se ignora) */
const transp = (m, on) => { if (m.transparent !== on){ m.transparent = on; m.needsUpdate = true; } };
const reloj = new THREE.Clock();
function cuadro(){
  const dt = Math.min(reloj.getDelta(), .05), t = reloj.elapsedTime;
  e += (eT - e)*Math.min(1, dt*3.2); const ee = e*e*(3 - 2*e);
  for (const x of EXP) x.obj.position.copy(x.base).addScaledVector(x.ex, ee);

  b += (bT - b)*Math.min(1, dt*2.6);
  matRayos.uniforms.uOp.value = 1 - b;
  matPintura.opacity = b; solido.visible = b > .01; transp(matPintura, b < .99); matPintura.depthWrite = b > .5;
  matLin.color.lerpColors(C_LIN_X, C_LIN_S, b); matLin.opacity = .6 - .25*b;

  const hay = sel.size > 0;
  for (const id in P){
    const p = P[id], on = sel.has(id);
    p.h += ((on ? 1 : 0) - p.h)*Math.min(1, dt*5); p.d += ((hay && !on ? 1 : 0) - p.d)*Math.min(1, dt*5);
    const brillo = p.h*(.22 + .12*Math.sin(t*3.5));
    for (const m of p.mats.values()){ m.emissive.copy(p.col); m.emissiveIntensity = brillo; m.opacity = 1 - .86*p.d; transp(m, p.d > .005); m.depthWrite = p.d < .4; }
  }

  if (foco){
    const tg = foco.ancla ? foco.ancla.getWorldPosition(tv) : tv.copy(foco.tgt);
    const ps = foco.ancla ? tv2.copy(tg).addScaledVector(foco.dir, foco.dist) : tv2.copy(foco.pos);
    const k = Math.min(1, dt*foco.vel);
    camera.position.lerp(ps, k); controls.target.lerp(tg, k);
    if (camera.position.distanceTo(ps) < .01 && controls.target.distanceTo(tg) < .01) foco = null;
  }
  controls.autoRotate = autoGiro && !foco && !hay;
  controls.update(dt);
  renderer.render(scene, camera);

  for (const [id, el] of pins){
    P[id].ancla.getWorldPosition(tv).project(camera);
    const vis = tv.z < 1 && Math.abs(tv.x) < 1.05 && Math.abs(tv.y) < 1.05;
    el.style.transform = `translate(${(tv.x + 1)/2*W}px, ${(1 - tv.y)/2*H}px)`;
    el.classList.toggle("fuera", !vis);
  }
  if (hover){ hover = false; cv.style.cursor = tocada() ? "pointer" : ""; }
}

new IntersectionObserver(([en]) => renderer.setAnimationLoop(en.isIntersecting ? cuadro : null)).observe(stage);
loader.remove();
stage.classList.add("listo");
window.ui?.listo();
