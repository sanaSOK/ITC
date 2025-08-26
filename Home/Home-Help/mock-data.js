
/**
 * Mock data for frontend-only testing (no backend needed).
 * To change images/names: edit paths & labels here.
 */
window.MOCK_DATA = {
  types: [
    { id: 1, name: "Building A", image: "assets/img/type_building_a.png" },
    { id: 2, name: "Building B", image: "assets/img/type_building_b.png" }
  ],
  floors: [
    { floor: "Floor 1", room: "Room A", type: "Building A", image: "assets/img/floor1_roomA.png" },
    { floor: "Floor 1", room: "Room B", type: "Building A", image: "assets/img/floor1_roomB.png" },
    { floor: "Floor 2", room: "Room C", type: "Building B", image: "assets/img/floor2_roomC.png" }
  ]
};
