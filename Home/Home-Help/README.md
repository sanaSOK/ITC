
# Home (Frontend-Only Mock)

This folder lets you test the **UI and image flow** with **no database / no backend**.

- Images live in `assets/img/`
- Data lives in `mock-data.js`
- Logic is in `script.js`
- Just open `index.html` in your browser (double-click). No server required.

## How it works
- The page starts at **Category Type** view showing a main image. Buttons are hidden.
- **Click the image** to reveal the buttons.
- Click **Choose Floor** → you'll see buttons for each floor.
- Click a **floor** → you'll see that floor's **category (room) images**.
- **Back** in floor view goes back through rooms, and when you reach the first room it returns to **Category Types**.

## Edit the demo data
Open `mock-data.js` and change paths/names:

```js
window.MOCK_DATA = {
  types: [
    { id: 1, name: "Building A", image: "assets/img/type_building_a.png" }
  ],
  floors: [
    { floor: "Floor 1", room: "Room A", type: "Building A", image: "assets/img/floor1_roomA.png" }
  ]
};
```

Add your own images into `assets/img/` and reference them in `mock-data.js`.

## Tips
- Image paths are **relative to `index.html`**.
- Use PNG/JPG files; large images are fine, they are scaled to fit.
- If you want the buttons visible from the start, set `controlsShown = true;` near the top of `script.js`.
