import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const mat = (color: string, metalness = 0, roughness = 0.48) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
export function add(
  geometry: T.BufferGeometry,
  material: T.Material,
  parent: T.Object3D,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export const ball = (
  r: number,
  m: T.Material,
  p: T.Object3D,
  x = 0,
  y = 0,
  z = 0,
) => add(new T.SphereGeometry(r, 24, 16), m, p, x, y, z);
export const block = (
  w: number,
  h: number,
  d: number,
  m: T.Material,
  p: T.Object3D,
  x = 0,
  y = 0,
  z = 0,
  r = 0.012,
) =>
  add(
    new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3)),
    m,
    p,
    x,
    y,
    z,
  );
export const cyl = (
  r: number,
  h: number,
  m: T.Material,
  p: T.Object3D,
  x = 0,
  y = 0,
  z = 0,
  bottom = r,
  sides = 32,
) => add(new T.CylinderGeometry(r, bottom, h, sides), m, p, x, y, z);
export const cone = (
  r: number,
  h: number,
  m: T.Material,
  p: T.Object3D,
  x = 0,
  y = 0,
  z = 0,
  sides = 16,
) => add(new T.ConeGeometry(r, h, sides), m, p, x, y, z);
export const ring = (
  r: number,
  tube: number,
  m: T.Material,
  p: T.Object3D,
  x = 0,
  y = 0,
  z = 0,
  arc = Math.PI * 2,
) => add(new T.TorusGeometry(r, tube, 8, 48, arc), m, p, x, y, z);
export function tube(
  points: number[][],
  radius: number,
  m: T.Material,
  p: T.Object3D,
) {
  return add(
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        points.map((v) => new T.Vector3(...(v as [number, number, number]))),
      ),
      48,
      radius,
      7,
      false,
    ),
    m,
    p,
  );
}
export function branch(p: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}
export function disposeObject(root: T.Object3D) {
  const geometries = new Set<T.BufferGeometry>(),
    materials = new Set<T.Material>(),
    textures = new Set<T.Texture>();
  root.traverse((obj) => {
    if (obj instanceof T.Mesh || obj instanceof T.Points) {
      geometries.add(obj.geometry);
      for (const m of Array.isArray(obj.material)
        ? obj.material
        : [obj.material]) {
        materials.add(m);
        for (const v of Object.values(m))
          if (v instanceof T.Texture) textures.add(v);
      }
    }
  });
  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
}
