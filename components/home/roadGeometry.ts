/*
================================================================================
ROAD GEOMETRY  (landing motorway)
================================================================================
One perspective for everything that stands on the landing road: the asphalt and
markings drawn in app/page.tsx, and the delineator posts and the passing car in
RoadTraffic. Coordinates live in a 1000x1000 box whose top edge is the horizon;
every line runs through one vanishing point (x 500 at the horizon).

Depth is measured in road metres along the carriageway. A point at depth d sits
at screen y = DEPTH_K / d, so equal steps in depth bunch up towards the horizon,
which is what makes the dashes grow towards the viewer.
================================================================================
*/

export const DEPTH_K = 2000;
export const EDGE = 50;
export const LANE = EDGE / 3;

const DASH = 6;
const GAP = 12;

export const spread = (y: number) => 1 + 0.0336 * y;
export const roadX = (y: number, offset: number) => 500 + offset * spread(y);
export const depthToY = (depth: number) => DEPTH_K / depth;

function laneDashes(): string {
    const parts: string[] = [];
    for (let near = 2; DEPTH_K / near > 20; near += DASH + GAP) {
        const yNear = DEPTH_K / near;
        const yFar = DEPTH_K / (near + DASH);
        for (const offset of [-LANE, LANE]) {
            parts.push(`M${roadX(yFar, offset).toFixed(1)} ${yFar.toFixed(1)}L${roadX(yNear, offset).toFixed(1)} ${yNear.toFixed(1)}`);
        }
    }
    return parts.join('');
}

export const ROAD = {
    surface: `${roadX(0, -EDGE)},0 ${roadX(0, EDGE)},0 ${roadX(1000, EDGE)},1000 ${roadX(1000, -EDGE)},1000`,
    edges: [-EDGE, EDGE].map((o) => `M${roadX(0, o)} 0L${roadX(1000, o)} 1000`),
    dashes: laneDashes(),
};
