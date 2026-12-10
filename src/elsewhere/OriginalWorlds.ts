import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { World } from "./worlds";
function makeMaterial(color: string, metalness = 0, roughness = 0.55) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}
function box(
  w: number,
  h: number,
  d: number,
  r: number,
  material: THREE.Material,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function sphere(
  radius: number,
  material: THREE.Material,
  parent: THREE.Object3D,
  x = 0,
  y = 0,
  z = 0,
  segments = 24,
) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, segments, segments / 2),
    material,
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
function cylinder(
  top: number,
  bottom: number,
  height: number,
  material: THREE.Material,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  segments = 32,
) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(top, bottom, height, segments),
    material,
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
function cone(
  radius: number,
  h: number,
  material: THREE.Material,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(radius, h, 9), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
export function makeOriginalWorld(kind: World["id"], large = false) {
  const group = new THREE.Group(),
    green = makeMaterial("#728763"),
    darkGreen = makeMaterial("#385e4d"),
    cream = makeMaterial("#f0e5c8"),
    red = makeMaterial("#af5342"),
    wood = makeMaterial("#87614b"),
    brass = makeMaterial("#c7a96a", 0.56, 0.32),
    litho = makeMaterial("#554a42", 0.19, 0.49),
    porcelain = makeMaterial("#ebe7d5", 0.08, 0.26),
    water = makeMaterial("#8bbfc0", 0.15, 0.3);
  if (kind === "saturn" || kind === "moon") {
    const planet = sphere(
      0.32,
      makeMaterial(kind === "saturn" ? "#d4a175" : "#b9bec8"),
      group,
    );
    if (kind === "saturn") {
      // Thin separated bands, rather than a single thick ring.
      const disk = new THREE.Group();
      disk.rotation.set(1.2, 0.2, 0);
      group.add(disk);
      for (const [inner, outer, color, metal] of [
        [0.368, 0.412, "#aa8f72", 0.32],
        [0.416, 0.469, "#dfc8a7", 0.25],
        [0.475, 0.54, "#d4ba8e", 0.34],
      ] as const) {
        const material = makeMaterial(color, metal, 0.36);
        material.side = THREE.DoubleSide;
        disk.add(
          new THREE.Mesh(new THREE.RingGeometry(inner, outer, 72), material),
        );
        disk.add(
          new THREE.Mesh(
            new THREE.TorusGeometry(outer, 0.0033, 5, 72),
            material,
          ),
        );
      }
      const ochre = makeMaterial("#bc8d6c", 0.04, 0.4);
      for (const [latitude, width] of [
        [-0.42, 0.087],
        [0.07, 0.06],
        [0.41, 0.043],
      ] as const) {
        const band = new THREE.Mesh(
          new THREE.SphereGeometry(
            0.321,
            40,
            6,
            0,
            Math.PI * 2,
            Math.PI / 2 - latitude - width / 2,
            width,
          ),
          ochre,
        );
        group.add(band);
      }
    } else {
      const ash = makeMaterial("#858d9f", 0.03, 0.63),
        edge = makeMaterial("#acb4bf", 0.05, 0.59);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.399,
          vertical = 1 - (2 * i + 1) / 11,
          radius = Math.sqrt(1 - vertical * vertical);
        const normal = new THREE.Vector3(
          Math.cos(a) * radius,
          vertical,
          Math.sin(a) * radius,
        );
        const crater = new THREE.Group();
        crater.position.copy(normal).multiplyScalar(0.319);
        crater.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 0, 1),
          normal,
        );
        const r = 0.015 + (i % 4) * 0.008;
        const scar = new THREE.Mesh(new THREE.CircleGeometry(r, 16), ash);
        const lip = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.0027, 5, 16),
          edge,
        );
        scar.position.z = 0.0005;
        lip.position.z = 0.002;
        crater.add(scar, lip);
        group.add(crater);
      }
      const pole = cylinder(0.008, 0.008, 0.34, cream, group, 0.14, 0.39, 0, 8);
      pole.rotation.z = -0.1;
      box(0.18, 0.1, 0.01, 0.005, red, group, 0.23, 0.5, 0);
    }
    planet.rotation.z = 0.15;
  } else if (kind === "garden") {
    for (let i = 0; i < 7; i++)
      sphere(
        0.18 + (i % 3) * 0.03,
        cream,
        group,
        Math.sin(i * 3.8) * 0.28,
        Math.cos(i * 2) * 0.05 - 0.15,
        Math.cos(i * 3.8) * 0.16,
      );
    cylinder(0.24, 0.2, 0.09, green, group, 0, -0.04, 0);
    cylinder(0.236, 0.237, 0.01, brass, group, 0, -0.016, 0, 36);
    cylinder(0.226, 0.23, 0.016, green, group, 0, -0.009, 0, 36);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const leaf = sphere(
        0.043,
        darkGreen,
        group,
        0.148 * Math.sin(a),
        0.005,
        0.148 * Math.cos(a),
        12,
      );
      leaf.scale.set(0.52, 0.23, 1.4);
      leaf.rotation.y = a + 0.35;
    }
    for (let i = 0; i < 5; i++) {
      const x = Math.sin(i * 2.4) * 0.17,
        z = Math.cos(i * 2.4) * 0.13;
      cylinder(0.009, 0.009, 0.19, darkGreen, group, x, 0.08, z, 6);
      for (let k = 0; k < 5; k++)
        sphere(
          0.034,
          makeMaterial(i % 2 ? "#d59a89" : "#ddd293"),
          group,
          x + Math.cos(k * 1.26) * 0.038,
          0.2 + Math.sin(k * 1.26) * 0.025,
          z,
          10,
        );
      sphere(0.021, cream, group, x, 0.2, z, 10);
    }
  } else {
    const base = cylinder(
      0.4,
      0.34,
      0.13,
      kind === "lake" ? water : green,
      group,
      0,
      -0.23,
      0,
      48,
    );
    base.scale.z = 0.8;
    cylinder(0.34, 0.26, 0.18, makeMaterial("#ad9674"), group, 0, -0.35, 0, 11);
    if (kind === "island") {
      cylinder(0.07, 0.095, 0.41, cream, group, 0.08, 0.02, 0, 10);
      cylinder(0.073, 0.081, 0.07, red, group, 0.08, 0.01, 0, 10);
      cone(0.14, 0.11, red, group, 0.08, 0.34, 0);
      // The lantern gallery has a walking ring, glazing and six fine mullions.
      cylinder(0.114, 0.115, 0.015, brass, group, 0.08, 0.2, 0, 24);
      cylinder(0.089, 0.089, 0.013, litho, group, 0.08, 0.296, 0, 16);
      const lens = makeMaterial("#819a92", 0.37, 0.16);
      cylinder(0.092, 0.092, 0.063, lens, group, 0.08, 0.25, 0, 24);
      for (let i = 0; i < 6; i++) {
        const t = (i * Math.PI) / 3;
        cylinder(
          0.0044,
          0.0044,
          0.084,
          porcelain,
          group,
          0.08 + Math.cos(t) * 0.096,
          0.248,
          Math.sin(t) * 0.096,
          6,
        );
      }
      box(0.039, 0.054, 0.009, 0.003, litho, group, 0.079, -0.125, 0.089);
      sphere(0.0055, brass, group, 0.091, -0.127, 0.095, 10);
      for (let i = 0; i < 4; i++) {
        box(
          0.03 - i * 0.003,
          0.008,
          0.018,
          0.002,
          porcelain,
          group,
          0.087 + i * 0.012,
          -0.158,
          0.116 + i * 0.037,
        ).rotation.y = 0.38;
      }
      for (const [x, z] of [
        [-0.2, -0.02],
        [-0.1, 0.16],
        [0.23, 0.08],
      ]) {
        cylinder(0.012, 0.017, 0.15, wood, group, x, -0.09, z, 6);
        cone(0.08, 0.22, darkGreen, group, x, 0.04, z);
      }
    } else if (kind === "cabin") {
      box(0.28, 0.21, 0.25, 0.008, wood, group, 0.05, -0.08, 0.05);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.19, 4), red);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0.05, 0.12, 0.05);
      group.add(roof);
      const trim = makeMaterial("#6c4431", 0.03, 0.48);
      for (const y of [
        -0.158, -0.132, -0.106, -0.08, -0.054, -0.028, -0.002, 0.024,
      ]) {
        box(0.255, 0.005, 0.004, 0.001, trim, group, 0.05, y, 0.176);
      }
      box(0.071, 0.084, 0.006, 0.001, trim, group, 0.05, -0.06, 0.184);
      const warm = new THREE.MeshStandardMaterial({
        color: "#f2cf82",
        emissive: "#925b24",
        emissiveIntensity: 0.24,
        roughness: 0.36,
      });
      box(0.057, 0.07, 0.006, 0.001, warm, group, 0.05, -0.06, 0.188);
      box(0.058, 0.005, 0.003, 0.001, trim, group, 0.05, -0.06, 0.193);
      box(0.005, 0.071, 0.003, 0.001, trim, group, 0.05, -0.06, 0.193);
      box(0.046, 0.105, 0.008, 0.003, trim, group, 0.143, -0.114, 0.179);
      sphere(0.006, brass, group, 0.154, -0.123, 0.185, 10);
      box(0.059, 0.016, 0.033, 0.004, porcelain, group, 0.143, -0.158, 0.194);
      cylinder(0.02, 0.02, 0.155, litho, group, 0.13, 0.186, 0.02, 8);
      box(0.052, 0.014, 0.051, 0.004, porcelain, group, 0.13, 0.262, 0.02);
      for (const [x, z] of [
        [-0.23, -0.02],
        [-0.13, -0.19],
        [0.25, -0.15],
      ]) {
        cylinder(0.012, 0.017, 0.18, wood, group, x, -0.11, z, 6);
        cone(0.1, 0.32, darkGreen, group, x, 0.11, z);
      }
    } else {
      const boat = sphere(0.14, wood, group, 0, -0.12, 0.05, 16);
      boat.scale.set(0.65, 0.22, 1.4);
      const lining = sphere(0.14, litho, group, 0, -0.092, 0.05, 20);
      lining.scale.set(0.58, 0.045, 1.31);
      for (const z of [-0.023, 0.084, 0.17]) {
        box(
          0.131 - 0.37 * Math.max(0, z - 0.08),
          0.011,
          0.023,
          0.004,
          cream,
          group,
          0,
          -0.086,
          z,
        );
      }
      box(0.029, 0.014, 0.045, 0.003, brass, group, 0, -0.087, 0.223);
      const paddle = box(
        0.025,
        0.018,
        0.4,
        0.006,
        cream,
        group,
        0.05,
        -0.09,
        0.04,
      );
      paddle.rotation.y = -0.8;
      for (let i = 0; i < 3; i++) {
        const ripple = new THREE.Mesh(
          new THREE.TorusGeometry(0.12 + i * 0.09, 0.004, 3, 40),
          makeMaterial("#d1e3d8"),
        );
        ripple.rotation.x = Math.PI / 2;
        ripple.position.set(0, -0.158, 0.05);
        group.add(ripple);
      }
    }
  }
  if (large) group.scale.setScalar(3);
  return group;
}
