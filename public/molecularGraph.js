export default class MolecularGraph {
  constructor(bondMatrix, distMatrix) {
    this.adjacencyList = new Map(); // index → [neighbors]
    this.bondInfo = new Map(); // "i-j" → { type: number, distance: number }
    this.build(bondMatrix, distMatrix);
  }

  build(bondMatrix, distMatrix) {
    const n = bondMatrix.length;

    for (let i = 0; i < n; i++) {
      this.adjacencyList.set(i, []);
    }

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (bondMatrix[i][j] !== 0) {
          this.adjacencyList.get(i).push(j);
          this.adjacencyList.get(j).push(i);
          const key = `${i}-${j}`;
          this.bondInfo.set(key, {
            type: bondMatrix[i][j],
            distance: distMatrix[i][j],
          });
        }
      }
    }
  }

  getBondType(i, j) {
    return this.bondInfo.get(this.key(i, j))?.type ?? null;
  }

  getBondDistance(i, j) {
    return this.bondInfo.get(this.key(i, j))?.distance ?? null;
  }

  setBondType(i, j, type) {
    const info = this.bondInfo.get(this.key(i, j));
    if (info) info.type = type;
  }

  key(i, j) {
    return i < j ? `${i}-${j}` : `${j}-${i}`;
  }
}
