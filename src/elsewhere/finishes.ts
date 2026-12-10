import * as T from "three";
import { ball, block, cyl, mat, ring } from "./geometry";
import type { EditionId } from "./editions";
import { displayFootprint } from "./specimenDisplay";
/** Change physical surfaces, not a screen-space color filter. Preserve the sculpture's identity. */
export function applyFinish(root: T.Group, edition: EditionId): T.Group {
  if (edition === "studio") return root;
  const materials = new Map<T.Material, T.Material>();
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    const convert = (original: T.Material) => {
      if (materials.has(original)) return materials.get(original)!;
      const old = original as T.MeshStandardMaterial;
      if (!old.color) return original;
      const glass = old.transparent && old.opacity < 0.5,
        color = old.color.clone(),
        hsl = { h: 0, s: 0, l: 0 };
      color.getHSL(hsl, T.SRGBColorSpace);
      if (edition === "afterglow") color.lerp(new T.Color("#d7b5db"), 0.17);
      if (edition === "holographic") color.lerp(new T.Color("#a4d6d0"), 0.14);
      if (edition === "auric")
        color.set(
          hsl.l < 0.29 ? "#253836" : hsl.s < 0.2 ? "#e6cf8d" : "#d0a75c",
        );
      if (edition === "japan")
        color.set(
          hsl.l < 0.43
            ? "#284d7b"
            : hsl.l > 0.67
              ? "#f3eee2"
              : hsl.s > 0.35
                ? "#5279a5"
                : "#e5e0d1",
        );
      if (edition === "singular")
        color.set(
          hsl.l < 0.3 ? "#1b2532" : hsl.s > 0.25 ? "#777199" : "#b8bcc3",
        );
      const physical = new T.MeshPhysicalMaterial({
        color,
        metalness: glass
          ? 0.1
          : edition === "auric"
            ? 0.82
            : edition === "singular"
              ? 0.85
              : edition === "japan"
                ? 0.14
                : 0.28,
        roughness: glass ? 0.13 : edition === "japan" ? 0.2 : 0.23,
        clearcoat: 1,
        clearcoatRoughness: 0.13,
        iridescence:
          edition === "holographic"
            ? 1
            : edition === "singular"
              ? 0.95
              : edition === "afterglow"
                ? 0.45
                : 0,
        iridescenceIOR: 1.4,
        iridescenceThicknessRange: [100, 450],
        transparent: old.transparent,
        opacity: old.opacity,
        side: old.side,
        depthWrite: old.depthWrite,
        emissive: old.emissive?.clone(),
        emissiveIntensity: old.emissiveIntensity || 0,
      });
      materials.set(original, physical);
      return physical;
    };
    obj.material = Array.isArray(obj.material)
      ? obj.material.map(convert)
      : convert(obj.material);
  });
  // Original materials are no longer referenced by the model; release their programs.
  materials.forEach((_, m) => m.dispose());
  const accent = new T.Group();
  accent.name = "edition-accent";
  root.add(accent);
  const finish = {
    afterglow: { pedestal: "#74798d", rim: "#e0cbd5", medallion: "#e6d2dc" },
    holographic: { pedestal: "#476c70", rim: "#a8d5cc", medallion: "#bddbcd" },
    auric: { pedestal: "#30352d", rim: "#d4af61", medallion: "#e9cb81" },
    japan: { pedestal: "#233e67", rim: "#c7ab70", medallion: "#a7483c" },
    singular: { pedestal: "#242634", rim: "#9c92c3", medallion: "#b8add8" },
  }[edition];
  const { bottom, width, depth, height } = displayFootprint(root);
  // Display bases follow the actual specimen and never float below short sculptures.
  const radius = Math.max(0.29, Math.hypot(width, depth) * 0.43);
  const dark = mat(finish.pedestal, 0.44, 0.29);
  const rim = new T.MeshPhysicalMaterial({
    color: finish.rim,
    metalness: 0.72,
    roughness: 0.28,
    clearcoat: 0.62,
    iridescence: edition === "holographic" || edition === "singular" ? 0.74 : 0,
  });
  const top = new T.MeshPhysicalMaterial({
    color: edition === "japan" ? "#dedccf" : finish.pedestal,
    metalness: 0.29,
    roughness: 0.3,
    clearcoat: 0.76,
  });
  const foot = cyl(
    radius * 0.91,
    0.028,
    dark,
    accent,
    0,
    bottom - 0.088,
    0,
    radius * 0.88,
    48,
  );
  foot.name = "edition-foot";
  cyl(radius, 0.04, dark, accent, 0, bottom - 0.056, 0, radius * 0.94, 48);
  cyl(radius * 1.005, 0.01, rim, accent, 0, bottom - 0.036, 0, radius, 48);
  cyl(radius * 0.971, 0.031, top, accent, 0, bottom - 0.013, 0, radius, 48);
  const groove = ring(radius * 0.91, 0.0017, rim, accent, 0, bottom + 0.004, 0);
  groove.rotation.x = Math.PI / 2;
  if (edition === "japan") {
    const seal = block(
      0.077,
      0.007,
      0.057,
      mat(finish.medallion, 0.12, 0.32),
      accent,
      -radius * 0.47,
      bottom + 0.006,
      radius * 0.63,
      0.006,
    );
    seal.rotation.y = 0.23;
    for (let i = 0; i < 2; i++)
      block(0.041, 0.001, 0.003, rim, seal, 0, 0.004, (i - 0.5) * 0.014, 0.001);
  } else {
    const mark = mat(finish.medallion, 0.64, 0.22);
    for (let i = 0; i < (edition === "auric" ? 3 : 1); i++)
      ball(
        0.008,
        mark,
        accent,
        (i - (edition === "auric" ? 1 : 0)) * 0.029,
        bottom + 0.006,
        radius * 0.73,
      );
  }
  if (edition === "holographic" || edition === "singular") {
    const glass = new T.MeshPhysicalMaterial({
      color: edition === "singular" ? "#9d90cc" : "#9ed2c5",
      metalness: 0.64,
      roughness: 0.25,
      iridescence: 1,
      iridescenceThicknessRange: [130, 450],
    });
    const orbit = Math.min(
      0.59,
      Math.max(0.38, Math.hypot(width, height, depth) * 0.53),
    );
    const halo = ring(orbit, 0.0038, glass, accent, 0, 0.03, -0.085);
    halo.rotation.set(0.51, -0.38, 0.12);
    halo.name = "edition-halo";
    if (edition === "singular") {
      const second = ring(orbit * 0.92, 0.0032, glass, accent, 0, 0.03, -0.066);
      second.rotation.set(-0.73, 0.55, -0.12);
    }
  }
  root.userData.supportY = bottom - 0.102;
  return root;
}
