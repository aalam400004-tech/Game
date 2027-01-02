// Places on the screen: pixels on 1080x1920, origin top left, y down. From tools/hud.cjs, the pictures that were agreed on.
/** Buttons while driving: left, top, width, height. They lie at the very bottom: Snapchat's own buttons are gone in full screen. */
export const PADS: { [name: string]: number[] } = { left: [40, 1640, 190, 210], right: [250, 1640, 190, 210], hand: [480, 1690, 160, 160], brake: [660, 1650, 170, 200], gas: [850, 1540, 190, 310] };
/** When Snapchat does not go into full screen its buttons lie below 1440: everything to press goes up by so much */
export const LIFT = 420;
/** ... and the map, the speed and the points begin at 240 instead of 106 */
export const DROP = 134;
/** A finger a little beside a button still presses it */
export const NEAR = 10;
export const SPEED = [270, 106, 230, 150], ANGLE = [290, 268, 190, 62], POINTS = [740, 106, 300, 96], LEFT = [815, 262, 150, 58], MINI = [138, 280, 92], CHEER = [540, 430];
/** The start screen, between 230 and 1440 */
export const TITLE = [540, 300], UNDER = [540, 386], LANG = [950, 470, 180, 68], TIMES = [[226, 470], [412, 470], [598, 470]] /* right of the buttons of Snapchat, which reach x = 120 */, TIME_SIZE = [176, 68];
export const CAR = { x: 540, foot: 940, wide: 890, high: 450 }, CARDS = { x: 40, y: 985, w: 190, h: 122, step: 202 }, COLOURS = { x: 136, y: 1200, step: 115, r: 33 }, GO = [140, 1270, 800, 142];
/** The result */
export const RESULT = { word: [540, 274], points: [540, 424], record: [370, 514, 340, 68], size: 0.87, foot: 960, cells: [[50, 1000, 300, 140], [390, 1000, 300, 140], [730, 1000, 300, 140]], dare: [540, 1196], again: [370, 1250, 660, 142], cars: [50, 1250, 290, 130] };
export const PAINT = ["#F3F3F0", "#0B0C0E", "#9EA4AA", "#3E4348", "#CDB685", "#8A0F1B", "#1B2F8F", "#1E4A34"];
export const INK = "#1C1410", SAND = "#FFF1D6", GOLD = "#FFB52E", HOT = "#FF4B2B", WHITE = "#FFFFFF";
export const SAFE = { top: 230, bottom: 1440 };
