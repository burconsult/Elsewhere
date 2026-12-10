import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { Pressing } from "./editions";
import { applyFinish } from "./finishes";
import type { MachineAnchors, VendPhase } from "./vending";
import { vendingTiming } from "./vending";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Atmosphere, World } from "./worlds";
import { disposeObject } from "./geometry";
import { makeWorld } from "./sculptures";
import { createSceneWeather } from "./sceneWeather";
import {
  addCabinetWear,
  glassReflection,
  marqueeTexture,
  specimenPlaque,
  wornEnamel,
} from "./cabinetArt";
import { contactMap, displayFootprint, seatedHeight } from "./specimenDisplay";

type Props = {
  phase: VendPhase;
  vend: { world: World; copy: Pressing; reduced: boolean } | null;
  coin: number;
  anchors: RefObject<MachineAnchors>;
  pullMotion: RefObject<number>;
  wakeLever: RefObject<(() => void) | null>;
  reduced: boolean;
  stock: readonly World[];
  atmosphere: Atmosphere;
  effects: boolean;
  onReady: () => void;
};
function labelTexture(
  text: string,
  options: {
    background?: string;
    color?: string;
    size?: number;
    width?: number;
    height?: number;
    font?: string;
  } = {},
) {
  const canvas = document.createElement("canvas");
  canvas.width = options.width || 1024;
  canvas.height = options.height || 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = options.background || "#f0e8d5";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = options.color || "#243a30";
  ctx.font = `${options.size || 105}px ${options.font || "monospace"}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  text
    .split("\n")
    .forEach((line, i, lines) =>
      ctx.fillText(
        line,
        canvas.width / 2,
        canvas.height / 2 +
          (i - (lines.length - 1) / 2) * (options.size || 105) * 1.15,
      ),
    );
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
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

export default function Machine({
  phase,
  vend,
  coin,
  anchors,
  pullMotion,
  wakeLever,
  reduced,
  stock,
  atmosphere,
  effects,
  onReady,
}: Props) {
  const host = useRef<HTMLDivElement>(null),
    controls = useRef<{
      state: (state: VendPhase, press: Props["vend"], token: number) => void;
      atmosphere: (mode: Atmosphere) => void;
      stock: (items: readonly World[]) => void;
      effects: (value: boolean) => void;
    } | null>(null),
    ready = useRef(onReady);
  const effectsRef = useRef(effects),
    reducedRef = useRef(reduced);
  effectsRef.current = effects;
  reducedRef.current = reduced;
  const atmosphereRef = useRef(atmosphere),
    stockRef = useRef(stock);
  const stateRef = useRef({ phase, vend, coin });
  stateRef.current = { phase, vend, coin };
  atmosphereRef.current = atmosphere;
  stockRef.current = stock;
  const [failed, setFailed] = useState(false);
  ready.current = onReady;
  useEffect(() => {
    controls.current?.atmosphere(atmosphere);
  }, [atmosphere]);
  useEffect(() => {
    controls.current?.stock(stock);
  }, [stock]);
  useEffect(() => {
    controls.current?.state(phase, vend, coin);
  }, [phase, vend, coin]);
  useEffect(() => {
    controls.current?.effects(effects);
  }, [effects]);
  useEffect(() => {
    if (!host.current) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFailed(true);
      ready.current();
      return;
    }
    const element = host.current;
    element.appendChild(renderer.domElement);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);
    camera.position.set(6, 3.7, 11);
    camera.lookAt(0, 0, 0);
    const pmrem = new THREE.PMREMGenerator(renderer),
      room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.03);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.65;
    room.dispose();
    pmrem.dispose();
    const ambient = new THREE.HemisphereLight("#fff4e0", "#77778b", 1.55);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight("#fff1d6", 2.7);
    sun.position.set(-5, 8, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -6;
    sun.shadow.camera.right = 6;
    sun.shadow.camera.top = 7;
    sun.shadow.camera.bottom = -6;
    sun.shadow.normalBias = 0.03;
    sun.shadow.bias = -0.0002;
    sun.shadow.radius = 5;
    scene.add(sun);
    const fill = new THREE.DirectionalLight("#d3d1ff", 0.9);
    fill.position.set(5, 1, -4);
    scene.add(fill);
    const machine = new THREE.Group();
    scene.add(machine);
    machine.rotation.y = 0.065;
    const enamel = makeMaterial("#e8ddba", 0.2, 0.33),
      side = makeMaterial("#bfb598", 0.23, 0.45),
      red = makeMaterial("#bb4839", 0.17, 0.35),
      dark = makeMaterial("#263d37", 0.15, 0.48),
      chrome = makeMaterial("#d1d3ce", 0.85, 0.22),
      black = makeMaterial("#222d28", 0.15, 0.4),
      trim = makeMaterial("#aca994", 0.8, 0.35);
    const skin = wornEnamel();
    for (const material of [enamel, side, red, trim]) material.map = skin;
    box(3.3, 5.7, 1.7, 0.18, side, machine, 0, 0.12, -0.22);
    box(3.32, 0.88, 2.2, 0.14, red, machine, 0, 2.54, 0.03);
    box(0.29, 4.78, 0.55, 0.065, enamel, machine, -1.45, -0.31, 0.94);
    box(0.29, 4.78, 0.55, 0.065, enamel, machine, 1.45, -0.31, 0.94);
    box(2.9, 1.04, 0.55, 0.065, enamel, machine, 0, -1.31, 0.94);
    box(2.93, 0.32, 0.61, 0.05, enamel, machine, 0, -2.65, 0.99);
    for (const x of [-1.29, 1.29])
      box(0.27, 0.81, 0.63, 0.05, enamel, machine, x, -2.17, 0.98);
    box(2.9, 0.22, 0.55, 0.045, enamel, machine, 0, 2.05, 0.94);
    box(3.04, 0.645, 0.05, 0.045, trim, machine, 0, 2.55, 1.14);
    box(2.95, 0.584, 0.045, 0.024, red, machine, 0, 2.55, 1.166);
    const signFace = new THREE.MeshStandardMaterial({
      roughness: 0.52,
      metalness: 0.11,
      emissive: "#4d281c",
      emissiveIntensity: 0.16,
    });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.905, 0.551),
      signFace,
    );
    sign.position.set(0, 2.55, 1.193);
    machine.add(sign);
    const signMaps = new Map<Atmosphere, THREE.Texture>();
    function drawSign(mode: Atmosphere) {
      let map = signMaps.get(mode);
      if (!map) {
        map = marqueeTexture(mode);
        signMaps.set(mode, map);
      }
      signFace.map = map;
      signFace.needsUpdate = true;
    }
    const redrawSign = () => {
      if (disposed) return;
      signMaps.forEach((t) => t.dispose());
      signMaps.clear();
      drawSign(activeAtmosphere);
      wake();
    };
    // The crown is a rolled enamel cap: no fastener passes through its top edge.
    box(3.2, 0.019, 0.025, 0.008, side, machine, 0, 2.106, 1.11);
    addCabinetWear(machine);
    // Recessed display, shelves, and six real miniature worlds.
    for (const x of [-1.34, 1.28])
      box(0.09, 2.91, 0.18, 0.03, trim, machine, x, 0.65, 1.43);
    for (const y of [-0.76, 2.06])
      box(2.72, 0.09, 0.18, 0.03, trim, machine, -0.03, y, 1.43);
    for (const x of [-1.24, 1.18])
      box(0.1, 2.75, 0.8, 0.015, dark, machine, x, 0.65, 1.02);
    box(2.56, 2.76, 0.09, 0.06, dark, machine, -0.03, 0.65, 0.71);
    box(
      2.43,
      0.08,
      0.1,
      0.025,
      new THREE.MeshStandardMaterial({
        color: "#f5e6ba",
        emissive: "#e9d3a1",
        emissiveIntensity: 0.75,
      }),
      machine,
      -0.03,
      1.96,
      1.1,
    );
    const windowLight = new THREE.PointLight("#ffe8b7", 1.2, 4);
    windowLight.position.set(0, 1.65, 1.42);
    machine.add(windowLight);
    const windowInset = makeMaterial("#202b29", 0.08, 0.74);
    const deck = makeMaterial("#8d9787", 0.45, 0.4);
    const brassEdge = makeMaterial("#b7a579", 0.69, 0.32);
    const plaqueBack = makeMaterial("#484c3f", 0.3, 0.55);
    const contactInk = contactMap();
    // Separate rubber glazing bead, recessed steel frame and actual window fixings.
    for (const x of [-1.272, 1.212])
      box(0.037, 2.72, 0.024, 0.009, windowInset, machine, x, 0.65, 1.522);
    for (const y of [-0.7, 2.0])
      box(2.49, 0.036, 0.024, 0.009, windowInset, machine, -0.03, y, 1.522);
    for (const x of [-1.34, 1.28])
      for (const y of [-0.748, 2.04]) {
        cylinder(
          0.025,
          0.025,
          0.006,
          windowInset,
          machine,
          x,
          y,
          1.521,
          14,
        ).rotation.x = Math.PI / 2;
        cylinder(
          0.018,
          0.018,
          0.007,
          trim,
          machine,
          x,
          y,
          1.525,
          14,
        ).rotation.x = Math.PI / 2;
        box(
          0.023,
          0.004,
          0.002,
          0.001,
          windowInset,
          machine,
          x,
          y,
          1.529,
        ).rotation.z = 0.54;
      }
    const stockScale = 0.79;
    const stockSlots: {
      mini: THREE.Group;
      base: THREE.Mesh;
      label: THREE.Mesh;
      shade: THREE.Mesh;
      x: number;
      surface: number;
    }[] = [];
    function floorPatch(
      w: number,
      d: number,
      opacity: number,
      parent: THREE.Object3D,
      x: number,
      y: number,
      z: number,
    ) {
      const patch = new THREE.Mesh(
        new THREE.PlaneGeometry(w, d),
        new THREE.MeshBasicMaterial({
          map: contactInk,
          opacity,
          transparent: true,
          depthWrite: false,
        }),
      );
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(x, y, z);
      parent.add(patch);
      return patch;
    }
    const bulbs = new THREE.MeshStandardMaterial({
      color: "#ece1bd",
      emissive: "#fae3ad",
      emissiveIntensity: 0.85,
      roughness: 0.48,
    });
    box(2.2, 0.021, 0.039, 0.006, bulbs, machine, -0.03, 0.822, 1.284);
    const lowerLight = new THREE.PointLight("#ffe3b1", 0.44, 2.3);
    lowerLight.position.set(-0.3, 0.73, 1.28);
    machine.add(lowerLight);
    for (let row = 0; row < 2; row++) {
      const rail = 1.31 - row * 1.2;
      const surface = rail - 0.332;
      box(2.44, 0.055, 0.69, 0.012, deck, machine, -0.03, rail - 0.432, 1.06);
      box(2.45, 0.114, 0.035, 0.011, dark, machine, -0.03, rail - 0.442, 1.403);
      box(
        2.46,
        0.015,
        0.02,
        0.006,
        brassEdge,
        machine,
        -0.03,
        rail - 0.389,
        1.425,
      );
      for (let col = 0; col < 3; col++) {
        const x = -0.84 + col * 0.81,
          w = stockRef.current[row * 3 + col],
          mini = makeWorld(w.id);
        mini.scale.setScalar(stockScale);
        mini.position.set(
          x,
          seatedHeight(surface, displayFootprint(mini).bottom, stockScale),
          1.06,
        );
        machine.add(mini);
        cylinder(
          0.287,
          0.313,
          0.041,
          plaqueBack,
          machine,
          x,
          rail - 0.388,
          1.06,
          36,
        );
        const base = cylinder(
          0.299,
          0.306,
          0.042,
          makeMaterial(w.color, 0.21, 0.45),
          machine,
          x,
          surface - 0.021,
          1.06,
          36,
        );
        const shade = floorPatch(
          0.44,
          0.41,
          0.48,
          machine,
          x,
          surface + 0.001,
          1.06,
        );
        box(
          0.327,
          0.112,
          0.022,
          0.012,
          plaqueBack,
          machine,
          x,
          rail - 0.448,
          1.432,
        );
        const label = box(
          0.296,
          0.089,
          0.008,
          0.004,
          new THREE.MeshStandardMaterial({
            map: specimenPlaque(w.number),
            roughness: 0.71,
          }),
          machine,
          x,
          rail - 0.446,
          1.446,
        );
        stockSlots.push({ mini, base, label, shade, x, surface });
      }
    }
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(2.45, 2.68),
      new THREE.MeshBasicMaterial({
        map: glassReflection(),
        transparent: true,
        opacity: 0.67,
        depthWrite: false,
        color: "#e8f0e9",
      }),
    );
    glass.position.set(-0.03, 0.65, 1.548);
    glass.renderOrder = 2;
    machine.add(glass);
    // A cast-metal service panel, readable credit display, and a deep coin mouth.
    const brass = makeMaterial("#bda265", 0.76, 0.32);
    const lamp = new THREE.MeshStandardMaterial({
      color: "#c7a16a",
      emissive: "#b17c43",
      emissiveIntensity: 0.18,
      roughness: 0.21,
    });
    const trayLamp = new THREE.MeshStandardMaterial({
      color: "#ded2a3",
      emissive: "#e8b564",
      emissiveIntensity: 0.08,
      roughness: 0.34,
    });
    box(2.77, 0.96, 0.14, 0.065, side, machine, 0, -1.35, 1.25);
    box(2.66, 0.87, 0.11, 0.055, enamel, machine, 0, -1.35, 1.32);
    box(1.58, 0.43, 0.08, 0.04, trim, machine, -0.46, -1.22, 1.39);
    box(1.47, 0.34, 0.065, 0.027, black, machine, -0.46, -1.22, 1.44);
    const lcdMaterial = new THREE.MeshStandardMaterial({
      roughness: 0.52,
      emissive: "#728858",
      emissiveIntensity: 0.32,
    });
    box(1.31, 0.255, 0.024, 0.013, lcdMaterial, machine, -0.46, -1.22, 1.485);
    function display(text: string, hot = false) {
      lcdMaterial.map?.dispose();
      lcdMaterial.map = labelTexture(text, {
        width: 1024,
        height: 192,
        size: 88,
        background: hot ? "#394e39" : "#273a31",
        color: hot ? "#e6f2ad" : "#d0dca4",
      });
      lcdMaterial.needsUpdate = true;
    }
    display("AWAITING TIME");
    box(0.64, 0.65, 0.065, 0.048, trim, machine, 0.91, -1.29, 1.41);
    box(0.5, 0.56, 0.052, 0.038, chrome, machine, 0.91, -1.29, 1.455);
    box(0.19, 0.4, 0.037, 0.022, dark, machine, 0.91, -1.27, 1.49);
    box(0.065, 0.32, 0.025, 0.009, black, machine, 0.91, -1.27, 1.52);
    for (const x of [0.855, 0.965])
      box(0.019, 0.32, 0.022, 0.006, brass, machine, x, -1.27, 1.525);
    sphere(0.042, lamp, machine, 1.117, -1.08, 1.487, 14);
    const slotAnchor = new THREE.Object3D();
    slotAnchor.position.set(0.91, -1.27, 1.54);
    machine.add(slotAnchor);
    box(
      1.44,
      0.14,
      0.01,
      0.006,
      new THREE.MeshStandardMaterial({
        map: labelTexture("E–72  /  NO CASH VALUE", {
          width: 1024,
          height: 128,
          size: 65,
          background: "#c7b893",
          color: "#3b3d2b",
        }),
        roughness: 0.48,
      }),
      machine,
      -0.46,
      -1.59,
      1.385,
    );
    for (const x of [-1.18, 1.2])
      for (const y of [-1.67, -0.99]) {
        const cap = cylinder(
          0.035,
          0.035,
          0.018,
          chrome,
          machine,
          x,
          y,
          1.4,
          12,
        );
        cap.rotation.x = Math.PI / 2;
        box(
          0.038,
          0.008,
          0.005,
          0.001,
          black,
          machine,
          x,
          y,
          1.412,
        ).rotation.z = 0.5;
      }

    // The crank is mounted on the actual side panel. The grip is the pointer target.
    box(0.12, 0.87, 0.73, 0.077, trim, machine, 1.66, -1.62, 0.38);
    box(0.21, 0.63, 0.57, 0.063, side, machine, 1.73, -1.62, 0.4);
    for (const y of [-1.94, -1.31])
      cylinder(
        0.042,
        0.042,
        0.043,
        brass,
        machine,
        1.85,
        y,
        0.4,
        14,
      ).rotation.z = Math.PI / 2;
    const crank = new THREE.Group();
    crank.position.set(1.84, -1.55, 0.41);
    machine.add(crank);
    cylinder(0.222, 0.222, 0.18, chrome, crank, 0, 0, 0).rotation.z =
      Math.PI / 2;
    cylinder(0.154, 0.154, 0.23, dark, crank, 0, 0, 0).rotation.z = Math.PI / 2;
    const arm = box(0.105, 1.22, 0.105, 0.039, chrome, crank, 0.16, 0.59, 0.05);
    arm.rotation.z = -0.1;
    const grip = sphere(0.195, red, crank, 0.225, 1.22, 0.05);
    grip.material = new THREE.MeshPhysicalMaterial({
      color: "#a73e33",
      metalness: 0.1,
      roughness: 0.26,
      clearcoat: 1,
      clearcoatRoughness: 0.22,
    });
    cylinder(0.085, 0.085, 0.12, brass, crank, 0.225, 1.08, 0.05);
    crank.rotation.x = 0.28;

    // A real recessed bay with a hinged flap, a lit backplate and a projecting catch shelf.
    box(2.38, 0.77, 0.1, 0.055, trim, machine, 0, -2.17, 1.25);
    box(2.22, 0.62, 0.12, 0.052, black, machine, 0, -2.17, 1.31);
    box(2.07, 0.48, 0.032, 0.022, dark, machine, 0, -2.15, 1.382);
    box(1.81, 0.055, 0.035, 0.015, trayLamp, machine, 0, -1.97, 1.423);
    const flap = new THREE.Group();
    flap.position.set(0, -1.885, 1.46);
    machine.add(flap);
    box(1.99, 0.41, 0.062, 0.033, side, flap, 0, -0.196, 0);
    box(
      1.66,
      0.15,
      0.016,
      0.01,
      new THREE.MeshStandardMaterial({
        map: labelTexture("COLLECTION  /  TRAY", {
          width: 896,
          height: 128,
          size: 66,
          background: "#354339",
          color: "#e7ddaf",
        }),
        roughness: 0.56,
      }),
      flap,
      0,
      -0.18,
      0.039,
    );
    box(2.28, 0.135, 0.83, 0.043, trim, machine, 0, -2.5, 1.66);
    box(2.08, 0.049, 0.67, 0.022, dark, machine, 0, -2.419, 1.64);
    box(2.29, 0.16, 0.115, 0.035, side, machine, 0, -2.451, 2.065);
    box(1.57, 0.044, 0.016, 0.007, brass, machine, 0, -2.402, 2.129);
    for (const x of [-1.08, 1.08])
      box(0.125, 0.15, 0.68, 0.033, side, machine, x, -2.44, 1.69);
    for (let i = 0; i < 11; i++)
      box(
        0.024,
        0.013,
        0.41,
        0.004,
        trim,
        machine,
        (i - 5) * 0.165,
        -2.39,
        1.68,
      );
    const pickupAnchor = new THREE.Object3D();
    pickupAnchor.position.set(0, -2.27, 2.1);
    machine.add(pickupAnchor);
    // Set the louvres in a small service panel rather than floating bars on enamel.
    box(0.046, 1.13, 0.93, 0.038, trim, machine, 1.651, -0.66, -0.125);
    box(0.015, 1.01, 0.82, 0.026, black, machine, 1.68, -0.66, -0.125);
    for (let i = 0; i < 8; i++) {
      const y = -1.084 + i * 0.12;
      const grille = box(
        0.035,
        0.066,
        0.753,
        0.01,
        side,
        machine,
        1.696,
        y,
        -0.125,
      );
      grille.rotation.z = -0.29;
    }
    box(0.041, 1.56, 1.35, 0.019, trim, machine, 1.668, 1.34, -0.06);
    const sidePoster = new THREE.Mesh(
      new THREE.PlaneGeometry(1.17, 1.39),
      new THREE.MeshStandardMaterial({
        map: labelTexture("GO\nGET\nLOST.", {
          width: 640,
          height: 960,
          size: 146,
          background: "#c0b99c",
          color: "#9b493b",
          font: "bold Arial",
        }),
        roughness: 0.9,
      }),
    );
    sidePoster.rotation.y = Math.PI / 2;
    sidePoster.position.set(1.698, 1.34, -0.06);
    machine.add(sidePoster);
    const service = new THREE.Mesh(
      new THREE.PlaneGeometry(0.91, 0.24),
      new THREE.MeshStandardMaterial({
        map: labelTexture("SERVICED: TOMORROW", {
          width: 512,
          height: 128,
          size: 42,
          background: "#a8946f",
          color: "#473e2e",
        }),
        roughness: 0.7,
        metalness: 0.15,
      }),
    );
    service.rotation.y = Math.PI / 2;
    service.position.set(1.654, 0.4, -0.05);
    machine.add(service);
    for (const x of [-1.25, 1.25])
      for (const z of [-0.68, 0.68]) {
        cylinder(0.13, 0.16, 0.27, black, machine, x, -2.85, z, 16);
        cylinder(0.17, 0.17, 0.08, chrome, machine, x, -2.99, z, 16);
      }
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.ShadowMaterial({ color: "#777084", opacity: 0.22 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -3.04;
    ground.receiveShadow = true;
    scene.add(ground);
    const floorShade = floorPatch(4.8, 3.05, 0.48, scene, 0, -3.025, 0.32);
    const coinModel = new THREE.Group();
    const tokenMetal = makeMaterial("#dfc077", 0.77, 0.23);
    coinModel.visible = false;
    machine.add(coinModel);
    cylinder(
      0.146,
      0.146,
      0.037,
      tokenMetal,
      coinModel,
      0,
      0,
      0,
      40,
    ).rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.011, 8, 36),
      brass,
    );
    rim.rotation.y = Math.PI / 2;
    rim.position.x = 0.025;
    coinModel.add(rim);
    let drop: THREE.Group | null = null;
    const portalMat = new THREE.MeshStandardMaterial({
      color: "#ad73d3",
      emissive: "#ab48cb",
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.55,
    });
    const portal = new THREE.Mesh(
      new THREE.TorusGeometry(3.12, 0.022, 6, 128),
      portalMat,
    );
    portal.position.set(0, 0.1, -1.7);
    portal.rotation.y = 0.14;
    portal.visible = false;
    scene.add(portal);
    const satellites = new THREE.Group();
    scene.add(satellites);
    satellites.visible = false;
    for (const [i, id] of ["donut", "jellygarden", "eye"].entries()) {
      const mini = makeWorld(id);
      mini.scale.setScalar(0.72);
      mini.position.set(
        i === 1 ? 2.8 : -2.7,
        i === 0 ? 2 : i === 1 ? 0.7 : -1.8,
        i === 1 ? -0.3 : 1,
      );
      mini.rotation.set(0.15, i * 0.7, -0.2);
      satellites.add(mini);
    }
    const dustGeo = new THREE.BufferGeometry(),
      dustPositions = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      dustPositions[i * 3] = Math.sin(i * 17.3) * 4.4;
      dustPositions[i * 3 + 1] = Math.cos(i * 7.7) * 3.7;
      dustPositions[i * 3 + 2] = Math.sin(i * 3.4) * 2.2 - 1.5;
    }
    dustGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(dustPositions, 3),
    );
    const dustMat = new THREE.PointsMaterial({
      color: "#e7d5a8",
      size: 0.028,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);
    dust.visible = false;
    const weather = createSceneWeather(scene);
    let activeAtmosphere: Atmosphere = atmosphereRef.current;
    let frame = 0,
      visible = true,
      dragging = false,
      lastX = 0,
      targetRotation = 0.065,
      spinStart = -1,
      coinStart = -1,
      startGrip = 0,
      activePhase: VendPhase = "idle",
      running: Props["vend"] = null,
      dropSlot: (typeof stockSlots)[number] | undefined,
      disposed = false,
      clock = 0;
    const projected = new THREE.Vector3();
    let viewWidth = 0,
      viewHeight = 0;
    const phonePortrait = matchMedia(
      "(max-width: 900px) and (orientation: portrait)",
    );
    // Fit the actual cabinet envelope, never the oversized plane that catches its shadow.
    const axisUp = new THREE.Vector3(0, 1, 0);
    const framing = [
      [-1.66, 1.66, 2.1, 2.98, -1.08, 1.19], // rolled marquee
      [-1.61, 1.66, -3.03, 2.13, -1.07, 1.55], // body and feet
      [-1.15, 1.15, -2.57, -2.36, 1.24, 2.16], // collection lip
      [1.84, 2.26, -2.03, -0.12, 0.22, 0.85], // lever and grip
    ].flatMap(([left, right, bottom, top, back, front]) =>
      [left, right].flatMap((x) =>
        [bottom, top].flatMap((y) =>
          [back, front].map((z) =>
            new THREE.Vector3(x, y, z).applyAxisAngle(axisUp, 0.065),
          ),
        ),
      ),
    );
    function resize() {
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      viewWidth = width;
      viewHeight = height;
      const fullBleed = phonePortrait.matches;
      const ratio = Math.min(devicePixelRatio, fullBleed ? 1.35 : 1.7);
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.zoom = 1;
      camera.clearViewOffset();
      ground.visible = !fullBleed;
      const narrow = width / height < 0.83;
      camera.position.set(
        narrow ? 4.4 : 5.8,
        narrow ? 2.12 : 3.32,
        narrow ? 12.1 : 11.65,
      );
      camera.lookAt(0.18, -0.07, 0.13);
      if (fullBleed) {
        camera.updateMatrixWorld();
        const bounds = new THREE.Box2();
        const corner = new THREE.Vector2();
        for (const point of framing) {
          projected.copy(point).project(camera);
          bounds.expandByPoint(corner.set(projected.x, projected.y));
        }
        const size = bounds.getSize(new THREE.Vector2());
        const center = bounds.getCenter(new THREE.Vector2());
        camera.zoom = Math.min((2 - 0.18) / size.x, (2 - 0.14) / size.y);
        camera.setViewOffset(
          width,
          height,
          (center.x * camera.zoom * width) / 2,
          (-center.y * camera.zoom * height) / 2 + 6,
          width,
          height,
        );
      }
      render();
    }
    function project(node: THREE.Object3D, name: keyof MachineAnchors) {
      const target = anchors.current[name];
      if (!target) return;
      node.getWorldPosition(projected).project(camera);
      target.style.left = `${(((projected.x + 1) * viewWidth) / 2).toFixed(2)}px`;
      target.style.top = `${(((1 - projected.y) * viewHeight) / 2).toFixed(2)}px`;
    }
    function render() {
      if (disposed) return;
      renderer.render(scene, camera);
      project(slotAnchor, "slot");
      project(grip, "lever");
      project(pickupAnchor, "pickup");
    }
    const smooth = (p: number) => {
      const v = THREE.MathUtils.clamp(p, 0, 1);
      return v * v * (3 - 2 * v);
    };
    function animateVend(ms: number) {
      if (!running || !drop || !dropSlot) return;
      const timing = vendingTiming(running.reduced);
      const take = Math.min(1, ms / (running.reduced ? 120 : 290));
      const unwind = smooth(
        (ms - timing.release) / (running.reduced ? 145 : 440),
      );
      crank.rotation.x =
        0.28 +
        THREE.MathUtils.lerp(startGrip, 1, smooth(take)) * (1 - unwind) * 1.8;
      grip.rotation.z = crank.rotation.x * 0.21;
      const released = ms >= timing.release;
      dropSlot.mini.visible = dropSlot.shade.visible = !released;
      drop.visible = released;
      if (released && element.dataset.releasedSpecimen !== running.world.id)
        element.dataset.releasedSpecimen = running.world.id;
      const progress = THREE.MathUtils.clamp(
        (ms - timing.release) / (timing.land - timing.release),
        0,
        1,
      );
      const flapTravel = smooth((progress - 0.48) / 0.34);
      flap.rotation.x = -1.35 * flapTravel;
      const wobble = running.reduced
        ? 0
        : Math.sin(progress * Math.PI * 6) * 0.015 * (1 - progress);
      const through = smooth(progress / 0.74);
      const rollOut = smooth((progress - 0.54) / 0.46);
      const bounceT = (progress - 0.77) / 0.23;
      const bounce =
        running.reduced || bounceT <= 0
          ? 0
          : Math.sin(bounceT * Math.PI) ** 2 * 0.063 * (1 - bounceT);
      const scale = THREE.MathUtils.lerp(stockScale, 0.62, rollOut);
      const floor = THREE.MathUtils.lerp(dropSlot.surface, -2.379, through);
      const bottom = THREE.MathUtils.lerp(
        displayFootprint(drop).bottom,
        drop.userData.supportY ?? displayFootprint(drop).bottom,
        rollOut,
      );
      drop.position.set(
        THREE.MathUtils.lerp(dropSlot.x, 0.04, through),
        seatedHeight(floor, bottom, scale) + bounce,
        THREE.MathUtils.lerp(1.06, 1.83, rollOut),
      );
      drop.rotation.set(
        Math.sin(progress * Math.PI) * 0.24,
        -0.28 + (1 - progress) * 0.66,
        wobble * 5,
      );
      drop.scale.setScalar(scale);
    }
    function tick(now: number) {
      frame = 0;
      if (disposed || !visible || document.hidden) return;
      if (now - clock < 1000 / 30) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, (now - clock) / 1000 || 0.016);
      clock = now;
      const still = reducedRef.current || !effectsRef.current;
      machine.rotation.y +=
        (targetRotation - machine.rotation.y) * Math.min(1, dt * 8);
      if (spinStart >= 0 && running) {
        const elapsed = now - spinStart;
        animateVend(elapsed);
        if (elapsed >= vendingTiming(running.reduced).done) spinStart = -1;
      } else if (activePhase === "credited") {
        crank.rotation.x = 0.28 + pullMotion.current * 1.8;
      } else crank.rotation.x = 0.28;
      if (coinStart >= 0) {
        const p = smooth((now - coinStart) / (reducedRef.current ? 105 : 285));
        coinModel.visible = p < 1;
        coinModel.position.set(
          0.91,
          -1.27 + 0.1 * (1 - p),
          1.48 + 0.59 * (1 - p),
        );
        coinModel.rotation.y = (1 - p) * 0.62;
        if (p >= 1) coinStart = -1;
      }
      const t = now * 0.001;
      weather.update(still ? 12 : t);
      machine.position.y =
        activeAtmosphere === "wtf"
          ? still
            ? 0.08
            : Math.sin(t * 0.65) * 0.1 + 0.08
          : 0;
      machine.rotation.z =
        activeAtmosphere === "wtf"
          ? still
            ? -0.055
            : Math.sin(t * 0.45) * 0.035 - 0.045
          : 0;
      portal.rotation.z = still ? 0 : t * 0.06;
      dust.rotation.y = still ? 0 : t * 0.025;
      if (!still)
        satellites.children.forEach((obj, i) => {
          obj.rotation.y = t * 0.25 + i;
          obj.position.y =
            (i === 0 ? 2 : i === 1 ? 0.7 : -1.8) +
            Math.sin(t * 0.65 + i) * 0.12;
        });
      render();
      if (
        (!still && activeAtmosphere !== "day") ||
        spinStart >= 0 ||
        coinStart >= 0 ||
        Math.abs(targetRotation - machine.rotation.y) > 0.001
      )
        frame = requestAnimationFrame(tick);
    }
    function wake() {
      if (!frame && !disposed && visible && !document.hidden)
        frame = requestAnimationFrame(tick);
    }
    function applyAtmosphere(mode: Atmosphere) {
      activeAtmosphere = mode;
      const colors = {
        day: ["#e8ddba", "#bfb598", "#bb4839", "#263d37", "#d1d3ce", "#aca994"],
        dark: [
          "#435657",
          "#2b3a40",
          "#854a50",
          "#132329",
          "#a4b6b8",
          "#788b88",
        ],
        haze: [
          "#dfcbbb",
          "#b09aa7",
          "#ad6f89",
          "#4b555b",
          "#d4c6be",
          "#b1a499",
        ],
        wtf: ["#d3dc7d", "#96a351", "#844895", "#29293c", "#ddc4e7", "#aab38a"],
      }[mode];
      [enamel, side, red, dark, chrome, trim].forEach((material, i) =>
        material.color.set(colors[i]),
      );
      (grip.material as THREE.MeshPhysicalMaterial).color.set(
        mode === "wtf" ? "#773479" : mode === "haze" ? "#aa5470" : "#a44235",
      );
      drawSign(mode);
      ambient.intensity = mode === "dark" ? 1.25 : mode === "haze" ? 1.8 : 1.55;
      sun.color.set(
        mode === "dark" ? "#c9d4ff" : mode === "wtf" ? "#fff2b4" : "#fff1d6",
      );
      sun.intensity = mode === "dark" ? 2.2 : 2.7;
      fill.color.set(mode === "wtf" ? "#f0a9ff" : "#d3d1ff");
      windowLight.intensity = mode === "dark" ? 2 : 1.25;
      lowerLight.intensity = mode === "dark" ? 0.91 : 0.54;
      (floorShade.material as THREE.MeshBasicMaterial).opacity =
        mode === "haze" ? 0.27 : 0.48;
      scene.fog = mode === "haze" ? new THREE.FogExp2("#dfcddc", 0.037) : null;
      weather.mode(mode);
      weather.update(12);
      portal.visible = mode === "wtf";
      satellites.visible = mode === "wtf";
      dust.visible = mode !== "day";
      dustMat.color.set(
        mode === "wtf" ? "#c4d57d" : mode === "dark" ? "#d5c699" : "#fff4e1",
      );
      (ground.material as THREE.ShadowMaterial).opacity =
        mode === "dark" ? 0.29 : mode === "haze" ? 0.11 : 0.18;
      wake();
    }
    function applyStock(items: readonly World[]) {
      stockSlots.forEach((slot, i) => {
        const w = items[i];
        slot.mini.visible = slot.shade.visible = true;
        if (!w || slot.mini.userData.specimen === w.id) return;
        machine.remove(slot.mini);
        disposeObject(slot.mini);
        const mini = makeWorld(w.id);
        mini.scale.setScalar(stockScale);
        mini.position.set(
          slot.x,
          seatedHeight(slot.surface, displayFootprint(mini).bottom, stockScale),
          1.06,
        );
        machine.add(mini);
        slot.mini = mini;
        (slot.base.material as THREE.MeshStandardMaterial).color.set(w.color);
        const material = slot.label.material as THREE.MeshStandardMaterial;
        material.map?.dispose();
        material.map = specimenPlaque(w.number);
        material.needsUpdate = true;
      });
      delete element.dataset.releasedSpecimen;
      wake();
    }
    function clearDrop() {
      if (drop) {
        machine.remove(drop);
        disposeObject(drop);
        drop = null;
      }
      flap.rotation.x = 0;
      spinStart = -1;
      running = null;
    }
    function state(next: VendPhase, press: Props["vend"], token: number) {
      const previous = activePhase;
      activePhase = next;
      lamp.color.set(next === "credited" ? "#e4efab" : "#c7a16a");
      lamp.emissive.set(next === "credited" ? "#b5d668" : "#b17c43");
      lamp.emissiveIntensity = next === "credited" ? 1.65 : 0.18;
      trayLamp.emissiveIntensity = next === "tray" ? 1.65 : 0.12;
      if (next === "idle") {
        clearDrop();
        display("AWAITING TIME");
        coinStart = -1;
        coinModel.visible = false;
      }
      if (next === "credited" && previous !== "credited") {
        display("01  /  PULL", true);
        tokenMetal.color.set(
          ["#dfc077", "#c5d0c7", "#bf8264"][token] || "#dfc077",
        );
        coinStart = performance.now();
        targetRotation = 0.065;
      }
      if (next === "vending" && press && previous !== "vending") {
        clearDrop();
        stockSlots.forEach((slot) => {
          slot.mini.visible = slot.shade.visible = true;
        });
        delete element.dataset.releasedSpecimen;
        startGrip = Math.max(
          pullMotion.current,
          (crank.rotation.x - 0.28) / 1.8,
        );
        running = press;
        dropSlot = stockSlots.find(
          (slot) => slot.mini.userData.specimen === press.world.id,
        );
        const sameSpecimen = applyFinish(
          makeWorld(press.world.id),
          press.copy.edition,
        );
        drop = sameSpecimen;
        drop.visible = false;
        machine.add(drop);
        display("IN TRANSIT", true);
        spinStart = performance.now();
        targetRotation = 0.065;
      }
      if (next === "tray") {
        display("PLEASE COLLECT", true);
        if (running) animateVend(vendingTiming(running.reduced).land);
      }
      wake();
    }
    controls.current = {
      state,
      atmosphere: applyAtmosphere,
      stock: applyStock,
      effects(value) {
        effectsRef.current = value;
        wake();
      },
    };
    wakeLever.current = wake;
    applyAtmosphere(atmosphereRef.current);
    if (
      document.fonts &&
      !document.fonts.check('650 158px "Fraunces Variable"')
    )
      void document.fonts
        .load('650 158px "Fraunces Variable"')
        .then(redrawSign, () => {});
    state(stateRef.current.phase, stateRef.current.vend, stateRef.current.coin);
    const down = (e: PointerEvent) => {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        activePhase === "vending" ||
        activePhase === "credited"
      )
        return;
      dragging = true;
      lastX = e.clientX;
      renderer.domElement.setPointerCapture(e.pointerId);
      renderer.domElement.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      targetRotation = Math.max(
        -0.36,
        Math.min(0.55, targetRotation + (e.clientX - lastX) * 0.006),
      );
      lastX = e.clientX;
      wake();
    };
    const up = () => {
      dragging = false;
      renderer.domElement.style.cursor = "grab";
    };
    const visibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else wake();
    };
    renderer.domElement.style.cursor = "grab";
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("pointercancel", up);
    const lost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frame);
      frame = 0;
      for (const target of Object.values(anchors.current)) {
        target?.style.removeProperty("left");
        target?.style.removeProperty("top");
      }
      setFailed(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", lost);
    document.addEventListener("visibilitychange", visibility);
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    phonePortrait.addEventListener("change", resize);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    intersection.observe(element);
    resize();
    wake();
    ready.current();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      controls.current = null;
      wakeLever.current = null;
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      observer.disconnect();
      phonePortrait.removeEventListener("change", resize);
      intersection.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      renderer.domElement.removeEventListener("pointerdown", down);
      renderer.domElement.removeEventListener("pointermove", move);
      renderer.domElement.removeEventListener("pointerup", up);
      renderer.domElement.removeEventListener("pointercancel", up);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          for (const mat of Array.isArray(obj.material)
            ? obj.material
            : [obj.material]) {
            for (const value of Object.values(mat))
              if (value instanceof THREE.Texture) value.dispose();
            mat.dispose();
          }
        }
      });
      weather.dispose();
      sun.shadow.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      env.dispose();
      signMaps.forEach((map) => map.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);
  return (
    <div
      className="else-machine-canvas"
      data-fallback={failed}
      ref={host}
      role="img"
      aria-label="An interactive three-dimensional vending machine displaying six of 72 impossible places. Drag to rotate."
    >
      {failed && (
        <div className="else-machine-fallback">
          <span>ELSEWHERE</span>
          <div>
            {stock.map((w) => (
              <div key={w.id}>
                {String(w.number).padStart(2, "0")} —{" "}
                {phase === "tray" && vend?.world.id === w.id
                  ? "Lifted from shelf"
                  : w.short}
              </div>
            ))}
          </div>
          <p>
            The machine is running in low-tech mode.
            <br />
            {phase === "tray"
              ? `${vend?.world.short} is in the tray.`
              : "Insert a coin and pull the lever to collect."}
          </p>
        </div>
      )}
    </div>
  );
}
