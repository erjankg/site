// Contents of data/map-geometry.json (bundled via import.meta.glob, see map/mapModel.ts).
// Source: index.html lines 1715–1721 (min names r8, s8, o8, i8, l8, d8, p8, c8, u8, m8, h8, g8, A8, f8, b8, w8).
// In the original repo this is a plain JSON file: /data/map-geometry.json (path "../../data/map-geometry.json" from src/<dir>/).
// Written here as TS so the large `walls` array can be left as a DATA marker.

export type Pt = [number, number];

// min: w8
const mapGeometry = {
  source: "wr-minimap-screenshot", // min: r8
  // min: s8
  bounds: {
    playable: [
      [9.1, 6.2], [5.7, 9.6], [2.9, 14], [1.1, 18.3], [0.1, 23.8], [0, 100], [76.2, 99.9], [80.1, 99.3], [84.4, 97.9],
      [87.9, 96], [91.7, 93.1], [95.3, 89], [97.4, 85.3], [99.2, 80.5], [99.9, 76.2], [100, 0], [23.8, 0.1], [19.9, 0.7],
      [15.6, 2.1], [12.1, 4],
    ] as Pt[],
  },
  // DATA: walls — 44 polygons {id:"w1".."w44", pts:[[x,y],...]} (min: o8), index.html lines 1715–1720.
  //   Starts at `o8=[{id:"w1",pts:[[20.7,9.8],...` (line 1715) and ends `{id:"w44",...[64.4,88.2]]}]` (line 1720).
  walls: [] as { id: string; pts: Pt[] }[],
  brush: [] as { id: string; pts: Pt[] }[], // min: i8
  // min: l8
  river: [
    {
      id: "river",
      pts: [
        [16.7, 14.4], [12.9, 18.7], [15.6, 21.2], [21.8, 32.9], [26.7, 38.6], [30.8, 42.5], [39.3, 45.8], [52.9, 59.6],
        [58.2, 62.9], [61.5, 65.8], [62.9, 65.7], [64.5, 66.5], [64.9, 67.6], [63.4, 69.3], [63.3, 72.5], [65.2, 75.2],
        [68.6, 75.4], [70.1, 74.9], [71.6, 73.3], [72.6, 73.3], [73.3, 74.3], [72.8, 78.1], [74.2, 81.6], [78.5, 84.5],
        [80.3, 86.9], [81.6, 86.9], [83.7, 85.4], [86.8, 82.1], [87.1, 80.9], [84.3, 77.9], [78.5, 67], [73.7, 61.2],
        [70.8, 58.5], [68.9, 57.8], [67.5, 56.4], [61, 54.1], [50.1, 42.2], [43.5, 37.4], [42.1, 36.9], [39.2, 34],
        [37.5, 34.1], [35.9, 33.3], [35.4, 32.2], [36.9, 30.6], [37.1, 27.3], [35.2, 24.6], [31.7, 24.4], [30.3, 24.9],
        [28.8, 26.5], [27.7, 26.5], [27, 25.5], [27.6, 22.1], [26.1, 18.2], [21.8, 15.4], [20.1, 12.9], [18.7, 12.9],
      ] as Pt[],
    },
  ],
  // min: d8
  pits: [
    { id: "baron", c: [32.5, 28.3] as Pt, r: 4 },
    { id: "dragon", c: [67.8, 71.6] as Pt, r: 4 },
  ],
  // min: p8
  lanes: {
    baron: [
      [10.9, 89.9], [6, 84.8], [4.5, 77.7], [4.5, 57.4], [4.4, 25.9], [5.1, 20.3], [7.3, 15.2], [10.7, 10.7], [15.1, 7.3],
      [20.3, 5.1], [25.9, 4.4], [51.9, 4.4], [76.7, 4.4], [86.4, 6.6], [89.5, 9.9],
    ] as Pt[],
    mid: [[10.9, 89.9], [18.8, 81.7], [29.4, 71.6], [38.7, 61], [50, 50], [61.7, 38.9], [70.9, 28.3], [81.5, 18.1], [89.5, 9.9]] as Pt[],
    dragon: [
      [10.9, 89.9], [14, 93.2], [23.7, 95.4], [48.4, 95.4], [74.5, 95.4], [80, 94.7], [85.2, 92.5], [89.7, 89.1], [93, 84.6],
      [95.2, 79.5], [95.9, 73.9], [95.8, 42.4], [95.8, 22.1], [94.3, 15], [89.5, 9.9],
    ] as Pt[],
  },
  // min: c8
  bases: {
    blue: [
      [9.5, 115.5], [4.9, 116], [0.4, 115.5], [0, 100], [0.4, 72.3], [4.9, 71.8], [9.5, 72.3], [13.2, 73.4], [17.3, 75.6],
      [20.8, 78.6], [23.3, 81.6], [25.4, 85.6], [26.5, 89.3], [27, 93.1], [26.7, 97.7], [25.7, 101.5], [23.7, 105.6],
      [20.8, 109.2], [17.9, 111.8], [13.9, 114.1],
    ] as Pt[],
    red: [
      [100, 0], [100, 27.5], [96.9, 27.9], [94.6, 28], [90.1, 27.3], [85.7, 25.8], [81.8, 23.3], [79.5, 21.3], [77.5, 18.9],
      [75.9, 16.3], [74.7, 13.5], [73.7, 9.8], [73.3, 6.7], [73.4, 3.6], [74, 0.6],
    ] as Pt[],
  },
  // min: u8
  structures: [
    { id: "blue_baron_outer", team: "blue", type: "tower", lane: "baron", tier: "outer", c: [2, 26.1] },
    { id: "blue_baron_inner", team: "blue", type: "tower", lane: "baron", tier: "inner", c: [2, 56.5] },
    { id: "blue_baron_base", team: "blue", type: "tower", lane: "baron", tier: "base", c: [3.8, 76.9] },
    { id: "blue_mid_outer", team: "blue", type: "tower", lane: "mid", tier: "outer", c: [38.1, 58.5] },
    { id: "blue_mid_inner", team: "blue", type: "tower", lane: "mid", tier: "inner", c: [29.7, 73.3] },
    { id: "blue_mid_base", team: "blue", type: "tower", lane: "mid", tier: "base", c: [18.8, 80.8] },
    { id: "blue_dragon_outer", team: "blue", type: "tower", lane: "dragon", tier: "outer", c: [72.7, 97.2] },
    { id: "blue_dragon_inner", team: "blue", type: "tower", lane: "dragon", tier: "inner", c: [43.1, 97.2] },
    { id: "blue_dragon_base", team: "blue", type: "tower", lane: "dragon", tier: "base", c: [22.8, 95.8] },
    { id: "red_baron_inner", team: "red", type: "tower", lane: "baron", tier: "inner", c: [56.5, 2.2] },
    { id: "red_baron_base", team: "red", type: "tower", lane: "baron", tier: "base", c: [77.1, 3.5] },
    { id: "red_mid_outer", team: "red", type: "tower", lane: "mid", tier: "outer", c: [61.8, 40.6] },
    { id: "red_mid_inner", team: "red", type: "tower", lane: "mid", tier: "inner", c: [70.1, 26.1] },
    { id: "red_mid_base", team: "red", type: "tower", lane: "mid", tier: "base", c: [81.1, 18.1] },
    { id: "red_dragon_outer", team: "red", type: "tower", lane: "dragon", tier: "outer", c: [97.7, 73.3] },
    { id: "red_dragon_inner", team: "red", type: "tower", lane: "dragon", tier: "inner", c: [97.7, 42.8] },
    { id: "red_dragon_base", team: "red", type: "tower", lane: "dragon", tier: "base", c: [96.1, 22.1] },
    { id: "blue_nexus", team: "blue", type: "nexus", lane: null, tier: "nexus", c: [10.9, 89.9] },
    { id: "red_nexus", team: "red", type: "nexus", lane: null, tier: "nexus", c: [89.5, 9.7] },
  ],
  // min: m8
  camps: [
    { id: "blue_blue", type: "blue", side: "blue", c: [23.9, 48.7] },
    { id: "blue_gromp", type: "gromp", side: "blue", c: [12.7, 42.4] },
    { id: "blue_wolves", type: "wolves", side: "blue", c: [21, 61] },
    { id: "blue_red", type: "red", side: "blue", c: [51.6, 80.8] },
    { id: "blue_raptors", type: "raptors", side: "blue", c: [46.4, 68.9] },
    { id: "blue_krugs", type: "krugs", side: "blue", c: [64.8, 84.7] },
    { id: "red_blue", type: "blue", side: "red", c: [76.5, 51.2] },
    { id: "red_gromp", type: "gromp", side: "red", c: [87.3, 57.2] },
    { id: "red_wolves", type: "wolves", side: "red", c: [79.3, 38.9] },
    { id: "red_red", type: "red", side: "red", c: [48.8, 19] },
    { id: "red_raptors", type: "raptors", side: "red", c: [53.5, 30.8] },
    { id: "red_krugs", type: "krugs", side: "red", c: [35.5, 15.1] },
    { id: "scuttle_top", type: "scuttle", side: "river", c: [27.7, 32.7] },
    { id: "scuttle_bot", type: "scuttle", side: "river", c: [71.7, 66.9] },
  ],
  // min: h8
  objectives: [
    { id: "baron", c: [32.5, 28.3] },
    { id: "herald", c: [32.5, 28.3] },
    { id: "dragon", c: [67.8, 71.6] },
  ],
  // min: g8
  plants: [{ c: [29, 8.8] }, { c: [8.6, 28.4] }, { c: [59.4, 34.1] }, { c: [40.5, 64.7] }, { c: [91.5, 70.8] }, { c: [70.4, 91] }],
  // min: A8
  windZones: [{ c: [48.9, 37] }, { c: [62.7, 48.2] }, { c: [36.8, 49.8] }, { c: [50.7, 62.4] }],
  // min: f8
  fountains: { blue: [2.7, 97.3], red: [97.7, 2.5] },
  // min: b8
  notes: [
    "Traced from a real Wild Rift in-game minimap screenshot (1156x1176 px). Percent of the playable square: map border lines at x=12..1144 px, y=50..1182 px (side 1132 px; the bottom ~6 px of the square is cropped off the screenshot). 0,0 = top-left, blue base bottom-left, red base top-right.",
    "Map is point-symmetric about the centre (50,50): blue side rotated 180 deg = red side. Symmetry centre found by maximising wall-mask overlap with its 180 deg rotation.",
    "Outer outline: square with top-left and bottom-right corners rounded, radius ~25.9% (fitted to the bottom-right border arc; top-left mirrored - the top-left of the screenshot is hidden by the HUD tab, and the small chevron pad poking out of the border there is a UI element, not terrain).",
    "Walls: threshold of the black blobs (dark outline + fill), icons masked out, holes filled, then gaps under icons/portraits/pings filled from the 180 deg mirrored blob. Mirrored (not directly seen) walls: under the champion portrait right of centre, beside blue mid outer/inner turrets, the left-lane wall under the red ping helmet, and the bottom-right wall next to the plant. Polygons simplified with approxPolyDP (<=30 pts).",
    "Brush: the minimap does not draw brush, so brush is empty.",
    "River: dark-blue band segmented by colour and mirrored; the centre section where mid lane crosses is lighter on the minimap (vision highlight) and was bridged manually. Pit circles are part of the band.",
    "Pits: dragon = bottom-right river pit (the grey swirl icon is the current drake element, Cloud). Baron = top-left river pit (180 deg mirror; no icon shown). Lane names follow: baron lane = left edge + top edge, dragon lane = bottom edge + right edge. Rift Herald spawns in the Baron pit in WR, so herald shares the baron position.",
    "Turret icons are placed at icon centres. Numbers on icons: all show 5 except blue mid outer which shows 4 - read as remaining health segments (inhibitor/base turrets also show 5, so not gold plates). Uncertain.",
    "Red baron-lane (top) OUTER turret is not on the minimap (destroyed); expected at the mirror of blue dragon outer, ~(27.8,1.9). Not included in structures.",
    "Inhibitors are not drawn on the WR minimap and are not included.",
    "Nexus: red from the red diamond icon; blue is under the blue player-portrait and placed by 180 deg mirror of the red nexus.",
    "Bases: circle (r ~22%) around each corner fitted to the inner base ring line, clipped to the playable square.",
    "Camps: small orange diamonds = live small camps, orange square icons = buffs (blue team red buff in bottom jungle; red team blue buff in right jungle), yellow hourglass = camp on respawn timer (red raptors). Not seen (dead/no vision) and placed by mirror: blue_blue, blue_wolves, red_red, red_krugs; blue_gromp is only partly visible behind a ping. Type assignment (gromp vs wolves, raptors vs krugs) follows standard LoL/WR layout relative to buffs and lanes - uncertain.",
    "Plants = green clover icons (Honeyfruit/plant spots). windZones = pink/blue chevron marks near mid on the river (pink on red side, blue on blue side).",
    "Fountains are not drawn on the minimap - estimated in the base corners.",
    "Lanes are centre-line estimates along the corridors (left lane x~4.5%, top lane y~4.4%, rounded corner radius ~21.5%), mid from nexus to nexus through the centre; the light/white areas on the minimap are vision, not lanes.",
  ],
};

export default mapGeometry;
