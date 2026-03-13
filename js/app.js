import { fetchMenu, fetchPhoneSetting, makeId, normalizeImageUrl, formatPrice, escapeHtml } from "./api.js";

/* DOM */
const elCatList = document.getElementById("catList");
const elGrid = document.getElementById("grid");
const elStatus = document.getElementById("status");
const elTitle = document.getElementById("activeTitle");
const elWelcomeBlock = document.getElementById("welcomeBlock");
const elCatMobileGridWrap = document.getElementById("catMobileGridWrap");
const elCatMobileGrid = document.getElementById("catMobileGrid");
const elCatMobileRowWrap = document.getElementById("catMobileRowWrap");
const elCatMobileRow = document.getElementById("catMobileRow");
const elNavPhone = document.getElementById("navPhone");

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

    // mobile + tablet: boshida category tanlanmagan
    // desktop: birinchi category avtomatik
    activeCat = window.innerWidth < 1024 ? "" : (categories[0] || "");

    updateTitle();
    elStatus.textContent = "";

    renderCategories();
    renderGrid();
    await loadPhoneNumber();
    bindModalEvents();
  } catch (e) {
    console.error(e);
    elStatus.textContent = "Xatolik: API ishlamadi yoki internet yo‘q.";
  }
}

async function loadPhoneNumber() {
  if (!elNavPhone) return;

  const { data, error } = await fetchPhoneSetting();

  if (error || !data?.value) return;

  const phoneText = data.value.trim();
  const phoneHref = "tel:" + phoneText.replace(/\s+/g, "");

  elNavPhone.textContent = phoneText;
  elNavPhone.href = phoneHref;
}

/* HELPERS */
function updateTitle() {
  elTitle.textContent = "Taomnoma";

  if (!elWelcomeBlock) return;

  if (activeCat) {
    elWelcomeBlock.classList.add("hidden");
  } else {
    elWelcomeBlock.classList.remove("hidden");
  }
}


/* CATEGORIES */
function renderCategories() {
  if (elCatList) elCatList.innerHTML = "";
  if (elCatMobileGrid) elCatMobileGrid.innerHTML = "";
  if (elCatMobileRow) elCatMobileRow.innerHTML = "";

  // desktop sidebar har doim ishlaydi
  categories.forEach((cat) => {
    if (elCatList) elCatList.appendChild(makeCatBtn(cat, "desktop"));
  });

  // mobile/tablet behavior
  if (window.innerWidth < 1024) {
    if (!activeCat) {
      // grid ko‘rinish
      if (elCatMobileGridWrap) elCatMobileGridWrap.classList.remove("hidden");
      if (elCatMobileRowWrap) elCatMobileRowWrap.classList.add("hidden");

      categories.forEach((cat) => {
        if (elCatMobileGrid) elCatMobileGrid.appendChild(makeCatBtn(cat, "mobileGrid"));
      });
    } else {
      // scroll row ko‘rinish
      if (elCatMobileGridWrap) elCatMobileGridWrap.classList.add("hidden");
      if (elCatMobileRowWrap) elCatMobileRowWrap.classList.remove("hidden");

      categories.forEach((cat) => {
        if (elCatMobileRow) elCatMobileRow.appendChild(makeCatBtn(cat, "mobileRow"));
      });
    }
  } else {
    // desktopda ikkalasini ham yashiramiz
    if (elCatMobileGridWrap) elCatMobileGridWrap.classList.add("hidden");
    if (elCatMobileRowWrap) elCatMobileRowWrap.classList.add("hidden");
  }
}

function makeCatBtn(cat, variant) {
  const b = document.createElement("button");
  const isActive =
    String(cat).trim().toLowerCase() === String(activeCat || "").trim().toLowerCase();

  if (variant === "desktop") {
    b.className =
      "w-full text-left px-4 py-3 rounded-2xl border transition-all duration-300 " +
      (isActive
        ? "bg-[#1C524E] text-white border-[#1C524E] font-semibold"
        : "bg-white border-black/10 hover:border-black/20 text-[#171717]");
  } else if (variant === "mobileGrid") {
    // tanlanmagan paytdagi grid
    b.className =
      "w-full px-4 py-3 rounded-2xl border text-sm font-medium transition-all duration-300 " +
      (isActive
        ? "bg-[#1C524E] text-white border-[#1C524E]"
        : "bg-white text-[#171717] border-black/10 hover:border-black/20");
  } else {
    // tanlangandan keyingi scroll row
    b.className =
      "shrink-0 px-4 py-2 rounded-full border text-sm font-medium transition-all duration-300 whitespace-nowrap " +
      (isActive
        ? "bg-[#1C524E] text-white border-[#1C524E]"
        : "bg-white text-[#171717] border-black/10 hover:border-black/20");
  }

  b.textContent = cat;

  b.addEventListener("click", () => {
    activeCat =
      String(activeCat || "").trim().toLowerCase() === String(cat).trim().toLowerCase()
        ? ""
        : cat;

    updateTitle();
    renderCategories();
    renderGrid();
  });

  return b;
}

/* GRID */
function renderGrid() {
  // mobile + tablet: tanlanmaguncha mahsulot chiqmasin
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
      "transition-all duration-700 ease-out will-change-transform hover:-translate-y-1 hover:shadow-soft";

    card.innerHTML = `
      <div class="relative overflow-hidden">
        <img class="w-full aspect-[4/3] object-cover transition-transform duration-700 ease-out group-hover:scale-105"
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
            class="w-full inline-flex items-center justify-center px-3 py-2 rounded-full bg-[#1C524E] text-white font-semibold text-[13px] md:text-sm hover:opacity-90 transition duration-300"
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
window.addEventListener("resize", () => {
  setHeaderHeight();

  // ekran o‘lchami o‘zgarsa:
  // desktopga o‘tsa va activeCat bo‘sh bo‘lsa birinchi categoryni ochamiz
  if (window.innerWidth >= 1024 && !activeCat && categories.length) {
    activeCat = categories[0];
  }

  // mobile/tabletga qaytsa title/grid update qilamiz
  updateTitle();
  renderCategories();
  renderGrid();
});

function setHeaderHeight() {
  const header = document.getElementById("siteHeader");
  if (!header) return;
  const h = header.getBoundingClientRect().height;
  document.documentElement.style.setProperty("--headerH", `${Math.ceil(h)}px`);
}