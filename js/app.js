const $ = s => document.querySelector(s);
const el = (tag, parent, props = {}) => parent.appendChild(Object.assign(document.createElement(tag), props));
const src = k => `assets/img/${k}.jpg`;
const money = n => n.toLocaleString("fr-FR") + " FCFA";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const all = Object.values(CONFIG.menu).flat();
const wa = text => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
const TAU = Math.PI * 2;

$("#promoText").textContent = CONFIG.promo;
$("#call").href = "tel:" + CONFIG.phone;
document.querySelectorAll(".wa").forEach(a => a.href = wa("Bonjour, je veux commander : "));
CONFIG.reviews.forEach(r => {
  const q = el("blockquote", $("#reviews"));
  el("p", q, {textContent: r.text}); el("b", q, {textContent: r.who});
});
all.forEach(d => el("img", $("#gallery"), {src: src(d.img), alt: d.name, loading: "lazy"}));
const orbit = all.map(d => el("img", $(".orbit"), {src: src(d.img), alt: ""}));
document.querySelectorAll(".band p").forEach(p => p.textContent = "Shawarma Burger Pizza Bubble Tea ".repeat(4));

/* Panier */
const cart = new Map();
function drawCart() {
  const lines = $("#lines"); lines.innerHTML = "";
  let total = 0; const list = [];
  cart.forEach((qty, d) => {
    total += qty * d.price; list.push(`${qty} x ${d.name}`);
    const row = el("div", lines);
    el("span", row, {textContent: `${qty} × ${d.name}`});
    const box = el("span", row);
    el("button", box, {textContent: "−", ariaLabel: "Retirer", onclick: () => change(d, -1)});
    el("button", box, {textContent: "+", ariaLabel: "Ajouter", onclick: () => change(d, 1)});
  });
  $("#cart").hidden = !cart.size;
  $("#cart summary").textContent = `Mon panier : ${money(total)} ▴`;
  $("#send").href = wa(`Bonjour, je veux commander : ${list.join(", ")} - Total : ${money(total)}. Mon quartier : ${$("#area").value}`);
}
function change(d, n) {
  const q = (cart.get(d) || 0) + n;
  q > 0 ? cart.set(d, q) : cart.delete(d);
  drawCart();
}
$("#area").oninput = drawCart;

/* Fiche produit : s'agrandit depuis la vignette */
const dialog = $("#product"), addBtn = dialog.querySelector(".add");
function openProduct(d, from) {
  dialog.querySelector("img").src = src(d.img);
  dialog.querySelector("img").alt = d.name;
  dialog.querySelector("h3").textContent = d.name;
  dialog.querySelector("p").textContent = d.desc;
  dialog.querySelector("strong").textContent = money(d.price);
  addBtn.textContent = "+ Ajouter";
  addBtn.onclick = () => { change(d, 1); addBtn.textContent = "Ajouté ✓ (en ajouter un autre)"; };
  dialog.showModal();
  if (calm) return;
  const a = from.getBoundingClientRect(), b = dialog.getBoundingClientRect();
  dialog.animate([
    {transform: `translate(${a.x + a.width/2 - b.x - b.width/2}px, ${a.y + a.height/2 - b.y - b.height/2}px) scale(${a.width / b.width})`, opacity: .3},
    {transform: "none", opacity: 1}
  ], {duration: 500, easing: "cubic-bezier(.2,.9,.2,1)"});
}
dialog.querySelector(".close").onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };

/* Roue du menu : de la droite vers la gauche */
const wheel = $("#wheel");
let cards = [], angle = 0, velocity = 0, born = 0;
function showCategory(name, button) {
  cards.forEach(c => c.node.remove());
  const items = CONFIG.menu[name];
  const count = Math.max(6, items.length * 2); // on répète les plats pour remplir le cercle
  cards = Array.from({length: count}, (_, i) => {
    const d = items[i % items.length];
    const node = el("button", wheel, {className: "card"});
    el("img", node, {src: src(d.img), alt: d.name, draggable: false});
    el("span", node, {textContent: d.name});
    const card = {node, d};
    node.onclick = () => { if (!dragged) openProduct(d, node); };
    return card;
  });
  angle = 0; born = performance.now();
  $("#cat").textContent = name;
  document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-selected", b === button));
  const pill = $(".tabs i");
  Object.assign(pill.style, {width: button.offsetWidth + "px", height: button.offsetHeight + "px", transform: `translate(${button.offsetLeft}px, ${button.offsetTop}px)`});
}
Object.keys(CONFIG.menu).forEach(name => {
  const b = el("button", $(".tabs"), {textContent: name, role: "tab"});
  b.onclick = () => showCategory(name, b);
});
const firstTab = () => { const b = $(".tabs [aria-selected=true]") || $(".tabs button"); showCategory(b.textContent, b); };
document.fonts.ready.then(firstTab);
addEventListener("resize", firstTab);

let lastX = null, startX = 0, dragged = false;
wheel.onpointerdown = e => { lastX = startX = e.clientX; dragged = false; velocity = 0; };
addEventListener("pointermove", e => {
  if (lastX === null) return;
  if (Math.abs(e.clientX - startX) > 8) dragged = true;
  velocity = (lastX - e.clientX) * .006; angle += velocity; lastX = e.clientX;
});
addEventListener("pointerup", () => lastX = null);
addEventListener("pointercancel", () => lastX = null);

/* Une seule boucle d'animation, uniquement transform et opacity */
let previous = 0;
function frame(now) {
  const step = Math.min(3, (now - previous) / 16.7); previous = now;
  const width = wheel.clientWidth, rx = Math.min(width * .38, 440);
  if (lastX === null && !dialog.open) {
    angle += (velocity + (calm ? 0 : .004)) * step;
    velocity *= Math.pow(.92, step);
  }
  const grow = calm ? 1 : 1 - Math.pow(1 - Math.min(1, (now - born) / 900), 3);
  cards.forEach((c, i) => {
    const t = i * TAU / cards.length - angle + (1 - grow) * 2;
    const depth = (Math.cos(t) + 1) / 2; // 1 = devant
    c.node.style.transform = `translate(-50%,-50%) translate(${Math.sin(t) * rx * grow}px, ${(depth - .5) * 170}px) scale(${(.45 + depth * .65) * grow})`;
    c.node.style.zIndex = Math.round(depth * 100);
    c.node.style.opacity = (.45 + depth * .55) * grow;
  });
  if (!calm) {
    const r = Math.min(innerWidth * .36, 250);
    orbit.forEach((img, i) => {
      const t = i * TAU / orbit.length - now / 5000;
      img.style.transform = `translate(${Math.sin(t) * r}px, ${Math.cos(t) * r * .45 - scrollY * .08}px) scale(${.7 + (Math.cos(t) + 1) * .28})`;
      img.style.zIndex = Math.round(Math.cos(t) * 10) + 10;
    });
    const band = $(".band").getBoundingClientRect();
    document.querySelectorAll(".band p").forEach(p => p.style.transform = `translateX(${(band.top - innerHeight) * Math.abs(p.dataset.speed) * (p.dataset.speed < 0 ? 1 : -1) - (p.dataset.speed > 0 ? 600 : 0)}px)`);
  } else orbit.forEach((img, i) => img.style.transform = `translate(${(i - 2.5) * 50}px, 0)`);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

const seen = new IntersectionObserver(list => list.forEach(e => e.isIntersecting && e.target.classList.add("in")), {threshold: .1});
document.querySelectorAll(".reveal").forEach(s => seen.observe(s));
