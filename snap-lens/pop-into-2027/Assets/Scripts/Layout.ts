// Screen pixels on 1080x1920, origin top left, y down. The numbers of DESIGN.md.
/** Width and height of the pictures; each is placed by its middle */
export const SIZE: { [name: string]: number[] } = {
  balloon: [480, 560], balloon_2026: [480, 560], sign: [660, 200], garland_1: [1080, 260], garland_2: [1080, 260],
  mini_1: [240, 460], mini_2: [240, 460], mini_3: [240, 460], spark: [64, 64], shred: [96, 96], flash: [600, 600], year: [960, 340],
};
/** The radius of the balloon in its picture */
export const BALLOON = 200;
/** 00:00:00 on the sign: the middle of each character from the middle of the sign, text size, colours of digits and colons */
export const CLOCK = { at: [-222, -148, -92, -36, 36, 92, 148, 222], size: 126, color: "#FFFFFF", colon: "#FFC52E" };
/** The big number in the middle of the balloon: text size for one digit and for 10, in parts of its radius */
export const NUMBER = { size: 1.35, ten: 1, color: "#FFFFFF", edge: "#8E0E3A" };
export const GARLAND = [540, 130], YEAR = 0.97;
/** The colours of the fireworks, in the order of lights.png */
export const COLOURS = ["#FF4F9A", "#FF8A3D", "#FFD23F", "#4FE3C1", "#5AA9FF"];
/** How dark the person is under the night; how strongly glow.png falls on everything at Show.light = 1; and the warm light before midnight */
export const DIM = 0.23, SHINE = 0.55, WARM = { color: "#FFC56B", light: 0.3 };
