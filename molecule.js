import { ElementData } from "./elementData.js";

class Atom {
  constructor(element, x = 0, y = 0, z = 0) {
    this.element = element;
    this.x = x;
    this.y = y;
    this.z = z;
  }
}

class Bond {
  constructor(atom1, atom2, type) {
    this.atom1 = atom1;
    this.atom2 = atom2;
    this.type = type;
  }
}

export class Molecule {
  constructor(name = "") {
    this.name = name;
    this.atoms = [];
    this.bonds = [];
  }

  loadFromData(data) {
    const lines = data.split("\n");
    let n = Number(lines[0]);
    if (data.indexOf("V2000") !== -1) {
      this.loadFromMolData(lines);
    } else if (data.indexOf("V3000") !== -1) {
      console.log("V3000 format not supported");
    } else if (!isNaN(n) && lines.length === n + 2) {
      this.loadFromXYZData(lines);
    }
  }

  loadFromXYZData(lines) {
    //console.log("loadFromXYZData");
    this.atoms = [];

    //let n = Number(shift(lines));
    lines.shift(); // Отбрасываем число атомов
    lines.shift(); // Отбрасываем строку описания

    let atom = null;

    for (let line of lines) {
      //console.log(line);
      let data = line.split(/\s+/);
      atom = new Atom(
        line.slice(30, line.length).trim().split(/\s+/)[0],
        Number(line.slice(0, 10)),
        Number(line.slice(10, 20)),
        Number(line.slice(20, 30)),
      );
      this.atoms.push(atom);
    }
  }

  loadFromMolData(lines) {
    //console.log("loadFromMolData");
    lines.splice(0, 3);
    const numberOfAtoms = Number(lines[0].slice(0, 3));
    const numberOfBonds = Number(lines[0].slice(3, 6));

    console.log(lines.shift());

    let line = null;
    let atom = null;
    let bond = null;

    for (let i = 0; i < numberOfAtoms; i++) {
      line = lines.shift();
      atom = new Atom(
        line.slice(30, line.length).trim().split(/\s+/)[0],
        Number(line.slice(0, 10)),
        Number(line.slice(10, 20)),
        Number(line.slice(20, 30)),
      );
      this.atoms.push(atom);
    }

    for (let i = 0; i < numberOfBonds; i++) {
      line = lines.shift();
      bond = new Bond(
        Number(line.slice(0, 3)) - 1,
        Number(line.slice(3, 6)) - 1,
        Number(line.slice(6, 9)),
      );
      this.bonds.push(bond);
    }
  }
}

export class MolecularAnalyzer {
  static kTol = 1.2; // Коэффициент допустимого растяжения для связей

  constructor(molecule) {
    this.molecule = molecule;
    this.graph = null;
  }

  calcBonds() {
    const atoms = this.molecule.atoms;
    const distMatrix = this.computeDistanceMatrix(atoms);
    const bondMatrix = this.buildInitialBondMatrix(atoms, distMatrix);
    this.enforceCoordNumbers(atoms, bondMatrix, distMatrix);
    this.molecule.bonds = this.matrixToBonds(bondMatrix);

    //this.graph = new MolecularGraph(this.molecule, distMatrix);
  }

  computeDistanceMatrix(atoms) {
    const n = atoms.length;
    const distanceMatrix = Array.from({ length: n }, () =>
      new Array(n).fill(0),
    );
    for (let i = 0; i < n; i++) {
      const a = atoms[i];
      for (let j = i + 1; j < n; j++) {
        const b = atoms[j];
        const dist = Math.sqrt(
          (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2,
        );
        distanceMatrix[i][j] = dist;
        distanceMatrix[j][i] = dist;
      }
    }
    return distanceMatrix;
  }

  buildInitialBondMatrix(atoms, distMatrix) {
    const n = atoms.length;
    const bondMatrix = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const r1 = ElementData[atoms[i].element].covalentRadius;
        const r2 = ElementData[atoms[j].element].covalentRadius;
        const d = distMatrix[i][j];
        if (d <= (r1 + r2) * MolecularAnalyzer.kTol) {
          bondMatrix[i][j] = bondMatrix[j][i] = 1;
        }
      }
    }
    return bondMatrix;
  }

  enforceCoordNumbers(atoms, bondMatrix, distMatrix) {
    const n = atoms.length;

    for (let i = 0; i < n; i++) {
      let bondNum = bondMatrix[i].filter((item) => item !== 0).length;
      const coordNum = ElementData[atoms[i].element].coordNumber;

      while (bondNum > coordNum) {
        let maxDist = 0;
        let farthest = null;
        for (let j = 0; j < n; j++) {
          if (bondMatrix[i][j] !== 0 && distMatrix[i][j] > maxDist) {
            maxDist = distMatrix[i][j];
            farthest = j;
          }
        }
        bondMatrix[i][farthest] = 0;
        bondMatrix[farthest][i] = 0;
        bondNum--;
      }
    }
  }

  matrixToBonds(bondMatrix) {
    const bonds = [];
    const n = bondMatrix.length;

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (bondMatrix[i][j] !== 0) {
          bonds.push(new Bond(i, j, bondMatrix[i][j]));
        }
      }
    }

    return bonds;
  }
}

// class MolecularGraph {
//   constructor(molecule) {
//     this.molecule = molecule;
//     this.adjacencyList = new Map(); // key: индекс атома, value: массив соседей
//     this.bondMap = new Map(); // key: "i-j", value: объект связи (тип, порядок)
//     this.buildGraph();
//   }

//   buildGraph() {
//     const n = this.molecule.atoms.length;

//     for (let i = 0; i < n; i++) {
//       this.adjacencyList.set(i, []);
//     }

//     for (const bond of this.molecule.bonds) {
//       const { atom1, atom2, type } = bond;
//       // Добавляем соседей в обе стороны (неориентированный граф)
//       this.adjacencyList.get(atom1).push(atom2);
//       this.adjacencyList.get(atom2).push(atom1);
//       // Сохраняем информацию о связи
//       const key = this._bondKey(atom1, atom2);
//       this.bondMap.set(key, type);
//     }
//   }

//   _bondKey(i, j) {
//     return i < j ? `${i}-${j}` : `${j}-${i}`;
//   }

//   getNeighbors(i) {
//     return this.adjacencyList.get(i) || [];
//   }

//   getBondType(i, j) {
//     const key = this._bondKey(i, j);
//     const bond = this.bondMap.get(key);
//     return bond || null;
//   }
// }
