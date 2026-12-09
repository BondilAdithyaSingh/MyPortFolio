const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const progress = document.querySelector(".scroll-progress");
const navigation = [...document.querySelectorAll(".nav-links a")].map((link) => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));
const header = document.querySelector(".site-header");
let frameRequested = false;
let lastActive;

function updateNavigation() {
  frameRequested = false;
  const limit = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${limit > 0 ? Math.min(1, Math.max(0, window.scrollY / limit)) : 0})`;

  const marker = header.getBoundingClientRect().bottom + Math.min(130, window.innerHeight * .2);
  let active;
  for (const item of navigation) {
    if (item.section.getBoundingClientRect().top <= marker) active = item.link;
  }
  if (limit > 0 && window.scrollY >= limit - 2) active = navigation.at(-1).link;
  if (active === lastActive) return;
  lastActive?.removeAttribute("aria-current");
  active?.setAttribute("aria-current", "location");
  lastActive = active;
}

function scheduleNavigation() {
  if (frameRequested) return;
  frameRequested = true;
  window.requestAnimationFrame(updateNavigation);
}

window.addEventListener("scroll", scheduleNavigation, { passive: true });
window.addEventListener("resize", scheduleNavigation);
window.addEventListener("load", scheduleNavigation, { once: true });
scheduleNavigation();

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const entrances = new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (reducedMotion.matches) continue;
      target.animate([
        { opacity: .4, transform: "translateY(16px)" },
        { opacity: 1, transform: "translateY(0)" },
      ], { duration: 500, easing: "cubic-bezier(.2,.7,.3,1)" });
    }
  }, { threshold: .1 });
  for (const element of document.querySelectorAll(".hero > *, .section-head, .entry, .card, .project, .contact")) {
    entrances.observe(element);
  }
}

const monitor = document.querySelector(".monitor-panel");
const responseButtons = [...monitor.querySelectorAll("[data-status-code]")];
const result = monitor.querySelector("output");
monitor.hidden = false;

for (const button of responseButtons) {
  button.addEventListener("click", () => {
    const up = button.dataset.statusCode === "200";
    for (const option of responseButtons) option.setAttribute("aria-pressed", String(option === button));
    result.value = up ? "Operational" : "Outage";
    result.dataset.state = up ? "up" : "down";
    if (!reducedMotion.matches) {
      for (const animation of result.getAnimations()) animation.cancel();
      result.animate([
        { opacity: .45, transform: "translateY(4px)" },
        { opacity: 1, transform: "translateY(0)" },
      ], { duration: 220, easing: "ease-out" });
    }
  });
}

const dialog = document.querySelector(".project-dialog");
if (typeof dialog.showModal === "function") {
  const image = dialog.querySelector("img");
  const title = dialog.querySelector("h2");
  for (const link of document.querySelectorAll(".preview-link")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      title.textContent = link.closest("article").querySelector("h3").textContent;
      image.src = link.href;
      image.alt = link.querySelector("img").alt;
      dialog.showModal();
      if (!reducedMotion.matches) {
        dialog.animate([
          { opacity: .5, transform: "translateY(10px) scale(.985)" },
          { opacity: 1, transform: "translateY(0) scale(1)" },
        ], { duration: 220, easing: "ease-out" });
      }
    });
  }
}

const copyEmail = document.querySelector(".copy-email");
if (navigator.clipboard?.writeText) {
  const emailLink = document.querySelector(".contact a[href^='mailto:']");
  const feedback = document.querySelector(".copy-feedback");
  copyEmail.hidden = false;
  copyEmail.addEventListener("click", async () => {
    const email = emailLink.getAttribute("href").slice("mailto:".length);
    feedback.hidden = false;
    try {
      await navigator.clipboard.writeText(email);
      feedback.textContent = "Email address copied.";
    } catch {
      feedback.textContent = `Email address: ${email}`;
    }
  });
}

const gallery = document.querySelector(".gallery");
const railControls = document.querySelector(".rail-controls");
const back = railControls.querySelector('[data-direction="back"]');
const next = railControls.querySelector('[data-direction="next"]');
const galleryCards = [...gallery.querySelectorAll(".project")];

function cardStops() {
  const firstLeft = galleryCards[0].offsetLeft;
  const end = gallery.scrollWidth - gallery.clientWidth;
  const positions = galleryCards.map((card) => Math.min(end, card.offsetLeft - firstLeft));
  return [...new Set(positions)];
}

function updateRailControls() {
  back.disabled = gallery.scrollLeft <= 2;
  next.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 2;
}

function stepGallery(forward) {
  const stops = cardStops();
  const current = gallery.scrollLeft;
  const destination = forward
    ? stops.find((stop) => stop > current + 2)
    : stops.findLast((stop) => stop < current - 2);
  if (destination !== undefined) {
    gallery.scrollTo({ left: destination, behavior: reducedMotion.matches ? "instant" : "smooth" });
  }
}

back.addEventListener("click", () => stepGallery(false));
next.addEventListener("click", () => stepGallery(true));
gallery.addEventListener("scroll", updateRailControls, { passive: true });
window.addEventListener("resize", updateRailControls);
railControls.hidden = false;
updateRailControls();
