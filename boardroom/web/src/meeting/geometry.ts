import type { Room } from '../../../shared/api.ts';

type Point = [number, number];

/** Positions in boardroom.webp, measured from the 3D scene it was painted over. */
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** The empty board on the wall: its upper left and lower right corner. */
export const WALL: [Point, Point] = [[595, 274], [1322, 430]];

/** Where each person's name stands on the table. */
export const SIGNS: Record<Room, Point> = {
  'Product': [302, 777],
  'Engineering': [446, 729],
  'Sales': [646, 729],
  'Marketing': [855, 729],
  'Partnerships': [1065, 729],
  'Customers': [1261, 729],
  'Money and legal': [1556, 729],
  'People': [1618, 777],
  'Strategy': [1418, 849],
};
