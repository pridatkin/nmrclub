export const ElementData = {
  H: {
    covalentRadius: 0.31,
    vdwRadius: 1.2,
    color: 0xffffff, // white
    coordNumber: 1,
    valElectron: 1,
    valences: [1],
  },
  C: {
    covalentRadius: 0.75,
    vdwRadius: 1.7,
    color: 0xc8c8c8, // light grey
    coordNumber: 4,
    valElectron: 4,
    valences: [4],
  },
  N: {
    covalentRadius: 0.71,
    vdwRadius: 1.55,
    color: 0x8f8fff, // blue
    coordNumber: 4,
    valElectron: 5,
    valences: [3, 4], //5 ,нужно реализовывать выбор предпочтительного решения
  },
  O: {
    covalentRadius: 0.68,
    vdwRadius: 1.52,
    color: 0xf00000, // red
    coordNumber: 2,
    valElectron: 6,
    valences: [2],
  },
  F: {
    covalentRadius: 0.64,
    vdwRadius: 1.47,
    color: 0xdaa520, // golden
    coordNumber: 1,
    valElectron: 7,
    valences: [1],
  },
  P: {
    covalentRadius: 1.07,
    vdwRadius: 1.8,
    color: 0xffa500, // orange
    coordNumber: 5,
    valElectron: 5,
    valences: [3, 5],
  },
  S: {
    covalentRadius: 1.02,
    vdwRadius: 1.8,
    color: 0xffc832, // yellow
    coordNumber: 6,
    valElectron: 6,
    valences: [2, 4, 6],
  },
  Cl: {
    covalentRadius: 0.99,
    vdwRadius: 1.75,
    color: 0x00ff00, //green
    coordNumber: 1,
    valElectron: 7,
    valences: [1],
  },
  I: {
    covalentRadius: 1.37,
    vdwRadius: 1.98,
    color: 0xa020f0,
    coordNumber: 1,
    valElectron: 7,
    valences: [1],
  },
  Br: {
    covalentRadius: 1.17,
    vdwRadius: 1.85,
    color: 0xa52a2a,
    coordNumber: 1,
    valElectron: 7,
    valences: [1],
  },
  Lp: {
    covalentRadius: 2,
    vdwRadius: 0,
    color: 0xffffff, // white
    coordNumber: 1,
    valElectron: 1,
    valences: [1],
  },
};

export const MAX_BOND_ORDER = new Map([
  ["C-C", 3],
  ["C-N", 3],
  ["C-O", 2],
  ["C-S", 2],
  ["C-P", 2],
  ["N-N", 3],
  ["N-O", 2],
  ["N-S", 2],
  ["N-P", 2],
  ["O-O", 2],
  ["O-S", 2],
  ["O-P", 2],
  ["S-S", 2],
  ["P-S", 2],
]);
