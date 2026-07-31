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
  static kTol = 1.2; // Коэффициент допустимого растяжения для связей

  static defaultRadByElement = {
    H: 0.31,
    C: 0.75,
    N: 0.71,
    O: 0.66,
    F: 0.57,
    P: 1.07,
    S: 1.05,
    Cl: 1.02,
  };

  static coordNumByElement = {
    H: 1,
    C: 4,
    N: 3,
    O: 2,
    F: 1,
    P: 5,
    S: 6,
    Cl: 1,
  };

  constructor(name = "") {
    this.name = name;
    this.atoms = [];
    this.bonds = [];
    this.distanceMatrix = [];
    this.bondMatrix = [];
  }

  calcDistanseMatrix() {
    const n = this.atoms.length;
    this.distanceMatrix = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      const a = this.atoms[i];
      for (let j = i + 1; j < n; j++) {
        const b = this.atoms[j];
        const dist = Math.sqrt(
          (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2,
        );
        this.distanceMatrix[i][j] = dist;
        this.distanceMatrix[j][i] = dist;
      }
    }
  }

  calcBonds() {
    this.bonds = [];

    this.filbondMatrix();
    this.checkCoordNum();
    this.addBondsByMatrix();
  }

  filbondMatrix() {
    const n = this.atoms.length;
    this.bondMatrix = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const r1 = Molecule.defaultRadByElement[this.atoms[i].element];
        const r2 = Molecule.defaultRadByElement[this.atoms[j].element];
        const d = this.distanceMatrix[i][j];
        if (d <= (r1 + r2) * Molecule.kTol) {
          this.bondMatrix[i][j] = this.bondMatrix[j][i] = 1;
        }
      }
    }
  }

  checkCoordNum() {
    const n = this.atoms.length;
    for (let i = 0; i < n; i++) {
      let bondNum = this.bondMatrix[i].filter((item) => item !== 0).length;
      const coordNum = Molecule.coordNumByElement[this.atoms[i].element];
      while (bondNum > coordNum) {
        let maxD = 0;
        let maxJ = null;
        for (let j = 0; j < n; j++) {
          if (this.bondMatrix[i][j] !== 0 && this.distanceMatrix[i][j] > maxD) {
            maxD = this.distanceMatrix[i][j];
            maxJ = j;
          }
        }
        console.log(maxJ);
        this.bondMatrix[i][maxJ] = 0;
        this.bondMatrix[maxJ][i] = 0;
        bondNum--;
      }
    }
  }

  addBondsByMatrix() {
    const n = this.atoms.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const type = this.bondMatrix[i][j];
        if (type !== 0) {
          this.bonds.push(new Bond(i, j, type));
        }
      }
    }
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

export class MolecularGraph {
  constructor(molecule) {
    this.molecule = molecule;
    this.adjacencyList = new Map(); // key: индекс атома, value: массив соседей
    this.bondMap = new Map(); // key: "i-j", value: объект связи (тип, порядок)
    this.buildGraph();
  }

  buildGraph() {
    const n = this.molecule.atoms.length;

    for (let i = 0; i < n; i++) {
      this.adjacencyList.set(i, []);
    }

    for (const bond of this.molecule.bonds) {
      const { atom1, atom2, type } = bond;
      // Добавляем соседей в обе стороны (неориентированный граф)
      this.adjacencyList.get(atom1).push(atom2);
      this.adjacencyList.get(atom2).push(atom1);
      // Сохраняем информацию о связи
      const key = this._bondKey(atom1, atom2);
      this.bondMap.set(key, type);
    }
  }

  _bondKey(i, j) {
    return i < j ? `${i}-${j}` : `${j}-${i}`;
  }

  getNeighbors(i) {
    return this.adjacencyList.get(i) || [];
  }

  getBondType(i, j) {
    const key = this._bondKey(i, j);
    const bond = this.bondMap.get(key);
    return bond || null;
  }
}
