import * as THREE from "three";

const colorsByElement = {
  H: 0xffffff, // white
  O: 0xf00000, // red
  C: 0xc8c8c8, // light grey
  N: 0x8f8fff, // blue
  Cl: 0x00ff00, //green
  P: 0xffa500, // orange
  S: 0xffc832, // yellow
  F: 0xdaa520, // golden
  Lp: 0xffffff, // black
};

const radiusByElement = {
  H: 1.2,
  O: 1.52,
  C: 1.7,
  N: 1.55,
  Cl: 1.75,
  F: 1.47,
  S: 1.8,
  P: 1.8,
  Lp: 0,
};

Object.freeze(colorsByElement);
Object.freeze(radiusByElement);

export default class Molecule3D {
  constructor(molecule) {
    this.shapes = [];

    // --- Атомы (сферы) ---
    for (const atom of molecule.atoms) {
      const geometry = new THREE.SphereGeometry(
        radiusByElement[atom.element] / 4,
        16,
        16,
      );
      const material = new THREE.MeshStandardMaterial({
        color: colorsByElement[atom.element],
        roughness: 0.7,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(atom.position.x, atom.position.y, atom.position.z);
      this.shapes.push(mesh);
    }

    // --- Связи ---
    for (const bond of molecule.bonds) {
      const atom1 = molecule.atoms[bond.atom1];
      const atom2 = molecule.atoms[bond.atom2];

      const pointA = new THREE.Vector3(
        atom1.position.x,
        atom1.position.y,
        atom1.position.z,
      );
      const pointB = new THREE.Vector3(
        atom2.position.x,
        atom2.position.y,
        atom2.position.z,
      );

      const colorA = colorsByElement[atom1.element];
      const colorB = colorsByElement[atom2.element];
      const radius = 0.07;
      const offset = 0.12;

      // Материалы для двух половин связи
      const materialA = new THREE.MeshStandardMaterial({
        color: colorA,
        roughness: 0.7,
      });
      const materialB = new THREE.MeshStandardMaterial({
        color: colorB,
        roughness: 0.7,
      });

      let bondGroup = null;

      switch (bond.type) {
        case 1: // одинарная связь
          bondGroup = this.createSingleBondGradient(
            pointA,
            pointB,
            radius,
            materialA,
            materialB,
          );
          break;
        case 2: // двойная
          bondGroup = this.createDoubleBondGradient(
            pointA,
            pointB,
            radius,
            offset,
            materialA,
            materialB,
          );
          break;
        case 3: // тройная
          bondGroup = this.createTripleBondGradient(
            pointA,
            pointB,
            radius,
            offset,
            materialA,
            materialB,
          );
          break;
        case 4: // ароматическая
          bondGroup = this.createAromaticBondGradient(
            pointA,
            pointB,
            radius,
            offset,
            materialA,
            materialB,
          );
          break;
        default:
          continue;
      }

      if (bondGroup) {
        this.shapes.push(bondGroup);
      }
    }
  }

  // ---------- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ----------

  /**
   * Возвращает два ортогональных вектора, перпендикулярных заданному направлению.
   */
  getPerpendiculars(dir) {
    const up =
      Math.abs(dir.y) < 0.9
        ? new THREE.Vector3(0, 1, 0)
        : new THREE.Vector3(1, 0, 0);
    const perp1 = new THREE.Vector3().crossVectors(dir, up).normalize();
    if (perp1.length() < 0.001) {
      const alt = new THREE.Vector3(0, 0, 1);
      perp1.crossVectors(dir, alt).normalize();
    }
    const perp2 = new THREE.Vector3().crossVectors(dir, perp1).normalize();
    return { perp1, perp2 };
  }

  /**
   * Создаёт один стержень (цилиндр), состоящий из двух половин с разными цветами.
   * @param {THREE.Vector3} pointA - начало
   * @param {THREE.Vector3} pointB - конец
   * @param {THREE.Vector3} dirNorm - нормализованное направление A→B
   * @param {number} length - полная длина
   * @param {THREE.Vector3} offsetVec - смещение оси стержня от центральной линии
   * @param {number} radius - радиус стержня
   * @param {THREE.Material} mat1 - материал для половины от A до середины
   * @param {THREE.Material} mat2 - материал для половины от середины до B
   * @param {number} segments - число сегментов по окружности
   * @returns {THREE.Group} - группа с двумя полуцилиндрами
   */
  createHalfCylinders(
    pointA,
    pointB,
    dirNorm,
    length,
    offsetVec,
    radius,
    mat1,
    mat2,
    segments = 16,
  ) {
    const group = new THREE.Group();
    const halfLength = length / 2;
    const mid = new THREE.Vector3()
      .copy(pointA)
      .add(pointB)
      .multiplyScalar(0.5);

    const geometry = new THREE.CylinderGeometry(
      radius,
      radius,
      halfLength,
      segments,
    );
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dirNorm,
    );

    // Половина от A до середины (центр смещён от середины в сторону A на halfLength/2)
    const mesh1 = new THREE.Mesh(geometry, mat1);
    mesh1.position
      .copy(mid)
      .add(offsetVec)
      .add(dirNorm.clone().multiplyScalar(-halfLength / 2));
    mesh1.quaternion.copy(quat);
    group.add(mesh1);

    // Половина от середины до B (центр смещён от середины в сторону B на halfLength/2)
    const mesh2 = new THREE.Mesh(geometry, mat2);
    mesh2.position
      .copy(mid)
      .add(offsetVec)
      .add(dirNorm.clone().multiplyScalar(halfLength / 2));
    mesh2.quaternion.copy(quat);
    group.add(mesh2);

    return group;
  }

  // ---------- ОДИНАРНАЯ СВЯЗЬ С ГРАДИЕНТОМ ----------
  createSingleBondGradient(pointA, pointB, radius, matA, matB, segments = 16) {
    const dir = new THREE.Vector3().copy(pointB).sub(pointA);
    const length = dir.length();
    if (length === 0) return null;
    const dirNorm = dir.clone().normalize();

    const offsetVec = new THREE.Vector3(0, 0, 0); // смещения нет
    return this.createHalfCylinders(
      pointA,
      pointB,
      dirNorm,
      length,
      offsetVec,
      radius,
      matA,
      matB,
      segments,
    );
  }

  // ---------- ДВОЙНАЯ СВЯЗЬ С ГРАДИЕНТОМ ----------
  createDoubleBondGradient(
    pointA,
    pointB,
    radius,
    offset,
    matA,
    matB,
    segments = 16,
  ) {
    const dir = new THREE.Vector3().copy(pointB).sub(pointA);
    const length = dir.length();
    if (length === 0) return null;
    const dirNorm = dir.clone().normalize();

    const { perp1, perp2 } = this.getPerpendiculars(dirNorm);

    const group = new THREE.Group();

    // Первый стержень (+offset)
    const offsetVec1 = perp2.clone().multiplyScalar(offset);
    const g1 = this.createHalfCylinders(
      pointA,
      pointB,
      dirNorm,
      length,
      offsetVec1,
      radius,
      matA,
      matB,
      segments,
    );
    group.add(g1);

    // Второй стержень (-offset)
    const offsetVec2 = perp2.clone().multiplyScalar(-offset);
    const g2 = this.createHalfCylinders(
      pointA,
      pointB,
      dirNorm,
      length,
      offsetVec2,
      radius,
      matA,
      matB,
      segments,
    );
    group.add(g2);

    return group;
  }

  // ---------- ТРОЙНАЯ СВЯЗЬ С ГРАДИЕНТОМ ----------
  createTripleBondGradient(
    pointA,
    pointB,
    radius,
    offset,
    matA,
    matB,
    segments = 16,
  ) {
    const dir = new THREE.Vector3().copy(pointB).sub(pointA);
    const length = dir.length();
    if (length === 0) return null;
    const dirNorm = dir.clone().normalize();

    const { perp1, perp2 } = this.getPerpendiculars(dirNorm);

    const group = new THREE.Group();
    const angles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

    for (const angle of angles) {
      const direction = new THREE.Vector3()
        .addScaledVector(perp1, Math.cos(angle))
        .addScaledVector(perp2, Math.sin(angle))
        .normalize();
      const offsetVec = direction.multiplyScalar(offset);
      const g = this.createHalfCylinders(
        pointA,
        pointB,
        dirNorm,
        length,
        offsetVec,
        radius,
        matA,
        matB,
        segments,
      );
      group.add(g);
    }

    return group;
  }

  // ---------- АРОМАТИЧЕСКАЯ СВЯЗЬ С ГРАДИЕНТОМ ----------
  createAromaticBondGradient(
    pointA,
    pointB,
    radius,
    offset,
    matA,
    matB,
    segments = 16,
  ) {
    const dir = new THREE.Vector3().copy(pointB).sub(pointA);
    const length = dir.length();
    if (length === 0) return null;
    const dirNorm = dir.clone().normalize();

    const { perp1, perp2 } = this.getPerpendiculars(dirNorm);

    const group = new THREE.Group();

    // Первый стержень (+offset)
    const offsetVec1 = perp2.clone().multiplyScalar(offset);
    const g1 = this.createHalfCylinders(
      pointA,
      pointB,
      dirNorm,
      length,
      offsetVec1,
      radius,
      matA,
      matB,
      segments,
    );
    group.add(g1);

    // Второй стержень (-offset)
    const offsetVec2 = perp2.clone().multiplyScalar(-offset);
    const g2 = this.createHalfCylinders(
      pointA,
      pointB,
      dirNorm,
      length,
      offsetVec2,
      0.03,
      matA,
      matB,
      segments,
    );
    group.add(g2);

    return group;
  }

  // ---------- УПРАВЛЕНИЕ СЦЕНОЙ ----------
  remove() {
    for (const shape of this.shapes) {
      shape.geometry?.dispose();
      if (Array.isArray(shape.material)) {
        shape.material.forEach((m) => m.dispose());
      } else {
        shape.material?.dispose();
      }
    }
  }

  addToScene(scene) {
    for (const shape of this.shapes) {
      scene.add(shape);
    }
  }

  removeFromScene(scene) {
    for (const shape of this.shapes) {
      scene.remove(shape);
    }
  }
}
