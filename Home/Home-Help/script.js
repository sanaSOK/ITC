
// Frontend-only gallery using window.MOCK_DATA (no fetch, no backend)
const $ = (s) => document.querySelector(s);
const $all = (s) => Array.from(document.querySelectorAll(s));

let state = {
  view: 'types',      // 'types' or 'floor'
  types: [],          // array of {id, name, image}
  floors: {},         // map: floorName -> [{room, type, image}]
  typeIndex: 0,
  floorName: null,
  floorIndex: 0
};

let controlsShown = false; // buttons hidden until user clicks the image on 'types' view

function hydrateFromMock() {
  const data = window.MOCK_DATA || { types: [], floors: [] };
  state.types = (data.types || []).filter(x => x.image);
  state.floors = {};
  (data.floors || []).forEach(row => {
    const key = row.floor || 'Unknown';
    (state.floors[key] ||= []).push({ room: row.room || '', type: row.type || '', image: row.image || '' });
  });
}

function setVisibility(el, on) {
  if (!el) return;
  el.classList.toggle('hidden', !on);
  // Also toggle display for floor container so layout is clean
  if (el.id === 'floorButtonsContainer') {
    el.style.display = on ? 'flex' : 'none';
  }
}

function getCountForView() {
  if (state.view === 'types') return state.types.length;
  const list = state.floors[state.floorName] || [];
  return list.length;
}

function updateControlsVisibility() {
  // In 'types' view, only show controls AFTER image click. In 'floor' view, show them.
  const show = (state.view === 'floor') || controlsShown;
  setVisibility($('#nextButton'), show && getCountForView() > 0);
  setVisibility($('#backButton'), show && getCountForView() > 0);
  setVisibility($('#chooseFloorButton'), show && Object.keys(state.floors).length > 0);
}

function revealControls() {
  controlsShown = true;
  updateControlsVisibility();
}

function render() {
  const mainImage = $('#mainImage');
  const titleEl   = $('#buildingTitle');

  if (state.view === 'types') {
    const it = state.types[state.typeIndex];
    if (it) {
      mainImage.src = it.image;
      mainImage.alt = it.name || 'Main';
      titleEl.textContent = it.name || 'Main';
    } else {
      mainImage.removeAttribute('src');
      titleEl.textContent = 'No main image';
    }

    // Click image to reveal controls
    mainImage.onclick = revealControls;
    // Hide floor list if visible
    setVisibility($('#floorButtonsContainer'), false);
    updateControlsVisibility();
  }
  else if (state.view === 'floor') {
    const list = state.floors[state.floorName] || [];
    const it = list[state.floorIndex];

    if (it) {
      mainImage.src = it.image;
      mainImage.alt = it.room || state.floorName || 'Floor';
      titleEl.textContent = `${state.floorName || ''}${it.room ? ' — ' + it.room : ''}`.trim();
    } else {
      mainImage.removeAttribute('src');
      titleEl.textContent = state.floorName || 'Floor';
    }

    mainImage.onclick = null;
    updateControlsVisibility();
  }

  // Optional dynamic labels
  const backBtn   = $('#backButton');
  const nextBtn   = $('#nextButton');
  const chooseBtn = $('#chooseFloorButton');
  if (backBtn && nextBtn && chooseBtn) {
    if (state.view === 'types') {
      backBtn.textContent   = 'Back';
      nextBtn.textContent   = 'Next';
      chooseBtn.textContent = 'Choose Floor';
    } else {
      backBtn.textContent   = 'Back to Types';
      nextBtn.textContent   = 'Next Room';
      chooseBtn.textContent = 'Change Floor';
    }
  }
}

// Floor selection rendering
function loadFloorSelection() {
  const box = $('#floorButtonsContainer');
  if (!box) return;
  const floors = Object.keys(state.floors || {});
  if (!floors.length) {
    console.warn('No floors found in MOCK_DATA.floors');
    return;
  }
  box.innerHTML = floors.map(f => `<button class="floor-button" data-floor="${f}">${f}</button>`).join('');
  floors.forEach(f => {
    const btn = box.querySelector(`[data-floor="${CSS.escape(f)}"]`);
    btn && btn.addEventListener('click', () => loadFloor(f));
  });
  setVisibility(box, true);
  revealControls();
}

function loadFloor(name) {
  state.view = 'floor';
  state.floorName = name;
  state.floorIndex = 0;

  // hide floor list, then render first room image for that floor
  setVisibility($('#floorButtonsContainer'), false);
  render();
}

// Public handlers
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
  if (state.view === 'floor') {
    // Go back through rooms; if at start, jump to Category Types
    const list = state.floors[state.floorName] || [];
    if (state.floorIndex > 0) {
      state.floorIndex = (state.floorIndex - 1 + list.length) % list.length;
      render();
    } else {
      state.view = 'types';
      controlsShown = false; // hide until image click again
      render();
    }
    return;
  }
  if (!state.types.length) return;
  state.typeIndex = (state.typeIndex - 1 + state.types.length) % state.types.length;
  render();
};

// Ensure Choose Floor works even without inline onclick
document.addEventListener('DOMContentLoaded', () => {
  hydrateFromMock();
  state.view = 'types';
  state.typeIndex = 0;
  controlsShown = false;
  render();

  const chooseBtn = document.getElementById('chooseFloorButton');
  if (chooseBtn) {
    chooseBtn.addEventListener('click', (e) => {
      e.preventDefault();
      loadFloorSelection();
    });
  }
});
