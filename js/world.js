const hero = document.querySelector(".hero");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const avatar = document.getElementById("avatar");
const create = (parent, cls) => {
  const el = document.createElement("div");
  el.className = cls;
  parent.append(el);
  return el;
};

// Each cuboid uses the six faces from the 64 x 64 skin and its matching outer layer.
const rig = create(avatar, "rig");
const body = create(rig, "body3d");
function part(name, x, y, w, h, d, u, v, outerU, outerV) {
  const box = create(body, "part " + name);
  Object.assign(box.style, {
    width: w * 8 + "px",
    height: h * 8 + "px",
    left: x * 8 + "px",
    top: y * 8 + "px",
  });
  function face(a, b, tx, ty, transform, light = 1) {
    const side = create(box, "face");
    const pos = (i, j) => `${-8 * (i + tx)}px ${-8 * (j + ty)}px`;
    Object.assign(side.style, {
      width: a * 8 + "px",
      height: b * 8 + "px",
      left: (w - a) * 4 + "px",
      top: (h - b) * 4 + "px",
      backgroundPosition: pos(outerU, outerV) + "," + pos(u, v),
      transform,
      filter: "brightness(" + light + ")",
    });
    return side;
  }
  const front = face(w, h, d, d, `translateZ(${d * 4}px)`);
  face(w, h, d * 2 + w, d, `rotateY(180deg) translateZ(${d * 4}px)`, 0.84);
  face(d, h, 0, d, `rotateY(-90deg) translateZ(${w * 4}px)`, 0.86);
  face(d, h, d + w, d, `rotateY(90deg) translateZ(${w * 4}px)`, 0.76);
  face(w, d, d, 0, `rotateX(90deg) translateZ(${h * 4}px)`, 1.25);
  face(w, d, d + w, 0, `rotateX(-90deg) translateZ(${h * 4}px)`, 0.7);
  return front;
}
part("chest", 4, 8, 8, 12, 4, 16, 16, 16, 32);
part("arm left", 0, 8, 4, 12, 4, 40, 16, 40, 32);
part("arm right", 12, 8, 4, 12, 4, 32, 48, 48, 48);
part("leg left", 4, 20, 4, 12, 4, 0, 16, 0, 32);
part("leg right", 8, 20, 4, 12, 4, 16, 48, 0, 48);
const face = part("head", 4, 0, 8, 8, 8, 0, 0, 32, 0);
create(face, "lids");
const skin = new Image();
skin.onload = () => {
  avatar.classList.add("ready");
  new ResizeObserver(() =>
    avatar.style.setProperty("--size", avatar.clientHeight / 256),
  ).observe(avatar);
};
skin.src = "assets/mayagoated.png";

const flies = hero.querySelector(".flies");
for (let i = 0; i < 19; i++) {
  const dot = create(flies, "firefly");
  dot.style.cssText = `left:${(i * 47) % 100}%;top:${(i * 31) % 100}%;animation-delay:-${i * 0.67}s;animation-duration:${3 + (i % 5)}s`;
}
let frame = 0,
  mouse;
function track() {
  frame = 0;
  const r = hero.getBoundingClientRect();
  if (reduced.matches || r.bottom <= 0) return;
  const x = mouse ? mouse.clientX / innerWidth - 0.5 : 0;
  const y = mouse ? (mouse.clientY - r.top) / r.height - 0.5 : 0;
  hero.style.setProperty("--dx", x * 26 + "px");
  hero.style.setProperty(
    "--dy",
    y * 11 + Math.min(28, Math.max(0, -r.top * 0.08)) + "px",
  );
  const head = face.getBoundingClientRect();
  if (mouse) {
    const angle = (v) => Math.atan(v / 430) * 30 + "deg";
    body.style.setProperty(
      "--yaw",
      angle(mouse.clientX - head.left - head.width / 2),
    );
    body.style.setProperty(
      "--pitch",
      angle(head.top + head.height / 2 - mouse.clientY),
    );
  }
}
function queue() {
  if (!frame) frame = requestAnimationFrame(track);
}
hero.addEventListener(
  "pointermove",
  (event) => {
    if (event.pointerType === "touch" || reduced.matches) return;
    mouse = event;
    queue();
  },
  { passive: true },
);
hero.addEventListener("pointerleave", () => {
  mouse = null;
  body.style.removeProperty("--yaw");
  body.style.removeProperty("--pitch");
  queue();
});
window.addEventListener("scroll", queue, { passive: true });

const toast = document.getElementById("toast");
const captionEl = document.getElementById("toast-caption");
const titleEl = document.getElementById("toast-title");
const countEl = document.getElementById("achievement-count");
const emptyEl = document.getElementById("achievement-empty");
const entriesEl = document.getElementById("achievement-entries");
const unlocked = new Set();
let timeout, animation;
export function notify(text, caption = "Achievement unlocked") {
  if (!unlocked.has(text)) {
    unlocked.add(text);
    const entry = document.createElement("li");
    const badge = document.createElement("span");
    badge.className = "achievement-check";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = "✓";
    const label = document.createElement("span");
    label.textContent = text;
    entry.append(badge, label);
    entriesEl.append(entry);
    emptyEl.hidden = true;
    countEl.textContent = unlocked.size + " unlocked";
  }
  captionEl.textContent = caption;
  titleEl.textContent = text;
  toast.classList.add("visible");
  animation?.cancel();
  if (!reduced.matches) {
    animation = toast
      .querySelector(".achievement-shine")
      .animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
        duration: 2800,
        easing: "linear",
        fill: "forwards",
      });
  }
  clearTimeout(timeout);
  timeout = setTimeout(() => toast.classList.remove("visible"), 2800);
}
avatar.onclick = () => {
  if (rig.classList.contains("jump")) return;
  rig.classList.add("jump");
  notify("Secret handshake!");
  setTimeout(() => rig.classList.remove("jump"), 1150);
};
const visits = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      visits.unobserve(e.target);
      notify(e.target.dataset.badge);
    }
  },
  { rootMargin: "0px 0px -12% 0px" },
);
for (const [id, label] of Object.entries({
  work: "Library explorer",
  about: "Behind the scenes",
  contact: "Let’s build something",
})) {
  const heading = document.querySelector("#" + id + " h2");
  heading.dataset.badge = label;
  visits.observe(heading);
}
