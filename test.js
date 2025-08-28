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

// --- Swipe / Drag support variables from script.js ---
let isPointerDown = false;
let pointerId = null;
let startX = 0;
let startY = 0;
let moved = false;
const swipeThreshold = 60; // pixels to consider a swipe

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


// Floor selection rendering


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
  initSwipe(); // Call the new function to initialize swipe support

  const chooseBtn = document.getElementById('chooseFloorButton');
  if (chooseBtn) {
    chooseBtn.addEventListener('click', (e) => {
      e.preventDefault();
      loadFloorSelection();
    });
  }
});


/**
 * Mock data for frontend-only testing (no backend needed).
 * To change images/names: edit paths & labels here.
 */
// Data consolidated into a single MOCK_DATA object for easier management

let currentStep = 0;
let currentFloorStep = 0;

let currentItcIndex = 0;
let itcInterval;

let currentBuildingFIndex = 0;
let buildingFInterval;

// Add new variables to store the state before entering detailed view
let lastFloorName = '';
let lastRoomDetails = null;

// New variable to track the index of the currently displayed detail image
let currentDetailImageIndex = 0;

// --- Inactivity Timer Logic ---
let inactivityTimer;
const inactivityTimeLimit = 10000; // 10 seconds (5000 milliseconds)


function resetToHome() {
    const mainImage = document.getElementById('mainImage');
    const buildingTitle = document.getElementById('buildingTitle');
    const floorButtonsContainer = document.getElementById('floorButtonsContainer');
    const contentPart = document.getElementById('contentPart');
    const nextButton = document.getElementById('nextButton');
    const backButton = document.getElementById('backButton');
    const chooseFloorButton = document.getElementById('chooseFloorButton');
    if (chooseFloorButton) chooseFloorButton.style.visibility = 'hidden';

    // Stop all ongoing carousels
    stopBuildingFCarousel();
    stopItcCarousel(); // New: Stop ITC carousel

    // Reset all elements to their initial state
    mainImage.src = MOCK_DATA.mainImages.itc[0];
    mainImage.alt = 'Institute of Technology of Cambodia building';
    mainImage.onclick = handleImageClick;
    buildingTitle.textContent = 'Initial Building';
    floorButtonsContainer.style.visibility = 'hidden';
    contentPart.style.display = 'none';
    nextButton.style.visibility = 'hidden';
    backButton.style.visibility = 'hidden';
    currentStep = 0; // Reset the step counter
    resetTimer(); // Start the timer again
    startItcCarousel(); // New: Start the ITC carousel
}



function resetTimer() {
    // Clears the existing timer and sets a new one
    clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(resetToHome, inactivityTimeLimit);
}

function initSwipe() {
    const container = document.getElementById('imageContainer');
    const mainImage = document.getElementById('mainImage');
    if (!container || !mainImage) return;

    // Prevent native image dragging
    mainImage.draggable = false;
    // Allow smoother transform animations
    mainImage.style.transition = 'transform 200ms ease';
    // Allow vertical page scroll while handling horizontal swipes
    container.style.touchAction = 'pan-y';

    container.addEventListener('pointerdown', (e) => {
        if (e.isPrimary === false) return;
        // Only enable pointer interactions when in an interactive view
        const buildingTitle = document.getElementById('buildingTitle');
        if (!buildingTitle || (!buildingTitle.textContent.startsWith('Floor') && !buildingTitle.textContent.endsWith('Detailed View') && !buildingTitle.textContent.includes('Initial Building'))) return;
        // Only start swipe when user presses on the image itself
        if (e.target !== mainImage) return;

        isPointerDown = true;
        pointerId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        moved = false; // Reset the 'moved' flag
        try { container.setPointerCapture(pointerId); } catch (err) {}
        resetTimer();
    });

    container.addEventListener('pointermove', (e) => {
        if (!isPointerDown || e.pointerId !== pointerId) return;
        const buildingTitle = document.getElementById('buildingTitle');
        if (!buildingTitle || (!buildingTitle.textContent.startsWith('Floor') && !buildingTitle.textContent.endsWith('Detailed View') && !buildingTitle.textContent.includes('Initial Building'))) return;

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        
        // If horizontal move is larger than vertical move, and exceeds a small threshold, treat as a drag
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
            moved = true; 
            mainImage.style.transition = 'none';
            mainImage.style.transform = `translateX(${dx}px)`;
        }
    });

    function endPointer(e) {
        if (!isPointerDown || e.pointerId !== pointerId) return;
        const buildingTitle = document.getElementById('buildingTitle');
        // If not in a view with swiping, just reset state
        if (!buildingTitle || (!buildingTitle.textContent.startsWith('Floor') && !buildingTitle.textContent.endsWith('Detailed View') && !buildingTitle.textContent.includes('Initial Building'))) {
            isPointerDown = false;
            moved = false;
            try { container.releasePointerCapture(pointerId); } catch (err) {}
            mainImage.style.transition = 'transform 200ms ease';
            mainImage.style.transform = '';
            return;
        }

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        isPointerDown = false;
        try { container.releasePointerCapture(pointerId); } catch (err) {}

        // reset transform with animation
        mainImage.style.transition = 'transform 200ms ease';
        mainImage.style.transform = '';

        if (moved) {
            // Check if it's a significant swipe
            if (Math.abs(dx) > swipeThreshold && Math.abs(dx) > Math.abs(dy)) {
                if (dx < 0) {
                    showNextImage();
                } else {
                    showPreviousImage();
                }
            }
        } else {
            // If the pointer didn't move much, treat it as a click
            handleImageClick();
        }
        moved = false;
        resetTimer();
    }

    container.addEventListener('pointerup', endPointer);
    container.addEventListener('pointercancel', endPointer);
    container.addEventListener('pointerleave', endPointer);
}

// Attach event listeners to reset the timer on user activity
window.onload = resetToHome; // New: call resetToHome on load
window.onmousemove = resetTimer;
window.onmousedown = resetTimer;
window.onclick = resetTimer;
window.onkeypress = resetTimer;
window.addEventListener('scroll', resetTimer, true);
window.addEventListener('load', () => { resetTimer(); initSwipe(); });

// --- Existing Functions (with resetTimer added to relevant user actions) ---

// New function to start ITC carousel
function startItcCarousel() {
    stopItcCarousel();
    itcInterval = setInterval(() => {
        const mainImage = document.getElementById('mainImage');
        currentItcIndex = (currentItcIndex + 1) % MOCK_DATA.mainImages.itc.length;
        mainImage.src = MOCK_DATA.mainImages.itc[currentItcIndex];
        mainImage.alt = 'ITC Building - Image ' + (currentItcIndex + 1);
    }, 3000);
}

// New function to stop ITC carousel
function stopItcCarousel() {
    clearInterval(itcInterval);
}

function handleImageClick() {
    resetTimer();
    const mainImage = document.getElementById('mainImage');
    const buildingTitle = document.getElementById('buildingTitle');
    const floorButtonsContainer = document.getElementById('floorButtonsContainer');

    if (currentStep === 0) {
        stopItcCarousel(); // New: Stop the ITC carousel on click
        mainImage.src = MOCK_DATA.mainImages.buildingF[currentBuildingFIndex];
        mainImage.alt = 'ITC Building F';
        buildingTitle.textContent = 'Building F';
        currentStep = 1;
        startBuildingFCarousel();
    } else if (currentStep === 1) {
        stopBuildingFCarousel();
        mainImage.src = './image/floor.png';
        mainImage.alt = 'Building F - Floor Selection';
        buildingTitle.textContent = 'Building F - Select a Floor';
        floorButtonsContainer.style.visibility = 'visible';
        mainImage.onclick = null;
        currentStep = 2;
    } else {
        console.log('Buttons are now available for selection.');
    }
}

function startBuildingFCarousel() {
    stopBuildingFCarousel();
    buildingFInterval = setInterval(() => {
        const mainImage = document.getElementById('mainImage');
        currentBuildingFIndex = (currentBuildingFIndex + 1) % MOCK_DATA.mainImages.buildingF.length;
        mainImage.src = MOCK_DATA.mainImages.buildingF[currentBuildingFIndex];
        mainImage.alt = 'ITC Building F - Image ' + (currentBuildingFIndex + 1);
    }, 3000);
}

function stopBuildingFCarousel() {
    clearInterval(buildingFInterval);
}


