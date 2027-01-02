// Places on the screen: pixels on 1080x1920, origin top left, y down. From tools/hud.cjs, the pictures that were agreed on.
/** Buttons while driving: left, top, width, height. They lie at the very bottom: Snapchat's own buttons are gone in full screen. */
export const PADS: { [name: string]: number[] } = { left: [40, 1640, 190, 210], right: [250, 1640, 190, 210], hand: [480, 1690, 160, 160], brake: [660, 1650, 170, 200], gas: [850, 1540, 190, 310] };
/** When Snapchat does not go into full screen its buttons lie below 1440: everything to press goes up by so much */
export const LIFT = 420;
/** ... and the map, the speed and the points begin at 240 instead of 106 */
export const DROP = 134;
/** A finger a little beside a button still presses it */
export const NEAR = 10;
export const SPEED = [270, 106, 230, 150], ANGLE = [290, 268, 190, 62], COUNT = [790, 106, 250, 64], GARAGE = [790, 186, 250, 64], MINI = [138, 280, 92], CHEER = [540, 430];
/** Everybody begins here: side by side, and the next row 14 m behind so that no car stands in a camera, x east, y north, in metres */
export const SPOTS = [[8.2, 310], [4.2, 310], [12.2, 310], [8.2, 296], [4.2, 296], [12.2, 296], [8.2, 282], [4.2, 282]];
/** The quick reactions and the horn: they go up with the pedals. In the order of their numbers in Online.ts, 1 to 4 */
export const REACT: { [name: string]: number[] } = { fire: [40, 1500, 112, 112], laugh: [172, 1500, 112, 112], clap: [304, 1500, 112, 112], horn: [684, 1504, 122, 122] };
/** The name over a car, and the reaction on it */
export const TAG = { high: 56, size: 36, more: 52 }, BUBBLE = { wide: 124 };
/** The camera in the garage: turned from the nose of the car (radians), metres away, metres high, degrees down */
export const STAGED = { turn: 0.72, far: 5.9, high: 1.55, pitch: 19 };
/** The garage, between 230 and 1440 */
export const TITLE = [540, 300], UNDER = [540, 386], LANG = [950, 470, 180, 68], TIMES = [[226, 470], [412, 470], [598, 470]] /* right of the buttons of Snapchat, which reach x = 120 */, TIME_SIZE = [176, 68];
export const CARDS = { x: 40, y: 985, w: 190, h: 122, step: 202 }, COLOURS = { x: 136, y: 1200, step: 115, r: 33 }, GO = [140, 1270, 800, 142];
export const PAINT = ["#F3F3F0", "#0B0C0E", "#9EA4AA", "#3E4348", "#CDB685", "#8A0F1B", "#1B2F8F", "#1E4A34"];
export const INK = "#1C1410", SAND = "#FFF1D6", GOLD = "#FFB52E", WHITE = "#FFFFFF";
export const SAFE = { top: 230, bottom: 1440 };
