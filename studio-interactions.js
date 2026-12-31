/* Cult UI references: Text Animate, Copy Button, Feature Sticky Section.
   Native browser implementation, keeping the static site and existing controls. */
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canAnimate = () => !reduced.matches && !navigator.connection?.saveData;
  const animations = new Set();
  function remember(animation) {
    animations.add(animation);
    animation.finished
      .catch(() => {})
      .finally(() => animations.delete(animation));
  }
  function syncMotion() {
    if (canAnimate()) return;
    for (const animation of animations) animation.cancel();
    animations.clear();
  }
  reduced.addEventListener("change", syncMotion);
  navigator.connection?.addEventListener("change", syncMotion);

  // The original heading remains one semantic, selectable title, with real line breaks.
  const headings = document.querySelectorAll(
    ".universe .section-heading h2, .process-intro h2, .footer-signature h2",
  );
  if ("IntersectionObserver" in window) {
    const reveals = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          reveals.unobserve(entry.target);
          if (!canAnimate() || !entry.target.animate) continue;
          entry.target
            .querySelectorAll(".title-part")
            .forEach((part, index) => {
              remember(
                part.animate(
                  [
                    {
                      opacity: 0,
                      transform: "translateY(.4em)",
                      clipPath: "inset(95% -3% -15% -3%)",
                    },
                    {
                      opacity: 1,
                      transform: "translateY(0)",
                      clipPath: "inset(-15% -3% -15% -3%)",
                    },
                  ],
                  {
                    duration: 620,
                    delay: index * 90,
                    easing: "cubic-bezier(.22, 1, .36, 1)",
                    fill: "backwards",
                  },
                ),
              );
            });
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -24px 0px" },
    );
    for (const heading of headings) {
      for (const node of [...heading.childNodes]) {
        if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
          const part = document.createElement("b");
          part.className = "title-part";
          node.replaceWith(part);
          part.append(node);
        } else if (
          node.nodeType === Node.ELEMENT_NODE &&
          node.tagName !== "BR"
        ) {
          node.classList.add("title-part");
        }
      }
      heading.closest(".section-heading")?.classList.add("has-title-reveal");
      reveals.observe(heading);
    }
  }

  const status = document.createElement("span");
  status.className = "studio-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");
  document.body.append(status);
  const copyIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2"/></svg>';
  const doneIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
  function legacyCopy(value, trigger) {
    const buffer = document.createElement("textarea");
    buffer.className = "copy-buffer";
    buffer.value = value;
    buffer.readOnly = true;
    buffer.tabIndex = -1;
    buffer.setAttribute("aria-label", "Dato de contacto para copiar");
    document.body.append(buffer);
    try {
      buffer.focus({ preventScroll: true });
      buffer.select();
      if (!document.execCommand("copy")) throw Error("Clipboard unavailable");
    } finally {
      buffer.remove();
      trigger.focus({ preventScroll: true });
    }
  }
  function copyButton(value, label, compact = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = compact
      ? "copy-contact copy-contact-icon"
      : "copy-contact";
    button.dataset.copyValue = value;
    button.setAttribute("aria-label", `Copiar ${label}: ${value}`);
    button.innerHTML =
      copyIcon + `<span>${compact ? "Copiar" : `Copiar ${label}`}</span>`;
    const original = button.innerHTML;
    let timer;
    button.addEventListener("click", async () => {
      if (button.getAttribute("aria-busy") === "true") return;
      clearTimeout(timer);
      button.classList.remove("is-copied", "has-copy-feedback");
      delete button.dataset.copyFeedback;
      button.setAttribute("aria-busy", "true");
      status.textContent = "";
      try {
        try {
          if (!navigator.clipboard?.writeText) throw Error("Use fallback");
          await navigator.clipboard.writeText(value);
        } catch {
          legacyCopy(value, button);
        }
        button.innerHTML = doneIcon + "<span>Copiado</span>";
        button.classList.add("is-copied");
        button.dataset.copyFeedback = "Copiado";
        status.textContent = `${label === "email" ? "Email" : "Teléfono"} copiado: ${value}`;
        if (canAnimate())
          remember(
            button
              .querySelector("svg")
              .animate(
                [{ transform: "scale(.75)" }, { transform: "scale(1)" }],
                { duration: 180, easing: "ease-out" },
              ),
          );
      } catch {
        button.innerHTML = copyIcon + "<span>Reintentar</span>";
        button.dataset.copyFeedback = "No se pudo copiar";
        status.textContent =
          "No pudimos copiar el dato. Podés seleccionarlo y copiarlo manualmente.";
      } finally {
        button.removeAttribute("aria-busy");
        button.classList.add("has-copy-feedback");
        timer = setTimeout(() => {
          button.innerHTML = original;
          button.classList.remove("is-copied", "has-copy-feedback");
          delete button.dataset.copyFeedback;
        }, 2400);
      }
    });
    return button;
  }
  for (const link of document.querySelectorAll(
    ".contact-direct.contact-channel-card, .contact-email.contact-channel-card",
  )) {
    const email = link.matches(".contact-email");
    const value = email ? link.getAttribute("href").slice(7) : "11 6717-2341";
    const row = document.createElement("div");
    row.className = "contact-channel-row";
    link.before(row);
    row.append(link, copyButton(value, email ? "email" : "teléfono", true));
  }
  for (const phone of document.querySelectorAll(".footer-phone")) {
    const small = phone.querySelector("small");
    if (!small) continue;
    const meta = document.createElement("div");
    meta.className = "contact-copy-meta";
    small.before(meta);
    meta.append(small, copyButton("11 6717-2341", "teléfono", true));
  }
  for (const mail of document.querySelectorAll(".footer-mail")) {
    mail.after(copyButton(mail.getAttribute("href").slice(7), "email"));
  }

  const process = document.querySelector(".process");
  if (!process || !("IntersectionObserver" in window)) return;
  const desktop = matchMedia("(min-width: 1101px) and (min-height: 740px)");
  const steps = [...process.querySelectorAll(".process-steps article")];
  const frames = [...process.querySelectorAll(".process-frame")];
  const caption = process.querySelector(".process-photo figcaption");
  let observer;
  let frameRequest = 0;
  function activate(index) {
    const request = ++frameRequest;
    for (const [i, step] of steps.entries())
      step.classList.toggle("is-current-step", i === index);
    const commit = () => {
      if (request !== frameRequest) return;
      for (const [i, frame] of frames.entries()) {
        frame.classList.toggle("is-active", i === index);
        frame.setAttribute("aria-hidden", String(i !== index));
      }
      caption.textContent = frames[index].dataset.caption;
    };
    const photo = frames[index].querySelector("img");
    if (photo.complete && photo.naturalWidth) commit();
    else {
      photo.loading = "eager";
      photo
        .decode()
        .then(commit)
        .catch(() => {});
    }
  }
  function syncStory() {
    observer?.disconnect();
    const enabled = desktop.matches && !navigator.connection?.saveData;
    process.classList.toggle("has-step-story", enabled);
    activate(enabled ? 0 : 2);
    if (!enabled) return;
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) activate(steps.indexOf(entry.target));
      },
      { rootMargin: "-28% 0px -46% 0px", threshold: 0 },
    );
    steps.forEach((step) => observer.observe(step));
  }
  desktop.addEventListener("change", syncStory);
  navigator.connection?.addEventListener("change", syncStory);
  syncStory();
})();
