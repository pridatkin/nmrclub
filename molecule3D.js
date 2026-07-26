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

    let geometry = null;
    let material = null;
    let shape = null;
    let atom = null;

    for (atom of molecule.atoms) {
      geometry = new THREE.SphereGeometry(
        radiusByElement[atom.element] / 4,
        16,
        16,
      );
      material = new THREE.MeshStandardMaterial({
        color: colorsByElement[atom.element],
        roughness: 0.7,
      });
      shape = new THREE.Mesh(geometry, material);
      shape.position.set(atom.position.x, atom.position.y, atom.position.z);
      this.shapes.push(shape);
    }

    let pointA = null;
    let pointB = null;
    let midPoint = null;
    let atom1 = null;
    let atom2 = null;

    for (let bond of molecule.bonds) {
      atom1 = molecule.atoms[bond.atom1];
      atom2 = molecule.atoms[bond.atom2];

      pointA = new THREE.Vector3(
        atom1.position.x,
        atom1.position.y,
        atom1.position.z,
      );

      pointB = new THREE.Vector3(
        atom2.position.x,
        atom2.position.y,
        atom2.position.z,
      );

      midPoint = new THREE.Vector3()
        .copy(pointA)
        .add(pointB)
        .multiplyScalar(0.5);

      material = new THREE.MeshStandardMaterial({
        color: colorsByElement[atom1.element],
        roughness: 0.7,
      });

      shape = this.createCylinderBetweenPoints(pointA, midPoint, 0.1, material);
      this.shapes.push(shape);

      material = new THREE.MeshStandardMaterial({
        color: colorsByElement[atom2.element],
        roughness: 0.7,
      });

      shape = this.createCylinderBetweenPoints(pointB, midPoint, 0.1, material);
      this.shapes.push(shape);
    }
  }

  createCylinderBetweenPoints(pointA, pointB, radius, material) {
    // Вектор от A к B
    const direction = new THREE.Vector3().copy(pointB).sub(pointA);
    const length = direction.length();

    // Если точки совпадают, цилиндр нулевой длины не имеет смысла
    if (length === 0) return null;

    // Средняя точка (центр цилиндра)
    const midPoint = new THREE.Vector3()
      .copy(pointA)
      .add(pointB)
      .multiplyScalar(0.5);

    // Геометрия цилиндра: высота = расстояние между точками
    const geometry = new THREE.CylinderGeometry(radius, radius, length, 16);
    const mesh = new THREE.Mesh(geometry, material);

    // Позиционируем в центр
    mesh.position.copy(midPoint);

    // Ориентируем цилиндр вдоль направления
    // Базовый вектор оси Y (0,1,0) должен совпасть с направлением (нормализованным)
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      up,
      direction.clone().normalize(),
    );
    mesh.quaternion.copy(quat);

    return mesh;
  }

  remove() {
    for (let shape of this.shapes) {
      shape.geometry.dispose();
      shape.material.dispose();
    }
  }

  addToScene(scene) {
    for (let shape of this.shapes) {
      scene.add(shape);
    }
  }

  removeFromScene(scene) {
    for (let shape of this.shapes) {
      scene.remove(shape);
    }
  }
}
