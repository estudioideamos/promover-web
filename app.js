const categories = {
  textil: {
    title: "Textil",
    image: "textil",
    description:
      "Indumentaria que lleva tu identidad. Desarrollamos cada prenda desde la moldería hasta los detalles de terminación, según tu proyecto.",
    tags: ["Indumentaria", "Identidad de marca", "Moldería propia"],
  },
  marroquineria: {
    title: "Marroquinería",
    image: "cuero",
    description:
      "Bolsos y accesorios para acompañar todos los días. Diseñamos piezas funcionales y cuidadas que llevan la identidad de tu empresa.",
    tags: ["Bolsos y accesorios", "Desarrollo a medida", "Funcionalidad"],
  },
  especiales: {
    title: "Desarrollos especiales",
    image: "objetos",
    description:
      "Tu idea, con su propia forma. Integramos diseño, moldería y fabricación en una propuesta para tu empresa, campaña o evento.",
    tags: ["Diseño a medida", "Fabricación propia", "Proyectos especiales"],
  },
  boligrafos: {
    title: "Bolígrafos",
    image: "boligrafos",
    description:
      "Un detalle cotidiano que lleva tu marca. Explorá propuestas de escritura para tus acciones de comunicación y regalos empresarios.",
    tags: ["Escritura", "Regalos empresarios", "Comunicación"],
  },
  promociones: {
    gallery: ["assets/cooler-promover.webp", "assets/promociones.webp"],
    title: "Conservadoras y accesorios",
    image: "cooler-promover",
    sourceUrl: "https://www.instagram.com/promover.marketing/p/DesRZU7D8re/",
    description:
      "Tu marca, en cada salida. Conservadoras y accesorios pensados para tu público, tu campaña y el mensaje que querés transmitir.",
    tags: ["Acciones de marca", "Eventos", "Campañas"],
  },
  hogar: {
    gallery: ["assets/asado-promover.webp", "assets/hogar.webp"],
    title: "Hogar y tiempo libre",
    image: "asado-promover",
    sourceUrl: "https://www.instagram.com/promover.marketing/p/De0FTsCDjHV/",
    description:
      "Tu marca también acompaña los buenos momentos. Objetos útiles para disfrutar en casa, al aire libre y en compañía.",
    tags: ["Vida cotidiana", "Tiempo libre", "Regalos"],
  },
  sustentable: {
    title: "Sustentable",
    image: "sustentable",
    description:
      "Objetos reutilizables y materiales elegidos para acompañar tu marca. Desarrollamos una propuesta según tu proyecto.",
    tags: ["Reutilizables", "Selección de materiales", "Propuestas a medida"],
  },
};
const nav = document.querySelector("#navigation");
const header = document.querySelector(".header");
const sectionLinks = [...nav.querySelectorAll("[data-nav]")];
const navigationTargets = sectionLinks.map((link) => ({
  link,
  section: document.querySelector(link.hash),
}));
let navigationFrame = 0;
function syncNavigation() {
  navigationFrame = 0;
  // Batch geometry reads before attribute writes; no layout read during startup.
  const states = navigationTargets.map(({ link, section }) => {
    const rect = section?.getBoundingClientRect();
    return { link, active: rect && rect.top <= 140 && rect.bottom > 140 };
  });
  header.classList.toggle("scrolled", scrollY > 20);
  for (const { link, active } of states) {
    if (active && link.getAttribute("aria-current") !== "location")
      link.setAttribute("aria-current", "location");
    else if (!active && link.hasAttribute("aria-current"))
      link.removeAttribute("aria-current");
  }
}
function scheduleNavigation() {
  if (!navigationFrame) navigationFrame = requestAnimationFrame(syncNavigation);
}
addEventListener("scroll", scheduleNavigation, { passive: true });
addEventListener("resize", scheduleNavigation);
addEventListener("pageshow", () => {
  if (scrollY > 20) scheduleNavigation();
});
const dialog = document.querySelector("#category-dialog");
let lastCategory;
const categoryButtons = [...document.querySelectorAll("[data-category]")];
let categoryIndex = 0;
const detailMotion = matchMedia("(prefers-reduced-motion: reduce)");
const detailAnimations = new Map();
function openProductSheet(button) {
  const origin = button
    .querySelector(".category-photo")
    ?.getBoundingClientRect();
  dialog.showModal();
  document.body.classList.add("locked");
  if (detailMotion.matches || navigator.connection?.saveData) return;
  const target = dialog.getBoundingClientRect();
  const clamp = (value) => Math.max(-80, Math.min(80, value));
  const x = origin
    ? clamp(origin.x + origin.width / 2 - target.x - target.width / 2)
    : 0;
  const y = origin
    ? clamp(origin.y + origin.height / 2 - target.y - target.height / 2)
    : 24;
  const animation = dialog.animate(
    [
      { opacity: 0, transform: `translate(${x}px, ${y}px) scale(.94)` },
      { opacity: 1, transform: "translate(0, 0) scale(1)" },
    ],
    { duration: 420, easing: "cubic-bezier(.22, 1, .36, 1)" },
  );
  detailAnimations.set(dialog, animation);
  animation.finished
    .then(() => {
      if (detailAnimations.get(dialog) === animation)
        detailAnimations.delete(dialog);
    })
    .catch(() => {});
}
function fadeProduct(element, direction = 0) {
  detailAnimations.get(element)?.cancel();
  if (!dialog.open || detailMotion.matches || navigator.connection?.saveData)
    return;
  const animation = element.animate(
    [
      { opacity: 0.35, transform: `translateX(${direction * 24}px)` },
      { opacity: 1, transform: "translateX(0)" },
    ],
    { duration: 280, easing: "cubic-bezier(.22, 1, .36, 1)" },
  );
  detailAnimations.set(element, animation);
  animation.finished
    .then(() => {
      if (detailAnimations.get(element) === animation)
        detailAnimations.delete(element);
    })
    .catch(() => {});
}
document
  .querySelector("#dialog-image")
  .addEventListener("load", (event) =>
    fadeProduct(event.target, Number(event.target.dataset.direction) || 0),
  );
function syncDetailMotion() {
  if (detailMotion.matches || navigator.connection?.saveData) {
    for (const animation of detailAnimations.values()) animation.cancel();
    detailAnimations.clear();
  }
}
detailMotion.addEventListener("change", syncDetailMotion);
navigator.connection?.addEventListener("change", syncDetailMotion);
document.querySelectorAll("[data-category]").forEach((button) =>
  button.addEventListener("click", () => {
    lastCategory = button;
    renderCategory(categoryButtons.indexOf(button));
    openProductSheet(button);
  }),
);
function renderCategory(index, announce = false, direction = 0) {
  categoryIndex = (index + categoryButtons.length) % categoryButtons.length;
  const c = categories[categoryButtons[categoryIndex].dataset.category];
  const source = document.querySelector("#dialog-source");
  source.hidden = !c.sourceUrl;
  if (c.sourceUrl) source.href = c.sourceUrl;
  else source.removeAttribute("href");
  document.querySelector("#dialog-title").textContent = c.title;
  document.querySelector("#dialog-description").textContent = c.description;
  const img = document.querySelector("#dialog-image");
  detailAnimations.get(img)?.cancel();
  img.dataset.direction = direction;
  img.src = `assets/${c.image}.webp`;
  dialog
    .querySelector(".product-visual")
    .style.setProperty("--product-scene", `url("assets/${c.image}.webp")`);
  img.alt = `Imagen ilustrativa de ${c.title}`;
  document.querySelector("#dialog-tags").replaceChildren(
    ...c.tags.map((t) => {
      const s = document.createElement("span");
      s.textContent = t;
      return s;
    }),
  );
  document.querySelector("#dialog-cta").href =
    "https://wa.me/5491167172341?text=" +
    encodeURIComponent(
      `Hola Promover, quiero solicitar un presupuesto para ${c.title}.`,
    );
  for (const [selector, step, label] of [
    ["[data-product-previous]", -1, "anterior"],
    ["[data-product-next]", 1, "siguiente"],
  ]) {
    const adjacent =
      categories[
        categoryButtons[
          (categoryIndex + step + categoryButtons.length) %
            categoryButtons.length
        ].dataset.category
      ];
    dialog
      .querySelector(selector)
      .setAttribute("aria-label", `Producto ${label}: ${adjacent.title}`);
    dialog.querySelector(`${selector} .pager-preview`).textContent =
      adjacent.title;
  }
  document.querySelector("#dialog-announcement").textContent = announce
    ? c.title
    : "";
  if (announce) fadeProduct(dialog.querySelector(".dialog-copy"), direction);
  dialog.dispatchEvent(
    new CustomEvent("productchange", {
      detail: {
        title: c.title,
        photos: c.gallery || [`assets/${c.image}.webp`],
      },
    }),
  );
}
dialog
  .querySelector("[data-product-previous]")
  .addEventListener("click", () => renderCategory(categoryIndex - 1, true, -1));
dialog
  .querySelector("[data-product-next]")
  .addEventListener("click", () => renderCategory(categoryIndex + 1, true, 1));
dialog.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    renderCategory(categoryIndex + direction, true, direction);
  }
});
document
  .querySelector(".dialog-close")
  .addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }
});
dialog.addEventListener("close", () => {
  for (const animation of detailAnimations.values()) animation.cancel();
  detailAnimations.clear();
  document.body.classList.remove("locked");
  lastCategory?.focus({ preventScroll: true });
});
document.querySelector("#year").textContent = new Date().getFullYear();
const logos = document.querySelector("#client-logos");
const group = logos.querySelector(".logo-group");
const loopObserver = new IntersectionObserver(
  (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    const clone = group.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    clone.querySelectorAll("img").forEach((img) => (img.alt = ""));
    logos.append(clone);
    logos.classList.add("loop-ready");
    loopObserver.disconnect();
  },
  { rootMargin: "600px 0px" },
);
loopObserver.observe(logos);
const logoWindow = document.querySelector(".logo-window");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function syncMotionPreference() {
  if (reducedMotion.matches) {
    logoWindow.tabIndex = 0;
  } else {
    logoWindow.removeAttribute("tabindex");
  }
}
syncMotionPreference();
reducedMotion.addEventListener("change", syncMotionPreference);
const floatingContact = document.querySelector(".floating-contact");
floatingContact.inert = true;
const visibility = new Map([
  ["inicio", true],
  ["contacto", false],
  ["footer", false],
  ["universo", false],
]);
const contactSection = document.querySelector("#contacto");
function syncContactBackground() {
  contactSection.classList.toggle(
    "background-active",
    Boolean(
      visibility.get("contacto") &&
      !document.hidden &&
      !navigator.connection?.saveData,
    ),
  );
}
document.addEventListener("visibilitychange", syncContactBackground);
navigator.connection?.addEventListener("change", syncContactBackground);
const contactObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      visibility.set(entry.target.id || "footer", entry.isIntersecting);
    syncContactBackground();
    const show =
      !visibility.get("inicio") &&
      !visibility.get("contacto") &&
      !visibility.get("footer");
    floatingContact.classList.toggle("shown", show);
    floatingContact.classList.toggle("compact", visibility.get("universo"));
    floatingContact.inert = !show;
  },
  { rootMargin: "-80px 0px 0px 0px" },
);
for (const selector of [
  "#inicio",
  "#contacto",
  ".footer-editorial",
  "#universo",
])
  contactObserver.observe(document.querySelector(selector));
if (
  "IntersectionObserver" in window &&
  !matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          observer.unobserve(e.target);
        }
      }),
    { threshold: 0.08 },
  );
  document
    .querySelectorAll(
      ".section-heading,.category,.manufacture-copy,.clients-heading,.process-steps article,.contact-main",
    )
    .forEach((el, index) => {
      if (el.classList.contains("category"))
        el.style.setProperty("--delay", `${(index % 3) * 70}ms`);
      observer.observe(el);
    });
}
