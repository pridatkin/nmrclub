//import Molecule from "./molecule.js";
import MolecularGraph from "./molecularGraph.js";

import { ElementData, MAX_BOND_ORDER } from "./elementData.js";

export default class MolecularAnalyzer {
  static kTol = 1.2; // Коэффициент допустимого растяжения для связей
  static hops = 0;

  constructor(molecule) {
    this.molecule = molecule;
    this.graph = null;
    this.marked = [];
    this.history = [];
  }

  calcBonds() {
    const atoms = this.molecule.atoms;
    const distMatrix = this.computeDistanceMatrix(atoms);
    const bondMatrix = this.buildInitialBondMatrix(atoms, distMatrix);
    console.log("Строим одинарные связи");
    this.enforceCoordNumbers(atoms, bondMatrix, distMatrix);
    this.graph = new MolecularGraph(bondMatrix, distMatrix);
    console.log("Определяем кратность связей");
    console.log(this.assignBondOrders());

    this.molecule.buildBondsFromGraph(this.graph);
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

  assignBondOrders() {
    const atoms = this.molecule.atoms;
    const n = atoms.length;

    const currentSum = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      // сумма порядков всех связей (пока все 1)
      currentSum[i] = this.graph.adjacencyList.get(i).length;
    }

    const edges = this.getEdgesWithPotentialMultiplicity(currentSum); // массив {u, v, maxOrder}
    console.log(`Необходимо рассмотреть ${edges.length} связей`);
    //this.sortEdgesByHeuristic(edges); // сортировка

    // Сохраняем текущие порядки в bondInfo
    const solutions = [];
    //const visitedStates = new Set(); // для мемоизации

    // Запуск
    console.log("Считаем");
    const found = this.backtrack(0, solutions, edges, currentSum);
    console.log(`HOPS: ${MolecularAnalyzer.hops}`);
    MolecularAnalyzer.hops = 0;
    if (found) {
      // Выбираем лучшее решение (например, первое)
      const best = solutions[0];
      // Применяем к графу
      for (let [key, type] of Object.entries(best)) {
        const [i, j] = key.split("-").map(Number);
        this.graph.setBondType(i, j, type);
      }
    }
    return found;
  }

  backtrack(idx, solutions, edges, currentSum) {
    MolecularAnalyzer.hops++;
    const atoms = this.molecule.atoms;
    if (idx === edges.length) {
      // console.log("Рассмотрели все связи");
      // Проверка всех атомов на попадание в допустимые валентности
      if (this.checkValences()) {
        // Сохраняем копию порядков
        const solution = {};
        for (let [key, info] of this.graph.bondInfo) {
          solution[key] = info.type;
        }
        solutions.push(solution);
        // console.log("\n");
        // console.log("\n");
        return true; // или false, если нужно найти все
      }
      // console.log("\n");
      // console.log("\n");
      return false;
    }

    const [u, v] = edges[idx];
    const key = `${Math.min(u, v)}-${Math.max(u, v)}`;
    const currentOrder = this.graph.getBondType(u, v);
    const maxOrder = this.getMaxOrderDynamic(u, v, currentSum);

    // console.log("\n");
    // console.log(`Рассматриваем связь ${u}-${v}`);

    if (maxOrder === currentOrder) {
      // console.log("Достигнуто максимальне количество связей, идем дальше");
      return this.backtrack(idx + 1, solutions, edges, currentSum);
    }

    // Перебираем возможные порядки (от 1 до maxOrder)
    for (let newOrder = currentOrder; newOrder <= maxOrder; newOrder++) {
      const delta = newOrder - currentOrder;

      if (delta === 0) {
        // console.log("Не меняем кратность");
        // просто переходим дальше
        if (this.backtrack(idx + 1, solutions, edges, currentSum)) return true;
        continue;
      }

      // Проверяем, не превысят ли суммы максимумы
      if (currentSum[u] + delta > this.getMaxValence(atoms[u].element))
        continue;
      if (currentSum[v] + delta > this.getMaxValence(atoms[v].element))
        continue;

      // console.log("Прибавляем");
      // console.log(`${u}-${v}: ${currentSum[u]}->${currentSum[u] + delta}`);

      // Применяем изменения
      currentSum[u] += delta;
      currentSum[v] += delta;
      this.graph.setBondType(u, v, newOrder);

      // Дополнительная проверка достижимости (оценка)
      if (this.isStillPossible(currentSum, edges)) {
        if (this.backtrack(idx + 1, solutions, edges, currentSum)) return true;
      }

      // console.log("Откат");
      // console.log(`${u}-${v}: ${currentSum[u]}->${currentSum[u] - delta}`);
      // Откат
      currentSum[u] -= delta;
      currentSum[v] -= delta;
      this.graph.setBondType(u, v, currentOrder);
    }
  }

  isStillPossible(currentSum, edges) {
    const atoms = this.molecule.atoms;
    for (let i = 0; i < atoms.length; i++) {
      const minVal = Math.min(...ElementData[atoms[i].element].valences);
      const maxVal = Math.max(...ElementData[atoms[i].element].valences);

      let maxPossible = currentSum[i];
      for (const [u, v] of edges) {
        if (u === i || v === i) {
          maxPossible += this.getMaxOrderDynamic(u, v, currentSum) - 1;
        }
      }
      if (maxPossible < minVal) {
        // console.log(
        //   `Число возможных новых свяезй, меньше минимальной валентности ${maxPossible} < ${minVal}`,
        // );
        return false;
      }
    }
    return true;
  }

  getEdgesWithPotentialMultiplicity(currentSum) {
    const edges = [];
    for (let [key, info] of this.graph.bondInfo) {
      const [u, v] = key.split("-").map(Number);
      const currentOrder = info.type;
      const maxOrder = this.getMaxOrderDynamic(u, v, currentSum);
      if (maxOrder > currentOrder) {
        edges.push([u, v, maxOrder]);
      }
    }
    return edges;
  }

  getMaxOrderDynamic(u, v, currentSum) {
    const atoms = this.molecule.atoms;
    const el1 = atoms[u].element;
    const el2 = atoms[v].element;
    const currentOrder = this.graph.getBondType(u, v);

    const maxTable = this.getMaxOrder(el1, el2);
    const maxVal1 = this.getMaxValence(el1);
    const maxVal2 = this.getMaxValence(el2);

    const maxFromVal1 = maxVal1 - currentSum[u] + currentOrder;
    const maxFromVal2 = maxVal2 - currentSum[v] + currentOrder;

    return Math.min(maxTable, maxFromVal1, maxFromVal2);
  }

  checkValences() {
    const atoms = this.molecule.atoms;
    const n = atoms.length;
    for (let i = 0; i < n; i++) {
      if (!this.checkValence(i)) return false;
    }
    return true;
  }

  checkValence(i) {
    const atoms = this.molecule.atoms;
    let ordersValue = 0;
    for (let j of this.graph.adjacencyList.get(i)) {
      ordersValue += this.graph.getBondType(i, j);
    }

    const valences = new Set(ElementData[atoms[i].element].valences);

    if (valences.has(ordersValue)) return true;

    // console.log(`У ${i} не допустимое число связей ${ordersValue}`);
    return false;
  }

  getMaxValence(element) {
    const atoms = this.molecule.atoms;
    const n = atoms.length;
    return Math.max(...ElementData[element].valences);
  }

  getMaxOrder(el1, el2) {
    const key = el1 < el2 ? `${el1}-${el2}` : `${el2}-${el1}`;
    return MAX_BOND_ORDER.get(key) ?? 1;
  }
}
