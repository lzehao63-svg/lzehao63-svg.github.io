export const marks = [0, 2.8, 5.6, 8.3, 11.1, 13.7, 17.1, 21];
export const where = (t) =>
  Math.max(
    0,
    marks.slice(0, -1).findLastIndex((time) => t >= time),
  );
export const shotNames = [
  ['开球前', 'On the spot'],
  ['专注', 'Focus'],
  ['七号球衣', 'Number seven'],
  ['助跑', 'The approach'],
  ['触球', 'Strike'],
  ['弧线', 'The curve'],
  ['入网', 'Goal'],
];
