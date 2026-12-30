// Houses as plain data: the physics and the picture are both built from this. x right, y up, metres. The kick is always in one flat plane.
//   box    [x0, y0, x1, y1, look]          plank [x0, y0, x1, y1, thick, look, bounce]  solid below the line, x0 < x1
//   arc    [cx, cy, r, from, to, look]     the ball rolls inside it (degrees)
//   floors where the storeys are; slabs = what there is to stand on; put = where prizes may stand; things = [x, y of the foot]; spots = where a kick may start
const F = [0, 5.6, 11.2];
export const MAPS = {
  home: {
    name: 'YOUR HOUSE', F, L: -12, R: 14, G: -24, mid: 1, eave: 15.8, ridge: 19, view: [-24.5, 21.3, -1.7, 22.6],
    box: [[-27, -1, 16, 0, 'ground'], [-25.2, -1, -24, 34, 'brick'], [-12.2, 3.7, -11.8, 6.9, 'wall'], [-12.2, 9.5, -11.8, 12.5, 'wall'], [-12.2, 14.9, -11.8, 16.3, 'wall'], [14, -1, 14.6, 16, 'wall'],
      [-11.8, 5.28, -8.8, 5.6, 'floor'], [-2.4, 5.28, 4.6, 5.6, 'floor'], [8.2, 5.28, 12.3, 5.6, 'floor'], [-11.8, 10.88, 4.6, 11.2, 'floor'], [8.2, 10.88, 12.3, 11.2, 'floor'], [12.3, 1.9, 12.5, 11.2, 'chute'], [-7.7, 0, -7.5, 1.05, 'hide']],
    plank: [[-9, 0, -2.4, 5.6, .3, 'stairs'], [-11.8, 12.4, -9.4, 11.2, .3, 'ski'], [-14.6, 4.1, -12.2, 5.1, .16, 'awning', 1.02]],
    arc: [[12.4, 1.6, 1.6, -90, 0, 'chute'], [-21.8, 2.2, 2.2, 180, 270, 'ramp']],
    slabs: [[[-24, 14]], [[-11.8, -8.8], [-2.4, 4.6], [8.2, 12.3]], [[-9.4, 4.6], [8.2, 12.3]]],
    put: [[[-21.6, -12.6], [-11.4, -9.3], [-4.9, 11.6]], [[-11.6, -8.95], [-2.2, 4.4], [8.4, 12.1]], [[-9.2, 4.4], [8.4, 12.2]]],
    things: { gnome: [-21.15, 0], pool: [-18.9, 0], sheets: [-18.8, 3.2], hoop: [-23.15, 6.2], fridge: [-3.9, 0], telly: [-2.4, 0], sofa: [7.9, 0], vase: [10.9, 0], plates: [1.8, 2.75], loo: [-1.75, F[1]], bath: [3.1, F[1]], clock: [8.95, F[1]], lamp: [6.4, 7.9], bed: [-6.8, F[2]], wardrobe: [3.65, F[2]], books: [9.1, F[2]], window: [13.85, 13.1] },
    hang: { lamp: 15.8 },
    // where the things on walls and ceilings may hang; the lamp's third number is the height of its hook
    walls: { window: [[13.85, 13.1]], plates: [[1.8, 2.75], [9.6, 2.9], [1, 8.5], [10, 8.5], [-4, 14], [2.6, 14]], sheets: [[-18.8, 3.2]], hoop: [[-23.15, 6.2], [-23.15, 4.8], [-23.15, 8.2]],
      lamp: [[6.4, 7.9, 15.8], [1, 3.4, 5.28], [10, 3.4, 5.28], [1.1, 8.8, 10.88], [10.3, 8.8, 10.88], [-4, 13.6, 17.6]] },
    outside: ['pool'],
    spots: [[4.9, 0], [-13.4, 0], [-1.6, F[2]], [.25, F[1]], [10.9, F[1]]],
    rooms: [[-12, 2, 0, 'kitchen'], [2, 14, 0, 'red'], [-12, -2.4, 1, 'blue'], [-2.4, 4.6, 1, 'tile'], [4.6, 14, 1, 'green'], [-12, 1.2, 2, 'violet'], [1.2, 14, 2, 'gold']],
  },
};
