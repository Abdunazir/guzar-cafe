import { fetchMenu, makeId, normalizeImageUrl, formatPrice, escapeHtml } from "./api.js";

/* DOM */
const elCatList = document.getElementById("catList");
const elCatRow = document.getElementById("catRow");
const elCatGrid = document.getElementById("catGrid");
const elGrid = document.getElementById("grid");
const elStatus = document.getElementById("status");
const elTitle = document.getElementById("activeTitle");

/* Modal DOM */
const elModal = document.getElementById("modal");
const elModalBox = document.getElementById("modalBox");
const elModalClose = document.getElementById("modalClose");
const elModalCrumbs = document.getElementById("modalCrumbs");
const elModalImg = document.getElementById("modalImg");
const elModalName = document.getElementById("modalName");
const elModalDesc = document.getElementById("modalDesc");
const elModalPrice = document.getElementById("modalPrice");

/* STATE */
let all = [];
let categories = [];
let activeCat = "";

function isTabletView() {
  return window.matchMedia("(min-width: 768px) and (max-width: 1023px)").matches;
}

/* INIT */
init();

async function init() {
  try {
    elStatus.textContent = "Yuklanmoqda...";
    const raw = await fetchMenu();

    all = raw.map((x, i) => ({
      ...x,
      _id: x.id ? String(x.id) : makeId(x, i)
    }));

    categories = [...new Set(all.map(x => String(x.category ?? "").trim()).filter(Boolean))];

    activeCat = window.innerWidth < 1024 ? "" : (categories[0] || "");
    elTitle.textContent = "Menyu";
    elStatus.textContent = "";

    renderCategories();
    renderGrid();
    bindModalEvents();
  } catch (e) {
    console.error(e);
    elStatus.textContent = "Xatolik: API ishlamadi yoki internet yo‘q.";
  }
}

/* CATEGORIES */
function renderCategories() {
  if (elCatList) elCatList.innerHTML = "";
  if (elCatRow) elCatRow.innerHTML = "";
  if (elCatGrid) elCatGrid.innerHTML = "";

  categories.forEach((cat) => {
    if (elCatList) elCatList.appendChild(makeCatBtn(cat, "desktop"));
    if (elCatRow) elCatRow.appendChild(makeCatBtn(cat, "mobile"));
    if (elCatGrid) elCatGrid.appendChild(makeCatBtn(cat, "tablet"));
  });
}

function makeCatBtn(cat, variant) {
  const b = document.createElement("button");
  const isActive = cat === activeCat;

  if (variant === "desktop") {
    b.className =
      "w-full text-left px-4 py-3 rounded-2xl border transition " +
      (isActive
        ? "bg-[#1C524E] text-white border-[#1C524E] font-semibold"
        : "bg-white border-black/10 hover:border-black/20 text-[#171717]");
  } else if (variant === "mobile") {
    b.className =
  "shrink-0 px-4 py-2 rounded-full border transition text-sm duration-300 " +
  (isActive
    ? "bg-[#1C524E] text-white border-[#1C524E]"
    : "bg-white text-[#171717] border-black/15 hover:border-black/25");
  } else {
    b.className =
      "w-full max-w-[160px] px-4 py-3 rounded-2xl border text-sm md:text-base transition " +
      (isActive
        ? "bg-[#1C524E] text-white border-[#1C524E] font-semibold"
        : "bg-white border-black/10 hover:border-black/25 text-[#171717]");
  }

  b.textContent = cat;

  b.addEventListener("click", () => {
    activeCat = cat;
    elTitle.textContent = "Menyu";
    renderCategories();
    renderGrid();
  });

  return b;
}

/* GRID */
function renderGrid() {
  if (window.innerWidth < 1024 && !activeCat) {
  elGrid.innerHTML = "";
  return;
}

  const items = all.filter(
    x => String(x.category ?? "").trim().toLowerCase() === String(activeCat ?? "").trim().toLowerCase()
  );

  elGrid.innerHTML = "";

  if (!items.length) {
    elGrid.innerHTML = `
      <div class="col-span-full text-sm text-[#919191] p-6 bg-white rounded-3xl border border-black/10">
        Bu bo‘limda hozircha mahsulot yo‘q.
      </div>
    `;
    return;
  }

  items.forEach(item => {
    const img = normalizeImageUrl(item.image_url);
    const price = formatPrice(item.price);

    const card = document.createElement("article");
    card.className =
      "group bg-white rounded-3xl border border-black/12 overflow-hidden " +
      "transition-all duration-500 ease-out will-change-transform hover:-translate-y-1 hover:shadow-soft";;

    card.innerHTML = `
      <div class="relative overflow-hidden">
        <img class="w-full aspect-[4/3] object-cover transition-transform duration-500 ease-out group-hover:scale-105"
             src="${img}" alt="${escapeHtml(item.name || "")}"
             onerror="this.src='./assets/placeholder.jpg'">
      </div>

      <div class="p-3.5 md:p-4">
        <h3 class="text-[14px] md:text-[15px] font-medium text-[#371c06] leading-snug">
          ${escapeHtml(item.name || "")}
        </h3>

        <div class="mt-1 text-[12px] md:text-[13px] text-[#919191] leading-snug line-clamp-2 min-h-[34px]">
          ${escapeHtml(item.description || "")}
        </div>

        <div class="mt-2 text-[15px] md:text-[16px] font-semibold text-[#371c06]">
          ${escapeHtml(price || "")}
        </div>

        <div class="mt-3">
          <button
            class="w-full inline-flex items-center justify-center px-3 py-2 rounded-full bg-[#1C524E] text-white font-semibold text-[13px] md:text-sm hover:opacity-90"
            data-open-modal="1"
            data-id="${encodeURIComponent(item._id)}"
          >
            Batafsil
          </button>
        </div>
      </div>
    `;

    elGrid.appendChild(card);
  });

  elGrid.querySelectorAll("[data-open-modal='1']").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = decodeURIComponent(btn.getAttribute("data-id"));
      const item = all.find(x => String(x._id) === String(id));
      openModal(item);
    });
  });
}

/* MODAL */
function bindModalEvents() {
  const close = () => closeModal();

  elModalClose.addEventListener("click", close);
  elModal.addEventListener("click", close);
  elModalBox.addEventListener("click", (e) => e.stopPropagation());

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !elModal.classList.contains("hidden")) close();
  });
}

function openModal(item) {
  if (!item) return;

  const sbw = window.innerWidth - document.documentElement.clientWidth;
  document.documentElement.style.setProperty("--sbw", `${sbw}px`);
  document.body.classList.add("modal-open");

  elModalCrumbs.textContent = `Asosiy • Menyu • ${String(item.category ?? "").trim() || ""}`;
  elModalImg.src = normalizeImageUrl(item.image_url);
  elModalImg.alt = item.name || "";
  elModalName.textContent = item.name || "";
  elModalDesc.textContent = item.description || "";
  elModalPrice.textContent = formatPrice(item.price) || "";

  elModal.classList.remove("hidden");
}

function closeModal() {
  elModal.classList.add("hidden");
  document.body.classList.remove("modal-open");
  document.documentElement.style.setProperty("--sbw", "0px");
}

/* HEADER HEIGHT */
setHeaderHeight();
window.addEventListener("resize", setHeaderHeight);

function setHeaderHeight() {
  const header = document.getElementById("siteHeader");
  if (!header) return;
  const h = header.getBoundingClientRect().height;
  document.documentElement.style.setProperty("--headerH", `${Math.ceil(h)}px`);
}