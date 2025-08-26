// Home/gallery.js – DB-driven gallery with "reveal controls on image click"
const API_URL = '../Admin/php/gallery.php';
const UPLOADS_BASE = '../Admin/uploads/';

let state = {
  view: 'types',          // 'types' or 'floor'
  types: [],              // [{id, name, image}]
  floors: {},             // {'Floor 1': [{room, type, image}], ...}
  typeIndex: 0,
  floorName: null,
  floorIndex: 0
};

let controlsShown = false;         // NEW: buttons hidden until image is clicked

const $ = s => document.querySelector(s);
const $all = s => Array.from(document.querySelectorAll(s));
const imgUrl = f => f ? (UPLOADS_BASE + f).replace(/\/{2,}/g,'/') : '';

function setVisibility(el, on) {
  if (!el) return;
  el.style.visibility = on ? 'visible' : 'hidden';
  el.style.pointerEvents = on ? 'auto' : 'none';
}

function getCountForView() {
  if (state.view === 'types') return state.types.length;
  const list = state.floors[state.floorName] || [];
  return list.length;
}

function updateControlsVisibility() {
  // Always show controls in FLOOR view; in TYPES view only show after user clicks image
  const show = (state.view === 'floor') || controlsShown;
  setVisibility($('#nextButton'),  show && getCountForView() > 0);
  setVisibility($('#backButton'),  show && getCountForView() > 0);
  setVisibility($('#chooseFloorButton'), show && Object.keys(state.floors).length > 0);
}

function revealControls() {
  controlsShown = true;
  updateControlsVisibility();
}

async function fetchGallery() {
  try {
    const res = await fetch(API_URL, { cache: 'no-store' });
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message || 'Bad response');
    const data = json.data || {};

    state.types = (data.types || []).filter(x => x.image);
    state.floors = {};
    (data.floors || []).forEach(row => {
      const key = row.floor || 'Unknown';
      (state.floors[key] ||= []).push({ room: row.room || '', type: row.type || '', image: row.image || '' });
    });

    initUI();
  } catch (e) {
    console.error('Gallery fetch failed:', e);
    const t = $('#buildingTitle'); if (t) t.textContent = 'Failed to load data.';
  }
}

function initUI() {
  state.view = 'types';
  state.typeIndex = 0;
  state.floorName = null;
  state.floorIndex = 0;

  controlsShown = false;          // hide buttons initially
  updateControlsVisibility();
  render();
}

function render() {
  const mainImage = $('#mainImage');
  const titleEl   = $('#buildingTitle');
  if (!mainImage || !titleEl) return;

  if (state.view === 'types') {
    const it = state.types[state.typeIndex];
    if (it) {
      mainImage.src = imgUrl(it.image);
      mainImage.alt = it.name || 'Main';
      titleEl.textContent = it.name || 'Main';
    } else {
      mainImage.removeAttribute('src');
      titleEl.textContent = 'No main image';
    }

    // In TYPES view: clicking the image reveals controls
    mainImage.onclick = revealControls;
    updateControlsVisibility();

  } else if (state.view === 'floor') {
    const list = state.floors[state.floorName] || [];
    const it = list[state.floorIndex];

    if (it) {
      mainImage.src = imgUrl(it.image);
      mainImage.alt = it.room || state.floorName || 'Floor';
      titleEl.textContent = `${state.floorName || ''}${it.room ? ' — ' + it.room : ''}`.trim();
    } else {
      mainImage.removeAttribute('src');
      titleEl.textContent = state.floorName || 'Floor';
    }

    // In FLOOR view we keep controls visible; clicking image does nothing special
    mainImage.onclick = null;
    updateControlsVisibility();
  }
}

// Public handlers used by your HTML
window.showNextImage = function () {
  if (state.view === 'types') {
    if (!state.types.length) return;
    state.typeIndex = (state.typeIndex + 1) % state.types.length;
  } else {
    const list = state.floors[state.floorName] || [];
    if (!list.length) return;
    state.floorIndex = (state.floorIndex + 1) % list.length;
  }
  render();
};

window.showPreviousImage = function () {
  if (state.view === 'types') {
    if (!state.types.length) return;
    state.typeIndex = (state.typeIndex - 1 + state.types.length) % state.types.length;
  } else {
    const list = state.floors[state.floorName] || [];
    if (!list.length) return;
    state.floorIndex = (state.floorIndex - 1 + list.length) % list.length;
  }
  render();
};

window.loadFloorSelection = function () {
  const box = $('#floorButtonsContainer');
  if (!box) return;
  const floors = Object.keys(state.floors);
  if (!floors.length) return;

  box.innerHTML = floors.map(f => `<button class="floor-button" data-floor="${f}">${f}</button>`).join('');
  $all('#floorButtonsContainer .floor-button').forEach(btn => {
    btn.addEventListener('click', () => loadFloor(btn.getAttribute('data-floor')));
  });

  // Once user has revealed controls, leave them visible
  revealControls();
};

window.loadFloor = function (name) {
  state.view = 'floor';
  state.floorName = name;
  state.floorIndex = 0;
  render();
};

// Boot
document.addEventListener('DOMContentLoaded', fetchGallery);

// --- PATCH: make sure choose-floor works even without inline onclick ---
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('chooseFloorButton');
  if (btn) {
    btn.addEventListener('click', (e) => {
      e.preventDefault();   // stop form submit / page reload if inside a <form>
      if (typeof window.loadFloorSelection === 'function') {
        window.loadFloorSelection();
      }
    });
  }
});

// OPTIONAL: make the floor buttons container visible with display:flex
(function patchShowFloorsVisibility(){
  const orig = window.loadFloorSelection;
  window.loadFloorSelection = function () {
    const box = document.getElementById('floorButtonsContainer');
    if (!box) return;

    // build the buttons via original function if it exists
    if (typeof orig === 'function') orig();

    // ensure it's visible and clickable
    box.style.display = 'flex';
    box.style.visibility = 'visible';
    box.style.pointerEvents = 'auto';

    // helpful debug if no floors available
    const floors = Object.keys((window.state && window.state.floors) || {});
    if (!floors.length) {
      console.warn('No floors found. Make sure categories have floor, image, and status=enable.');
    }
  };
})();

// Helper: first item that actually has an image
function firstIndexWithImage(list) {
  for (let i = 0; i < list.length; i++) {
    if (list[i] && list[i].image) return i;
  }
  return -1;
}

window.loadFloorSelection = function () {
  const box = document.getElementById('floorButtonsContainer');
  if (!box) return;

  const floors = Object.keys(state.floors || {});
  if (!floors.length) {
    console.warn('No floors found. Ensure categories have floor, image, and status=enable.');
    return;
  }

  // Build buttons
  box.innerHTML = floors
    .map(f => `<button class="floor-button" data-floor="${f}">${f}</button>`)
    .join('');

  // Make visible
  box.style.display = 'flex';
  box.style.flexWrap = 'wrap';
  box.style.gap = '8px';
  box.style.visibility = 'visible';
  box.style.pointerEvents = 'auto';

  // Bind clicks
  Array.from(box.querySelectorAll('.floor-button')).forEach(btn => {
    btn.addEventListener('click', () => window.loadFloor(btn.dataset.floor));
  });

  // If you’re using the “reveal controls on image click” variant:
  if (typeof revealControls === 'function') revealControls();
  if (typeof updateControlsVisibility === 'function') updateControlsVisibility();
};

window.loadFloor = function (name) {
  state.view = 'floor';
  state.floorName = name;

  const list = (state.floors && state.floors[name]) ? state.floors[name] : [];
  const idx = firstIndexWithImage(list);

  if (idx === -1) {
    const title = document.getElementById('buildingTitle');
    const img = document.getElementById('mainImage');
    if (title) title.textContent = `${name} — no images`;
    if (img) img.removeAttribute('src');
  } else {
    state.floorIndex = idx;   // show the first valid category image
    render();
  }

  // Hide the floor list after choosing
  const box = document.getElementById('floorButtonsContainer');
  if (box) { box.style.display = 'none'; box.innerHTML = ''; }

  if (typeof updateControlsVisibility === 'function') updateControlsVisibility();
};

