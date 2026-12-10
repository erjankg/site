# map-walls

`walls.json` holds the 44 wall polygons, min name `o8`. They come from index.html line 1714 (the `o8=[...]` literal in the long line that holds `r8`…`b8`).
Shape: `{ id: "w1".."w44", pts: [[x, y], ...] }[]`, which matches `walls` in `app-1715-1745/src/data/map-geometry.json.ts`.
Every number is copied verbatim. Minified `.5` would be written `0.5` in JSON, but no wall value uses that form.
Checks: 44 polygons, ids w1..w44 in order, 734 points. `JSON.parse` succeeds in node, and re-minifying the JSON gives back the bundle literal byte for byte.

## How to plug it in

In `app-1715-1745/src/data/map-geometry.json.ts`:

```ts
import wallsJson from "../../../map-walls/walls.json"; // adjust path / move walls.json next to it
// ...
  walls: wallsJson as { id: string; pts: Pt[] }[],
```

(`resolveJsonModule` must be on in tsconfig.) The other option is to paste the array from `walls.json` in place of `[]` on the `walls:` line, keeping the `as { id: string; pts: Pt[] }[]` cast.
In the original repo it is plain `/data/map-geometry.json`. There you put the array under the `"walls"` key.
