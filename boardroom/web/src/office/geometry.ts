import type { Room } from '../../../shared/api.ts';

type Point = [number, number];
type Place = {
  floor: Point[];
  /** Missing for Strategy: the owner already sits there. */
  door?: Point;
  /** Where the path from the owner's chair turns. */
  turn?: Point[];
  /** The head of the person painted in the room, so that it can move: its middle, half its width and half its height.
   *  The outline hugs the head: a wider one moves the desk and the screens behind it too. */
  head?: [number, number, number, number];
};

/** Positions in office.webp, measured from the 3D scene it was painted over. */
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const CHAIR: Point = [536, 530];

export const PLACES: Record<Room, Place> = {
  'Strategy': { floor: [[234, 688], [281, 384], [1640, 384], [1686, 688]] },
  'Product': { floor: [[284, 384], [320, 168], [632, 168], [614, 384]], door: [449, 384], turn: [[548, 405], [446, 405]], head: [409, 156, 22, 22] },
  'Engineering': { floor: [[625, 384], [643, 168], [955, 168], [954, 384]], door: [790, 384], turn: [[548, 405], [789, 405]], head: [703, 192, 19, 19] },
  'Marketing': { floor: [[966, 384], [965, 168], [1277, 168], [1295, 384]], door: [1130, 384], turn: [[548, 405], [1131, 405]], head: [1047, 198, 20, 21] },
  'Sales': { floor: [[1306, 384], [1288, 168], [1600, 168], [1636, 384]], door: [1471, 384], turn: [[548, 405], [1474, 405]], head: [1489, 141, 19, 19] },
  'Partnerships': { floor: [[187, 968], [234, 688], [588, 688], [564, 968]], door: [411, 688], turn: [[522, 663], [414, 663]], head: [289, 739, 23, 21] },
  'Customers': { floor: [[577, 968], [600, 688], [954, 688], [954, 968]], door: [777, 688], turn: [[522, 663], [778, 663]], head: [801, 689, 23, 22] },
  'Money and legal': { floor: [[966, 968], [966, 688], [1320, 688], [1343, 968]], door: [1143, 688], turn: [[522, 663], [1142, 663]], head: [1180, 661, 22, 23] },
  'People': { floor: [[1356, 968], [1332, 688], [1686, 688], [1733, 968]], door: [1509, 688], turn: [[522, 663], [1506, 663]], head: [1443, 672, 22, 22] },
};
