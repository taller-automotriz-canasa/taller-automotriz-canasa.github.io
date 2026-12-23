/* Taller Automotriz Canaza
   ------------------------------------------------------------
   PARA EDITAR
   1. WHATSAPP: número con código de país, sin + ni espacios.
   2. HORARIO: hora de apertura y cierre de cada día (8.5 = 8:30).
   3. UBICACION: las coordenadas del taller, por ejemplo
      "-17.9700,-67.1100". En Google Maps, deja presionado el dedo
      sobre el taller y cópialas. Con eso aparecen el mapa y la ruta.
      Vacío = el botón pide la ubicación por WhatsApp.
   4. OPINIONES: agrega aquí opiniones REALES de clientes, con su
      permiso. Mientras la lista esté vacía, no se muestra ninguna.
   ------------------------------------------------------------ */
const WHATSAPP = "59167937042";

/* 0 = domingo, 1 = lunes … 6 = sábado. null = cerrado */
const HORARIO = { 0:null, 1:[8,18], 2:[8,18], 3:[8,18], 4:[8,18], 5:[8,18], 6:[8.5,15] };

const UBICACION = "";

const OPINIONES = [
  // { nombre:"Nombre del cliente", auto:"Toyota Corolla", estrellas:5, texto:"Lo que escribió el cliente." },
];

const $ = id => document.getElementById(id);
const wa = msg => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
const celular = () => matchMedia("(max-width:860px)").matches;

document.querySelectorAll(".js-wa").forEach(a => { a.href = wa(a.dataset.msg); a.target = "_blank"; a.rel = "noopener"; });

if (UBICACION){
  const u = encodeURIComponent(UBICACION);
  $("mapa").src = `https://www.google.com/maps?q=${u}&z=17&output=embed`; $("mapa").hidden = false;
  document.querySelectorAll(".js-mapa").forEach(a => { a.href = `https://www.google.com/maps/dir/?api=1&destination=${u}`; a.textContent = a.dataset.ruta; });
}

/* ---------- menú del celular ---------- */
const menu = $("menu"), abrirMenu = $("abrirMenu");
const ponerMenu = on => { menu.classList.toggle("abierto", on); abrirMenu.setAttribute("aria-expanded", on); abrirMenu.textContent = on ? "Cerrar" : "Menú"; };
abrirMenu.addEventListener("click", () => ponerMenu(!menu.classList.contains("abierto")));
menu.addEventListener("click", e => { if (e.target.closest("a")) ponerMenu(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("abierto")){ ponerMenu(false); abrirMenu.focus(); } });

/* ---------- horario de hoy, con la hora de Bolivia (UTC-4) ---------- */
{
  const DIAS = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
  const bo = new Date(Date.now() - 4*3600e3), dia = bo.getUTCDay(), hora = bo.getUTCHours() + bo.getUTCMinutes()/60;
  const reloj = n => `${Math.floor(n)}:${n % 1 ? "30" : "00"}`;
  const h = HORARIO[dia];
  if (h && hora < h[1]){
    $("hoy").textContent = `Hoy ${DIAS[dia]} de ${reloj(h[0])} a ${reloj(h[1])}`;
  } else {
    let n = 1; while (n < 7 && !HORARIO[(dia + n) % 7]) n++;
    const sig = (dia + n) % 7;
    $("hoy").textContent = `Abrimos ${n === 1 ? "mañana" : "el"} ${DIAS[sig]} a las ${reloj(HORARIO[sig][0])}`;
  }
}

/* ---------- opiniones ---------- */
if (OPINIONES.length){
  OPINIONES.forEach(o => {
    const li = document.createElement("li"), est = document.createElement("p"), txt = document.createElement("p"), nom = document.createElement("strong");
    est.className = "estrellas"; est.textContent = "★".repeat(o.estrellas) + "☆".repeat(5 - o.estrellas);
    est.setAttribute("role", "img"); est.setAttribute("aria-label", `${o.estrellas} de 5 estrellas`);
    txt.textContent = o.texto; nom.textContent = o.auto ? `${o.nombre}, ${o.auto}` : o.nombre;
    li.append(est, txt, nom); $("listaOpiniones").append(li);
  });
  $("opinionesLista").hidden = false;
}

/* ---------- ¿qué le pasa a tu auto? ---------- */
const PARTES = {
  motor:       { nombre:"Motor e inyectores", texto:"Aquí se quema la gasolina. Los inyectores la echan y las bujías la encienden.", senales:["Se prende la luz del motor","Tironea o pierde fuerza","Sale humo por el escape"], servicio:"Limpieza de inyectores" },
  combustible: { nombre:"Tanque y bomba de gasolina", texto:"La bomba lleva la gasolina desde el tanque hasta el motor. Si está débil, al motor no le llega suficiente.", senales:["Le cuesta arrancar","Tironea al acelerar","No tiene fuerza en las subidas"], servicio:"Bomba de gasolina" },
  radiador:    { nombre:"Radiador", texto:"Enfría el motor para que no se recaliente.", senales:["Sube la aguja de temperatura","Hay un charco de color bajo el auto","Olor dulce al apagar el motor"], servicio:"No sé, quiero que lo revisen" },
  escape:      { nombre:"Tubo de escape", texto:"Por aquí salen los gases del motor. Si huele a gasolina, el motor no la está quemando bien.", senales:["Hace mucho ruido al acelerar","Huele a gases dentro del auto","Sale humo negro"], servicio:"Revisión con escáner" },
  bateria:     { nombre:"Batería", texto:"Da la corriente para arrancar. La medimos para saber si el problema es la batería o la gasolina.", senales:["Le cuesta arrancar en la mañana","Las luces alumbran poco","Hace clic y no arranca"], servicio:"Revisión con escáner" },
};
const ORDEN = ["motor","combustible","radiador","escape","bateria"];
window.TALLER = { PARTES, ORDEN };

const FALLAS = [
  { txt:"Le cuesta arrancar", u:2, p:["combustible","motor"], causas:["Inyectores sucios","Bomba de gasolina débil","Bujías gastadas"], consejo:"Si en la mañana tarda en arrancar pero después anda bien, suelen ser los inyectores o las bujías.", serv:"Limpieza de inyectores" },
  { txt:"Tironea al acelerar", u:2, p:["combustible","motor"], causas:["Un inyector echa menos gasolina que los otros","Filtro de gasolina tapado","Bujías o bobinas fallando"], consejo:"Revisamos primero los inyectores y las bujías.", serv:"Limpieza de inyectores" },
  { txt:"Tiembla cuando está parado", u:2, p:["motor","combustible"], causas:["Inyectores sucios","Bujías gastadas","Un sensor del motor fallando"], consejo:"Si al acelerar deja de temblar, lo más común es que sean los inyectores.", serv:"Limpieza de inyectores" },
  { txt:"Gasta mucha gasolina", u:1, p:["combustible","motor"], causas:["Filtro de aire sucio","Inyectores que echan gasolina de más","Bujías gastadas"], consejo:"No es urgente, pero mientras más esperes, más gastas en gasolina.", serv:"Limpieza de inyectores" },
  { txt:"No tiene fuerza en subida", u:2, p:["combustible","motor"], causas:["Bomba de gasolina débil","Filtro de gasolina tapado","Inyectores sucios"], consejo:"Medimos primero la bomba y después los inyectores.", serv:"Bomba de gasolina" },
  { txt:"Se prendió la luz del motor", u:2, p:["motor"], causas:["Un sensor que está fallando","Bujías o inyectores con problemas","Tapa de gasolina mal cerrada"], consejo:"Si la luz parpadea, no aceleres fuerte y tráelo cuanto antes.", serv:"Revisión con escáner" },
  { txt:"Bota humo negro", u:2, p:["escape","combustible"], causas:["Inyectores que echan gasolina de más","Filtro de aire muy tapado","Sensor de oxígeno dañado"], consejo:"El humo negro es gasolina que no se quemó bien.", serv:"Limpieza de inyectores" },
  { txt:"Huele a gasolina", u:3, p:["combustible","escape"], causas:["Fuga en una manguera","Un inyector que gotea","Tanque o tapa en mal estado"], consejo:"Puede ser una fuga y es peligroso. No fumes cerca y no lo uses hasta que lo revisemos.", serv:"No sé, quiero que lo revisen" },
  { txt:"Se calienta el motor", u:3, p:["radiador","motor"], causas:["Le falta agua o refrigerante","Bomba de agua o termostato dañado","Ventilador que no funciona"], consejo:"Para y apaga el motor. Si sigues manejando, se puede dañar la culata.", serv:"No sé, quiero que lo revisen" },
];
const URGENCIA = { 1:"Puede esperar unos días", 2:"Tráelo pronto", 3:"Es urgente" };

const info = $("info"), infoInicial = info.innerHTML;
let ultima = null;   // lo elegido, por si el auto 3D todavía no cargó
const mostrar = (ids, u) => { ultima = [ids, u]; window.auto3d?.seleccionar(ids, u); };
const desmarcar = () => document.querySelectorAll(".opciones button").forEach(b => b.setAttribute("aria-pressed", "false"));
const lista = items => `<ul>${items.map(c => `<li>${c}</li>`).join("")}</ul>`;
const botones = msg => `<a class="btn btn-amarillo" href="${wa(msg)}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true"><use href="#i-wa"/></svg>Consultar por WhatsApp</a><button type="button" class="enlace" data-limpiar>Volver a empezar</button>`;
const bajarAlAuto = () => { if (celular()) $("stage").scrollIntoView({ block:"start" }); };

function ponerServicio(serv, detalle){
  const f = $("form"); f.servicio.value = serv;
  if (detalle && (!f.detalle.value || FALLAS.some(x => x.txt === f.detalle.value))) f.detalle.value = detalle;
}
function elegirParte(id){
  const p = PARTES[id];
  desmarcar(); $("listaPiezas").querySelector(`[data-id="${id}"]`).setAttribute("aria-pressed", "true");
  info.className = "info";
  info.innerHTML = `<h3>${p.nombre}</h3><p>${p.texto}</p><h4>Señales de que está fallando</h4>${lista(p.senales)}${botones(`Hola, quisiera que revisen esto de mi auto: ${p.nombre.toLowerCase()}.`)}`;
  ponerServicio(p.servicio); mostrar([id], 0);
}
function elegirFalla(f, boton){
  desmarcar(); boton.setAttribute("aria-pressed", "true");
  info.className = `info u${f.u}`;
  info.innerHTML = `<p class="urgencia">${URGENCIA[f.u]}</p><h3>${f.txt}</h3><h4>Puede ser por</h4>${lista(f.causas)}<p class="consejo">${f.consejo}</p>${botones(`Hola, mi auto tiene este problema: ${f.txt.toLowerCase()}. Quisiera traerlo para que lo revisen.`)}<small>Es solo una idea general. Para estar seguros hay que revisar el auto en el taller.</small>`;
  ponerServicio(f.serv, f.txt); mostrar(f.p, f.u);
}
function limpiar(){ desmarcar(); info.className = "info"; info.innerHTML = infoInicial; mostrar([], 0); }

function opcion(ul, texto, alTocar, id){
  const li = document.createElement("li"), b = document.createElement("button");
  b.type = "button"; b.textContent = texto; b.setAttribute("aria-pressed", "false"); if (id) b.dataset.id = id;
  b.addEventListener("click", () => { alTocar(b); bajarAlAuto(); });
  li.append(b); ul.append(li);
}
FALLAS.forEach(f => opcion($("listaFallas"), f.txt, b => elegirFalla(f, b)));
ORDEN.forEach(id => opcion($("listaPiezas"), PARTES[id].nombre, () => elegirParte(id), id));
info.addEventListener("click", e => { if (e.target.closest("[data-limpiar]")) limpiar(); });

const pestanas = [$("tabS"), $("tabP")];
function pestana(i){ pestanas.forEach((t, k) => { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; $(t.getAttribute("aria-controls")).hidden = k !== i; }); }
pestanas.forEach((t, i) => {
  t.addEventListener("click", () => pestana(i));
  t.addEventListener("keydown", e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft"){ pestana(1 - i); pestanas[1 - i].focus(); } });
});
document.querySelectorAll("[data-parte]").forEach(b => b.addEventListener("click", () => {
  pestana(1); elegirParte(b.dataset.parte); $(celular() ? "stage" : "auto").scrollIntoView();
}));

/* controles del auto 3D */
const bRayos = $("btnRayos"), bSep = $("btnSeparar"), bReset = $("btnReset");
const separar = on => { bSep.setAttribute("aria-pressed", on); bSep.textContent = on ? "Juntar piezas" : "Separar piezas"; };
bRayos.addEventListener("click", () => window.auto3d?.rayos(bRayos.getAttribute("aria-pressed") !== "true"));
bSep.addEventListener("click", () => { const on = bSep.getAttribute("aria-pressed") !== "true"; separar(on); window.auto3d?.separar(on); });
bReset.addEventListener("click", () => { limpiar(); separar(false); window.auto3d?.reiniciar(); });

/* js/auto3d.js llama a estas funciones */
window.ui = {
  elegirParte: id => { pestana(1); elegirParte(id); },
  estadoRayos: on => bRayos.setAttribute("aria-pressed", on),
  listo: () => { [bRayos, bSep, bReset].forEach(b => b.disabled = false); if (ultima?.[0].length) window.auto3d.seleccionar(...ultima); },
};
/* el 3D pesa: se descarga solo al acercarse a esa parte */
const cargar3d = new IntersectionObserver(([en]) => {
  if (!en.isIntersecting) return;
  cargar3d.disconnect();
  import("./auto3d.js?v=3").catch(() => { const l = $("loader"); if (l) l.textContent = "No se pudo cargar el auto en 3D. Igual puedes elegir una falla y ver qué puede ser."; });
}, { rootMargin:"500px" });
cargar3d.observe($("stage"));

/* ---------- video: se mueve solo cuando está a la vista ---------- */
if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
  new IntersectionObserver(([en]) => { const v = $("video"); if (en.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold:.4 }).observe($("video"));

/* ---------- fotos ---------- */
const TOTAL_FOTOS = 34;
const principales = [...document.querySelectorAll("#fotos figure")].map(f => ({ src:f.querySelector("img").getAttribute("src"), alt:f.querySelector("img").alt, texto:f.querySelector("figcaption").textContent }));
const galeria = Array.from({ length:TOTAL_FOTOS }, (_, i) => ({ src:`img/galeria/taller-${String(i + 1).padStart(2, "0")}.webp`, alt:`Trabajo en el taller, foto ${i + 1}`, texto:`Foto ${i + 1} de ${TOTAL_FOTOS}` }));
const verMas = $("verMas"), masFotos = $("masFotos");
verMas.textContent = `Ver ${TOTAL_FOTOS} fotos más`;
verMas.addEventListener("click", () => {
  const abrir = masFotos.hidden;
  if (abrir && !masFotos.children.length) galeria.forEach((f, i) => {
    const b = document.createElement("button"), im = new Image(1000, 750);
    b.type = "button"; im.loading = "lazy"; im.src = f.src; im.alt = f.alt;
    b.append(im); b.addEventListener("click", () => abrirVisor(galeria, i)); masFotos.append(b);
  });
  masFotos.hidden = !abrir; verMas.setAttribute("aria-expanded", abrir);
  verMas.textContent = abrir ? "Mostrar menos fotos" : `Ver ${TOTAL_FOTOS} fotos más`;
  if (!abrir) $("taller").scrollIntoView();
});
document.querySelectorAll("#fotos button").forEach((b, i) => b.addEventListener("click", () => abrirVisor(principales, i)));

const visor = $("visor");
let vLista = [], vI = 0;
const pintar = () => { const f = vLista[vI]; $("visorImg").src = f.src; $("visorImg").alt = f.alt; $("visorTexto").textContent = f.texto; };
const mover = d => { vI = (vI + d + vLista.length) % vLista.length; pintar(); };
function abrirVisor(l, i){ vLista = l; vI = i; pintar(); visor.showModal(); }
$("visorCerrar").addEventListener("click", () => visor.close());
$("visorAnt").addEventListener("click", () => mover(-1));
$("visorSig").addEventListener("click", () => mover(1));
visor.addEventListener("keydown", e => { if (e.key === "ArrowLeft") mover(-1); if (e.key === "ArrowRight") mover(1); });

/* ---------- formulario: abre WhatsApp con el mensaje escrito ---------- */
$("form").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target, nombre = f.nombre.value.trim(), auto = f.auto.value.trim(), detalle = f.detalle.value.trim();
  if (!nombre || !auto){
    $("error").textContent = !nombre ? "Falta tu nombre." : "Falta la marca y el modelo de tu auto.";
    (!nombre ? f.nombre : f.auto).focus(); return;
  }
  $("error").textContent = "";
  window.open(wa(`Hola, soy ${nombre}.\nMi auto: ${auto}.\nNecesito: ${f.servicio.value}.${detalle ? `\nLo que noto: ${detalle}` : ""}`), "_blank", "noopener");
});
