import { fetchMenu, makeId, normalizeImageUrl, formatPrice, escapeHtml } from "./api.js";

/* =========================
   DOM
========================= */
const elCatList = document.getElementById("catList");
const elCatRow  = document.getElementById("catRow");
const elGrid    = document.getElementById("grid");
const elStatus  = document.getElementById("status");
const elTitle   = document.getElementById("activeTitle");

/* Modal DOM */
const elModal      = document.getElementById("modal");
const elModalBox   = document.getElementById("modalBox");
const elModalClose = document.getElementById("modalClose");

const elModalCrumbs = document.getElementById("modalCrumbs");
const elModalImg    = document.getElementById("modalImg");
const elModalName   = document.getElementById("modalName");
const elModalDesc   = document.getElementById("modalDesc");
const elModalPrice  = document.getElementById("modalPrice");

/* =========================
   STATE
========================= */
let all = [];
let categories = [];
let activeCat = "";

/* =========================
   INIT
========================= */
init();

async function init(){
  try{
    elStatus.textContent = "Yuklanmoqda...";
    const raw = await fetchMenu();

    // _id: sheetda id bo‘lmasa ham ishlashi uchun
    all = raw.map((x, i) => ({
      ...x,
      _id: x.id ? String(x.id) : makeId(x, i)
    }));

    categories = [...new Set(all.map(x => String(x.category ?? "").trim()).filter(Boolean))];

    activeCat = categories[0] || "";
    elTitle.textContent = activeCat || "Menyu";
    elStatus.textContent = "";

    renderCategories();
    renderGrid();
    bindModalEvents();
  } catch (e) {
    console.error(e);
    elStatus.textContent = "Xatolik: API ishlamadi yoki internet yo‘q.";
  }
}

/* =========================
   CATEGORIES
========================= */
function renderCategories(){
  if (elCatList) elCatList.innerHTML = "";
  if (elCatRow)  elCatRow.innerHTML  = "";

  categories.forEach(cat => {
    if (elCatList) elCatList.appendChild(makeCatBtn(cat, "desktop"));
    if (elCatRow)  elCatRow.appendChild(makeCatBtn(cat, "mobile"));
  });
}

function makeCatBtn(cat, variant){
  const isActive = cat === activeCat;
  const b = document.createElement("button");

  if (variant === "desktop") {
    // biroz kattaroq + o‘qilishi yaxshi
    b.className =
      "w-full text-left px-3 py-2 rounded-2xl border transition text-sm " + 
      (isActive
        ? "bg-[#023D3B]/10 border-[#023D3B]/30 text-[#171717] font-semibold"
        : "bg-white border-black/10 hover:border-black/20 text-[#171717]");
  } else {
    // mobile chips
    b.className =
      "shrink-0 px-3 py-1.5 rounded-full border transition text-xs text-[13px] " +
      (isActive
        ? "bg-[#023D3B] text-white border-[#023D3B]"
        : "bg-white text-[#171717] border-black/15 hover:border-black/25");
  }

  b.textContent = cat;

  b.addEventListener("click", () => {
    activeCat = cat;
    elTitle.textContent = cat;

    renderCategories();
    renderGrid();
  });

  return b;
}

/* =========================
   GRID
========================= */
function renderGrid(){
  const items = all.filter(x => String(x.category ?? "").trim() === activeCat);

  elGrid.innerHTML = "";

  if (!items.length){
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
      "transition will-change-transform hover:-translate-y-1 hover:shadow-soft";

    card.innerHTML = `
      <div class="relative overflow-hidden">
        <img class="w-full aspect-[4/3] object-cover transition duration-300 group-hover:scale-105"
             src="${img}" alt="${escapeHtml(item.name || "")}"
             onerror="this.src='./assets/placeholder.jpg'">
      </div>

      <div class="p-3.5 md:p-4">
        <h3 class="text-[14px] md:text-[15px] font-medium text-[#371c06] leading-snug">
          ${escapeHtml(item.name || "")}
        </h3>

        <div class="mt-1 text-[12px] md:text-[13px] text-[#919191] leading-snug line-clamp-2 min-h-[34px]">
          ${escapeHtml(item.desc || "")}
        </div>

        <div class="mt-2 text-[15px] md:text-[16px] font-semibold text-[#371c06]">
          ${escapeHtml(price || "")}
        </div>

        <div class="mt-3">
          <button
            class="w-full inline-flex items-center justify-center px-3 py-2 rounded-full bg-[#1C524E]
                   text-white font-semibold text-[13px] md:text-sm hover:opacity-90"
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

  // modal open
  elGrid.querySelectorAll("[data-open-modal='1']").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = decodeURIComponent(btn.getAttribute("data-id"));
      const item = all.find(x => String(x._id) === String(id));
      openModal(item);
    });
  });
}

/* =========================
   MODAL (X + overlay + ESC)
========================= */
function bindModalEvents(){
  const close = () => closeModal();

  // 1) X bosilganda
  elModalClose.addEventListener("click", close);

  // 2) overlay (modalning tashqi joyi) bosilganda
  elModal.addEventListener("click", close);

  // 3) modal ichini bossang yopilmasin
  elModalBox.addEventListener("click", (e) => e.stopPropagation());

  // 4) ESC bilan
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !elModal.classList.contains("hidden")) close();
  });
}

function openModal(item){
  if (!item) return;

  // ===== Scrollbar width hisoblab layout siljimasin =====
  const sbw = window.innerWidth - document.documentElement.clientWidth;
  document.documentElement.style.setProperty("--sbw", `${sbw}px`);

  // scrollni bloklaymiz
  document.body.classList.add("modal-open");

  elModalCrumbs.textContent =
    `Asosiy • Menyu • ${String(item.category ?? "").trim() || ""}`;

  elModalImg.src = normalizeImageUrl(item.image_url);
  elModalImg.alt = item.name || "";

  elModalName.textContent = item.name || "";
  elModalDesc.textContent = item.desc || "";
  elModalPrice.textContent = formatPrice(item.price) || "";

  elModal.classList.remove("hidden");
}

function closeModal(){
  elModal.classList.add("hidden");

  // scrollni qayta yoqamiz
  document.body.classList.remove("modal-open");

  // scrollbar paddingni olib tashlaymiz
  document.documentElement.style.setProperty("--sbw", "0px");
}


setHeaderHeight();
window.addEventListener("resize", setHeaderHeight);

function setHeaderHeight(){
  const header = document.getElementById("siteHeader");
  if (!header) return;
  const h = header.getBoundingClientRect().height;
  document.documentElement.style.setProperty("--headerH", `${Math.ceil(h)}px`);
}

