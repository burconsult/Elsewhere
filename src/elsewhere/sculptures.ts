import * as T from "three";
import {
  add,
  ball,
  block,
  cyl,
  cone,
  ring,
  tube,
  branch,
  mat,
} from "./geometry";
import { makeOriginalWorld } from "./OriginalWorlds";

/** Each specimen has its own geometry composition. No random recolor fallback. */
export function makeWorld(id: string, large = false): T.Group {
  const root = new T.Group(),
    g = branch(root);
  const cream = mat("#eee0b8"),
    gold = mat("#d2a456", 0.65, 0.27),
    coral = mat("#d76a59"),
    pink = mat("#d89db7"),
    violet = mat("#967dbd"),
    mint = mat("#91b7a5"),
    leaf = mat("#536f52"),
    dark = mat("#34494a"),
    blue = mat("#729eae"),
    wood = mat("#8d6550"),
    white = mat("#f4eddb"),
    yellow = mat("#e2c370"),
    black = mat("#29343b"),
    red = mat("#ae493e");
  const glass = new T.MeshPhysicalMaterial({
    color: "#b9ddda",
    transparent: true,
    opacity: 0.22,
    roughness: 0.12,
    metalness: 0.1,
    side: T.DoubleSide,
    depthWrite: false,
  });
  function cloud(p: T.Object3D, x = 0, y = 0, z = 0, s = 1) {
    const c = branch(p, x, y, z);
    for (let i = 0; i < 5; i++)
      ball(
        0.14 + (i % 2) * 0.045,
        white,
        c,
        Math.cos(i * 2.4) * 0.16,
        Math.sin(i * 1.5) * 0.035,
        Math.sin(i * 2.4) * 0.1,
      );
    c.scale.setScalar(s);
    return c;
  }
  function tree(p: T.Object3D, x: number, y: number, z: number, s = 1) {
    const c = branch(p, x, y, z);
    cyl(0.018, 0.24, wood, c, 0, 0.07, 0);
    cone(0.12, 0.32, leaf, c, 0, 0.28, 0);
    c.scale.setScalar(s);
    return c;
  }
  function pedestal(p: T.Object3D, m: T.Material = leaf, r = 0.36) {
    cyl(r, 0.07, m, p, 0, -0.29, 0, r * 0.9);
    cyl(r * 0.9, 0.1, wood, p, 0, -0.37, 0, r * 0.62, 12);
  }
  function star(
    p: T.Object3D,
    x: number,
    y: number,
    z: number,
    s = 0.06,
    m: T.Material = gold,
  ) {
    const shape = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 2,
        r = i % 2 ? s * 0.44 : s;
      const vx = Math.cos(a) * r,
        vy = Math.sin(a) * r;
      if (!i) shape.moveTo(vx, vy);
      else shape.lineTo(vx, vy);
    }
    shape.closePath();
    return add(
      new T.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: false }),
      m,
      p,
      x,
      y,
      z,
    );
  }
  function cup(p: T.Object3D, x = 0, y = 0, z = 0, s = 1) {
    const c = branch(p, x, y, z);
    cyl(0.19, 0.035, cream, c, 0, -0.13, 0, 0.23);
    const body = ball(0.18, cream, c);
    body.scale.y = 0.75;
    const tea = cyl(0.153, 0.012, wood, c, 0, 0.082, 0);
    tea.scale.z = 0.93;
    ring(0.09, 0.022, gold, c, 0.2, 0.01, 0);
    c.scale.setScalar(s);
    return c;
  }
  function flower(
    p: T.Object3D,
    x: number,
    y: number,
    z: number,
    m: T.Material = pink,
    s = 1,
  ) {
    const c = branch(p, x, y, z);
    cyl(0.009, 0.2, leaf, c, 0, 0.1, 0);
    for (let k = 0; k < 5; k++)
      ball(
        0.036,
        m,
        c,
        Math.cos(k * 1.257) * 0.045,
        0.22 + Math.sin(k * 1.257) * 0.035,
        0,
      );
    ball(0.028, yellow, c, 0, 0.22, 0.025);
    c.scale.setScalar(s);
    return c;
  }
  function house(p: T.Object3D, x = 0, y = 0, z = 0, s = 1) {
    const c = branch(p, x, y, z);
    block(0.29, 0.25, 0.26, cream, c, 0, 0, 0);
    const roof = cone(0.25, 0.19, coral, c, 0, 0.2, 0, 4);
    roof.rotation.y = Math.PI / 4;
    block(0.06, 0.1, 0.015, gold, c, 0, -0.06, 0.14);
    block(0.05, 0.06, 0.015, blue, c, -0.085, 0.03, 0.14);
    cyl(0.025, 0.17, red, c, 0.08, 0.26, -0.04);
    c.scale.setScalar(s);
    return c;
  }
  function book(
    p: T.Object3D,
    x = 0,
    y = 0,
    z = 0,
    s = 1,
    m: T.Material = red,
  ) {
    const c = branch(p, x, y, z);
    block(0.21, 0.26, 0.045, cream, c);
    for (const dz of [-0.031, 0.031]) block(0.24, 0.29, 0.014, m, c, 0, 0, dz);
    c.scale.setScalar(s);
    return c;
  }
  function fish(
    p: T.Object3D,
    x = 0,
    y = 0,
    z = 0,
    s = 1,
    m: T.Material = blue,
  ) {
    const c = branch(p, x, y, z);
    const body = ball(0.2, m, c);
    body.scale.set(1.6, 0.65, 0.7);
    const tail = cone(0.14, 0.21, m, c, -0.34, 0, 0, 3);
    tail.rotation.z = Math.PI / 2;
    ball(0.027, black, c, 0.2, 0.035, 0.12);
    c.scale.setScalar(s);
    return c;
  }
  function jelly(p: T.Object3D, x = 0, y = 0, z = 0, s = 1) {
    const c = branch(p, x, y, z);
    add(
      new T.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      pink,
      c,
      0,
      0.11,
      0,
    );
    ring(0.19, 0.014, cream, c, 0, 0.1, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const points = Array.from({ length: 9 }, (_, k) => [
        Math.cos(a) * 0.12 + Math.sin(k * 0.8 + i) * 0.025,
        0.1 - k * 0.046,
        Math.sin(a) * 0.12,
      ]);
      tube(points, 0.009, i % 2 ? coral : cream, c);
    }
    c.scale.setScalar(s);
    return c;
  }
  function umbrella(p: T.Object3D, x = 0, y = 0, z = 0, s = 1) {
    const c = branch(p, x, y, z);
    add(
      new T.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.43),
      coral,
      c,
      0,
      0.22,
      0,
    );
    cyl(0.014, 0.5, gold, c, 0, -0.03, 0);
    ring(0.055, 0.014, gold, c, 0.05, -0.27, 0, Math.PI);
    c.scale.setScalar(s);
    return c;
  }
  function boot(p: T.Object3D, x: number, y: number, z: number) {
    block(0.08, 0.1, 0.1, gold, p, x, y, z);
    block(0.13, 0.05, 0.17, gold, p, x + 0.025, y - 0.045, z + 0.025);
  }
  function bubbles(p: T.Object3D) {
    for (let i = 0; i < 5; i++)
      ball(
        0.025 + (i % 3) * 0.013,
        glass,
        p,
        Math.sin(i * 3.3) * 0.3,
        0.1 + i * 0.085,
        Math.cos(i * 2.4) * 0.15,
      );
  }
  switch (id) {
    case "island":
    case "saturn":
    case "cabin":
    case "moon":
    case "garden":
    case "lake":
      g.add(makeOriginalWorld(id));
      break;
    case "teacup": {
      cup(g, 0, -0.17, 0, 1.6);
      for (let i = 0; i < 3; i++) {
        const r = ring(
          0.1 + i * 0.065,
          0.012,
          i % 2 ? violet : gold,
          g,
          0,
          0.2 + i * 0.07,
          0,
        );
        r.rotation.x = 1.15;
        r.rotation.z = i * 0.3;
      }
      for (let i = 0; i < 7; i++)
        star(
          g,
          Math.sin(i * 2.4) * 0.22,
          0.2 + (i % 3) * 0.1,
          Math.cos(i * 2.4) * 0.16,
          0.035,
        );
      break;
    }
    case "umbrella": {
      ball(0.27, blue, g, 0, -0.15, 0);
      umbrella(g, 0, 0.17, 0, 0.9);
      for (let i = 0; i < 7; i++)
        cone(
          0.018,
          0.065,
          blue,
          g,
          0.13 + Math.sin(i * 3.3) * 0.15,
          -0.1 + (i % 3) * 0.09,
          0.15,
        );
      break;
    }
    case "comet": {
      ball(0.22, cream, g, -0.12, -0.07, 0);
      for (let i = 0; i < 6; i++)
        tube(
          [
            [-0.02, 0.02, i * 0.025 - 0.07],
            [0.21, 0.19 + (i % 2) * 0.1, i * 0.035 - 0.1],
            [0.48, 0.38 + i * 0.018, i * 0.04 - 0.1],
          ],
          0.025,
          i % 2 ? gold : coral,
          g,
        );
      for (const x of [-0.1, 0.1]) {
        const bow = cone(0.1, 0.16, red, g, x - 0.12, -0.02, 0.2, 3);
        bow.rotation.z = x < 0 ? -Math.PI / 2 : Math.PI / 2;
      }
      ball(0.034, gold, g, -0.12, -0.02, 0.23);
      break;
    }
    case "carousel": {
      cyl(0.36, 0.06, violet, g, 0, -0.32, 0);
      cyl(0.024, 0.7, gold, g, 0, 0, 0);
      cone(0.4, 0.18, coral, g, 0, 0.4, 0, 16);
      cyl(0.35, 0.045, cream, g, 0, 0.29, 0);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5,
          x = Math.cos(a) * 0.25,
          z = Math.sin(a) * 0.25;
        cyl(0.008, 0.5, gold, g, x, 0, z);
        ball(0.075, i % 2 ? mint : cream, g, x, -0.04 + (i % 2) * 0.08, z);
      }
      break;
    }
    case "marsmail": {
      ball(0.29, coral, g, 0, -0.2, 0);
      cyl(0.018, 0.4, dark, g, 0, 0.15, 0);
      block(0.2, 0.15, 0.17, red, g, 0, 0.4, 0, 0.05);
      block(0.13, 0.018, 0.02, black, g, 0, 0.4, 0.095);
      block(0.035, 0.14, 0.01, gold, g, 0.12, 0.49, 0);
      block(0.1, 0.05, 0.01, cream, g, 0.16, 0.54, 0);
      break;
    }
    case "discomoon": {
      ball(0.27, violet, g);
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 12; col++) {
          const a = (col * Math.PI) / 6,
            b = ((row + 0.5) * Math.PI) / 8;
          const tile = block(
            0.07,
            0.07,
            0.013,
            (row + col) % 3 ? cream : gold,
            g,
            Math.sin(b) * Math.cos(a) * 0.273,
            Math.cos(b) * 0.273,
            Math.sin(b) * Math.sin(a) * 0.273,
            0.002,
          );
          tile.lookAt(0, 0, 0);
        }
      ring(0.42, 0.012, coral, g).rotation.x = 1.2;
      cyl(0.008, 0.18, gold, g, 0, 0.36, 0);
      break;
    }
    case "jellygarden": {
      pedestal(g, mint);
      for (let i = 0; i < 3; i++)
        jelly(
          g,
          (i - 1) * 0.23,
          0.1 + (i % 2) * 0.15,
          Math.sin(i * 2) * 0.12,
          0.65,
        );
      for (let i = 0; i < 4; i++)
        flower(
          g,
          Math.sin(i * 2.4) * 0.25,
          -0.27,
          Math.cos(i * 2.4) * 0.2,
          yellow,
          0.6,
        );
      break;
    }
    case "mushroomradio": {
      cyl(0.085, 0.35, cream, g, 0, -0.07, 0);
      add(
        new T.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        coral,
        g,
        0,
        0.1,
        0,
      );
      for (let i = 0; i < 7; i++)
        ball(
          0.035,
          cream,
          g,
          Math.sin(i * 2.4) * 0.22,
          0.22 + Math.cos(i * 2.4) * 0.04,
          Math.cos(i * 2.4) * 0.17,
        );
      block(0.23, 0.11, 0.07, dark, g, 0, -0.13, 0.1);
      for (let i = 0; i < 4; i++)
        block(0.014, 0.07, 0.01, gold, g, -0.07 + i * 0.045, -0.13, 0.145);
      const aerial = cyl(0.006, 0.36, gold, g, 0.13, 0.38, 0);
      aerial.rotation.z = -0.3;
      ring(0.06, 0.009, gold, g, -0.24, 0.4, 0, Math.PI * 1.5);
      break;
    }
    case "bonsai": {
      cyl(0.17, 0.13, wood, g, 0, -0.32, 0, 0.25);
      const points = Array.from({ length: 90 }, (_, i) => {
        const t = i / 89,
          r = 0.03 + t * 0.23;
        return [Math.sin(t * 27) * r, -0.25 + t * 0.75, Math.cos(t * 27) * r];
      });
      tube(points, 0.032, mint, g);
      for (let i = 0; i < 4; i++)
        block(
          0.08,
          0.014,
          0.04,
          leaf,
          g,
          Math.sin(i * 2) * 0.19,
          0.05 + i * 0.1,
          Math.cos(i * 2) * 0.14,
        );
      break;
    }
    case "cactusballet": {
      cyl(0.08, 0.46, mint, g, 0, 0.03, 0);
      ball(0.08, mint, g, 0, 0.27, 0);
      for (const x of [-0.17, 0.17]) {
        cyl(0.035, 0.25, mint, g, x, 0.22, 0);
        const arm = cyl(0.035, 0.18, mint, g, x / 2, 0.1, 0);
        arm.rotation.z = Math.PI / 2;
      }
      cone(0.27, 0.15, pink, g, 0, -0.14, 0);
      for (const x of [-0.045, 0.045]) {
        cyl(0.012, 0.23, leaf, g, x, -0.31, 0);
        boot(g, x, -0.43, 0.02);
      }
      star(g, 0, 0.43, 0, 0.055, gold);
      break;
    }
    case "orchidphone": {
      block(0.37, 0.11, 0.3, wood, g, 0, -0.3, 0);
      cyl(0.13, 0.016, black, g, -0.05, -0.235, 0);
      tube(
        [
          [0.1, -0.23, 0],
          [0.18, 0.03, 0],
          [0.13, 0.23, 0],
        ],
        0.027,
        gold,
        g,
      );
      const horn = cone(0.22, 0.26, pink, g, 0.13, 0.28, 0);
      horn.rotation.z = -0.7;
      for (let i = 0; i < 5; i++)
        ball(
          0.08,
          cream,
          g,
          0.2 + Math.cos(i * 1.25) * 0.13,
          0.37 + Math.sin(i * 1.25) * 0.13,
          0.08,
        );
      ball(0.06, yellow, g, 0.2, 0.37, 0.1);
      break;
    }
    case "pocketjungle": {
      const pocket = block(0.55, 0.43, 0.1, blue, g, 0, -0.15, 0.1, 0.035);
      pocket.rotation.z = -0.08;
      for (let i = 0; i < 5; i++)
        tree(
          g,
          Math.sin(i * 2.4) * 0.22,
          -0.1,
          Math.cos(i * 2.4) * 0.1,
          0.65 + (i % 2) * 0.3,
        );
      for (let i = 0; i < 4; i++)
        flower(g, Math.sin(i * 2) * 0.17, 0.09, 0.05, coral, 0.6);
      block(0.04, 0.11, 0.02, gold, g, 0.21, -0.19, 0.17);
      break;
    }
    case "bathtub": {
      cloud(g, 0, -0.35, 0, 1.1);
      const tub = ball(0.3, cream, g, 0, -0.02, 0);
      tub.scale.set(1.5, 0.55, 0.8);
      const water = cyl(0.23, 0.018, blue, g, 0, 0.105, 0);
      water.scale.x = 1.5;
      for (const x of [-0.28, 0.28])
        for (const z of [-0.12, 0.12]) ball(0.04, gold, g, x, -0.19, z);
      tube(
        [
          [0.25, 0.08, -0.1],
          [0.25, 0.29, -0.1],
          [0.13, 0.29, -0.1],
        ],
        0.018,
        gold,
        g,
      );
      bubbles(g);
      break;
    }
    case "chaircloud": {
      cloud(g, 0, -0.29, 0, 1.2);
      block(0.32, 0.08, 0.32, coral, g, 0, -0.06, 0);
      block(0.32, 0.36, 0.07, coral, g, 0, 0.13, -0.16);
      for (const x of [-0.15, 0.15]) {
        block(0.05, 0.08, 0.3, wood, g, x, 0.035, 0);
        for (const z of [-0.12, 0.12]) cyl(0.018, 0.2, wood, g, x, -0.16, z);
      }
      cup(g, 0.26, -0.13, 0.09, 0.4);
      break;
    }
    case "stairs": {
      for (let i = 0; i < 10; i++) {
        const a = i * 0.49;
        const step = block(
          0.22,
          0.045,
          0.16,
          i % 2 ? cream : coral,
          g,
          Math.cos(a) * 0.22,
          -0.4 + i * 0.085,
          Math.sin(a) * 0.22,
        );
        step.rotation.y = -a;
        cyl(
          0.008,
          0.2,
          gold,
          g,
          Math.cos(a) * 0.31,
          -0.3 + i * 0.085,
          Math.sin(a) * 0.31,
        );
      }
      cloud(g, 0.1, 0.32, -0.15, 0.65);
      break;
    }
    case "oceandoor": {
      pedestal(g, blue, 0.4);
      for (const x of [-0.19, 0.19])
        block(0.045, 0.63, 0.06, cream, g, x, 0.02, 0);
      block(0.42, 0.045, 0.06, cream, g, 0, 0.35, 0);
      const door = branch(g, -0.16, 0.03, 0);
      block(0.32, 0.58, 0.035, mint, door, 0.16, 0, 0);
      door.rotation.y = -0.85;
      ball(0.02, gold, door, 0.28, 0, 0.03);
      for (let i = 0; i < 4; i++)
        ring(0.18 + i * 0.055, 0.009, white, g, 0, -0.247, 0).rotation.x =
          Math.PI / 2;
      break;
    }
    case "clock": {
      block(0.27, 0.57, 0.16, wood, g, 0, -0.09, 0);
      const face = cyl(0.16, 0.04, cream, g, 0, 0.28, 0);
      face.rotation.x = Math.PI / 2;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ball(
          0.009,
          gold,
          g,
          Math.sin(a) * 0.12,
          0.28 + Math.cos(a) * 0.12,
          0.031,
        );
      }
      block(0.01, 0.11, 0.01, black, g, 0, 0.31, 0.035);
      block(0.085, 0.01, 0.01, black, g, 0.04, 0.28, 0.035);
      cyl(0.007, 0.27, gold, g, 0, -0.02, 0.1);
      ball(0.04, gold, g, 0, -0.17, 0.1);
      for (let i = 0; i < 4; i++)
        tube(
          [
            [-0.3, 0.1 + i * 0.03, -0.12],
            [0, 0.32 + i * 0.04, -0.18],
            [0.3, 0.15 + i * 0.07, -0.1],
          ],
          0.017,
          i % 2 ? mint : violet,
          g,
        );
      break;
    }
    case "moonbed": {
      ball(0.3, blue, g, 0, -0.28, 0);
      block(0.4, 0.1, 0.52, wood, g, 0, -0.04, 0);
      block(0.38, 0.08, 0.5, white, g, 0, 0.05, 0);
      block(0.37, 0.04, 0.29, violet, g, 0, 0.105, 0.09);
      block(0.3, 0.07, 0.13, cream, g, 0, 0.12, -0.16, 0.03);
      for (const x of [-0.22, 0.22]) cyl(0.015, 0.3, gold, g, x, 0.11, -0.25);
      ring(0.09, 0.012, gold, g, 0.22, 0.34, -0.25);
      break;
    }
    case "jellylibrary": {
      pedestal(g, blue);
      for (let i = 0; i < 3; i++)
        block(0.49, 0.025, 0.2, wood, g, 0, -0.19 + i * 0.2, -0.16);
      for (let i = 0; i < 9; i++)
        book(
          g,
          ((i % 3) - 1) * 0.14,
          -0.13 + Math.floor(i / 3) * 0.2,
          -0.16,
          0.43,
          [coral, mint, violet][i % 3],
        );
      jelly(g, 0.14, 0.27, 0.16, 0.8);
      bubbles(g);
      break;
    }
    case "bubblewhale": {
      ball(0.45, glass, g);
      const whale = fish(g, 0, 0, 0, 1, mint);
      const fin = block(0.07, 0.015, 0.22, mint, whale, 0.02, -0.07, 0.19);
      fin.rotation.x = -0.4;
      const spout = branch(g, 0.15, 0.15, 0);
      for (let i = 0; i < 3; i++)
        tube(
          [
            [0, 0, 0],
            [i * 0.035, 0.15, 0],
            [i * 0.06, 0.1, 0],
          ],
          0.012,
          blue,
          spout,
        );
      ring(0.41, 0.008, white, g).rotation.y = 0.4;
      break;
    }
    case "coralphone": {
      block(0.43, 0.12, 0.3, coral, g, 0, -0.23, 0, 0.08);
      const dial = cyl(0.1, 0.018, gold, g, 0, -0.16, 0.03);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ball(
          0.012,
          black,
          g,
          Math.sin(a) * 0.065,
          -0.145,
          0.03 + Math.cos(a) * 0.065,
        );
      }
      dial.rotation.z = 0.1;
      tube(
        [
          [-0.2, -0.12, 0],
          [-0.25, 0.14, 0],
          [0.25, 0.14, 0],
          [0.2, -0.12, 0],
        ],
        0.04,
        coral,
        g,
      );
      for (let i = 0; i < 4; i++)
        tube(
          [
            [0.12, -0.2, -0.1],
            [0.13 + i * 0.035, 0.05, -0.12],
            [0.17 + i * 0.05, 0.25 + (i % 2) * 0.08, -0.1],
          ],
          0.02,
          pink,
          g,
        );
      break;
    }
    case "subcafe": {
      const sub = ball(0.29, yellow, g);
      sub.scale.set(1.7, 0.7, 0.8);
      for (let i = 0; i < 3; i++) {
        const r = ring(0.065, 0.016, gold, g, -0.22 + i * 0.22, 0.02, 0.22);
        ball(0.052, blue, g, -0.22 + i * 0.22, 0.02, 0.22);
        r.rotation.y = 0;
      }
      tube(
        [
          [0.05, 0.18, 0],
          [0.05, 0.4, 0],
          [0.18, 0.4, 0],
        ],
        0.025,
        gold,
        g,
      );
      cup(g, -0.1, 0.21, 0, 0.6);
      cone(0.13, 0.22, coral, g, -0.43, 0, 0, 3).rotation.z = Math.PI / 2;
      bubbles(g);
      break;
    }
    case "octopus": {
      ball(0.2, violet, g, 0, 0.22, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const x = Math.cos(a),
          z = Math.sin(a);
        tube(
          [
            [x * 0.1, 0.12, z * 0.1],
            [x * 0.25, -0.17, z * 0.25],
            [x * 0.4, -0.12, z * 0.4],
            [x * 0.42, 0.04, z * 0.42],
          ],
          0.028,
          violet,
          g,
        );
        const baton = cyl(0.006, 0.19, gold, g, x * 0.42, 0.14, z * 0.42);
        baton.rotation.z = x * 0.35;
      }
      for (const x of [-0.07, 0.07]) ball(0.025, black, g, x, 0.23, 0.18);
      break;
    }
    case "bottlestorm": {
      const bottle = ball(0.28, glass, g, 0, -0.12, 0);
      bottle.scale.y = 1.2;
      cyl(0.1, 0.23, glass, g, 0, 0.25, 0);
      cyl(0.105, 0.08, wood, g, 0, 0.41, 0);
      cloud(g, 0, 0.06, 0, 0.65);
      tube(
        [
          [-0.06, 0.03, 0.12],
          [0.05, -0.08, 0.12],
          [-0.02, -0.08, 0.12],
          [0.06, -0.26, 0.12],
        ],
        0.016,
        gold,
        g,
      );
      for (let i = 0; i < 5; i++)
        cone(
          0.012,
          0.05,
          blue,
          g,
          Math.sin(i * 2.4) * 0.14,
          -0.13 + (i % 2) * 0.05,
          0.03,
        );
      break;
    }
    case "croissant": {
      const croissant = ring(0.25, 0.12, gold, g, 0, 0, 0, Math.PI * 1.5);
      croissant.rotation.z = -0.7;
      for (let i = 0; i < 6; i++) {
        const a = i * 0.65 - 0.7;
        const band = ring(
          0.12,
          0.007,
          wood,
          g,
          Math.cos(a) * 0.25,
          Math.sin(a) * 0.25,
          0,
        );
        band.rotation.y = Math.PI / 2;
        band.rotation.x = -a;
      }
      for (let i = 0; i < 4; i++)
        star(g, Math.sin(i * 2) * 0.4, Math.cos(i * 2) * 0.4, 0, 0.04);
      break;
    }
    case "noodles": {
      cyl(0.2, 0.16, cream, g, 0, -0.31, 0, 0.12);
      for (let i = 0; i < 5; i++) {
        const pts = Array.from({ length: 50 }, (_, k) => {
          const t = k / 49;
          return [
            Math.cos(t * 15 + i) * (0.07 + t * 0.23),
            -0.2 + t * 0.65,
            Math.sin(t * 15 + i) * (0.07 + t * 0.23),
          ];
        });
        tube(pts, 0.018, i % 2 ? yellow : coral, g);
      }
      for (const x of [-0.12, 0.12]) {
        const stick = cyl(0.009, 0.63, wood, g, x, 0.08, 0.18);
        stick.rotation.z = -0.3;
      }
      star(g, 0, 0.52, 0, 0.09);
      break;
    }
    case "donut": {
      ring(0.29, 0.12, gold, g);
      const icing = ring(0.29, 0.085, pink, g, 0, 0, 0.065);
      icing.scale.z = 0.65;
      ring(0.15, 0.01, violet, g, 0, 0, -0.01);
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4;
        const sprinkle = block(
          0.04,
          0.012,
          0.015,
          i % 2 ? mint : cream,
          g,
          Math.cos(a) * 0.29,
          Math.sin(a) * 0.29,
          0.15,
        );
        sprinkle.rotation.z = a;
      }
      for (let i = 0; i < 3; i++)
        star(g, 0, 0, -0.09 - i * 0.07, 0.08 - i * 0.02);
      break;
    }
    case "teaparty": {
      cyl(0.28, 0.045, wood, g, 0, -0.13, 0);
      cyl(0.035, 0.21, wood, g, 0, -0.25, 0);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        cup(g, Math.cos(a) * 0.15, -0.055, Math.sin(a) * 0.15, 0.45);
      }
      cyl(0.035, 0.62, cream, g, -0.24, 0.05, -0.13);
      add(
        new T.SphereGeometry(0.38, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        red,
        g,
        -0.2,
        0.37,
        -0.12,
      );
      for (let i = 0; i < 5; i++)
        ball(
          0.04,
          cream,
          g,
          -0.2 + Math.sin(i * 2.4) * 0.25,
          0.53,
          Math.cos(i * 2.4) * 0.15 - 0.12,
        );
      break;
    }
    case "icecream": {
      cone(0.29, 0.57, cream, g, 0, 0.02, 0, 9);
      for (let i = 0; i < 5; i++)
        ball(
          0.12,
          i % 2 ? pink : cream,
          g,
          Math.sin(i * 2.4) * 0.14,
          -0.16,
          Math.cos(i * 2.4) * 0.13,
        );
      cyl(0.32, 0.04, blue, g, 0, -0.3, 0);
      cone(0.12, 0.29, gold, g, 0.28, -0.09, 0.03, 8).rotation.z = -0.4;
      ball(0.13, pink, g, 0.23, 0.09, 0.03);
      star(g, 0, 0.38, 0, 0.035, coral);
      break;
    }
    case "cheese": {
      block(0.37, 0.3, 0.4, yellow, g, 0, -0.11, 0);
      cone(0.29, 0.2, gold, g, 0, 0.14, 0, 4).rotation.y = Math.PI / 4;
      for (const x of [-0.24, 0.24]) {
        block(0.1, 0.55, 0.13, yellow, g, x, 0.04, 0.12);
        cone(0.1, 0.2, gold, g, x, 0.41, 0.12, 4);
      }
      for (let i = 0; i < 8; i++) {
        const hole = ball(
          0.03,
          wood,
          g,
          Math.sin(i * 2.4) * 0.15,
          -0.17 + (i % 3) * 0.09,
          0.205,
        );
        hole.scale.z = 0.1;
      }
      block(0.09, 0.16, 0.015, wood, g, 0, -0.16, 0.22);
      break;
    }
    case "kettle": {
      ball(0.25, coral, g, 0, -0.06, 0);
      cyl(0.16, 0.03, gold, g, 0, 0.17, 0);
      ball(0.035, black, g, 0, 0.22, 0);
      tube(
        [
          [0.19, -0.05, 0],
          [0.34, 0.05, 0],
          [0.36, 0.19, 0],
        ],
        0.045,
        coral,
        g,
      );
      ring(0.2, 0.025, black, g, -0.04, 0.14, -0.03).rotation.y = Math.PI / 2;
      for (let i = 0; i < 3; i++)
        tube(
          [
            [0.35, 0.23, 0],
            [0.31 + (i - 1) * 0.06, 0.35, 0.02],
            [0.39 + (i - 1) * 0.1, 0.5, 0.02],
          ],
          0.012,
          cream,
          g,
        );
      break;
    }
    case "receipt": {
      block(0.42, 0.16, 0.3, dark, g, 0, -0.29, 0);
      const points = Array.from({ length: 35 }, (_, i) => [
        Math.sin(i * 0.15) * 0.08,
        -0.2 + i * 0.022,
        Math.cos(i * 0.19) * 0.12,
      ]);
      for (let i = 0; i < points.length - 1; i++) {
        const [x, y, z] = points[i];
        const paper = block(0.24, 0.03, 0.014, cream, g, x, y, z);
        paper.rotation.x = i * 0.19;
        for (let k = 0; k < 2; k++)
          block(0.08 - k * 0.03, 0.004, 0.003, dark, paper, 0, 0, 0.01);
      }
      cyl(0.04, 0.3, gold, g, 0, -0.18, -0.05).rotation.z = Math.PI / 2;
      break;
    }
    case "typewriter": {
      block(0.47, 0.12, 0.32, dark, g, 0, -0.21, 0);
      block(0.43, 0.19, 0.1, mint, g, 0, -0.1, -0.12);
      for (let i = 0; i < 18; i++)
        cyl(
          0.018,
          0.016,
          cream,
          g,
          -0.18 + (i % 6) * 0.07,
          -0.14,
          0.12 - Math.floor(i / 6) * 0.06,
        );
      const paper = block(0.27, 0.3, 0.012, cream, g, 0, 0.12, -0.13);
      paper.rotation.x = 0.2;
      for (let i = 0; i < 4; i++)
        block(
          0.15 - i * 0.02,
          0.007,
          0.008,
          dark,
          g,
          0,
          0.17 - i * 0.04,
          -0.11,
        );
      for (let i = 0; i < 3; i++)
        star(g, (i - 1) * 0.15, 0.37 + (i % 2) * 0.09, 0, 0.05);
      break;
    }
    case "telephone": {
      block(0.43, 0.13, 0.32, mint, g, 0, -0.24, 0, 0.06);
      const dial = ring(0.105, 0.025, gold, g, 0, -0.16, 0.03);
      dial.rotation.x = Math.PI / 2;
      tube(
        [
          [-0.21, -0.08, -0.05],
          [-0.19, 0.05, -0.05],
          [0.19, 0.05, -0.05],
          [0.21, -0.08, -0.05],
        ],
        0.055,
        dark,
        g,
      );
      for (let i = 0; i < 3; i++)
        ring(
          0.1 + i * 0.055,
          0.01,
          gold,
          g,
          0,
          0.28,
          -0.05,
          Math.PI,
        ).rotation.z = 0.1;
      flower(g, 0.14, -0.15, 0.03, pink, 0.65);
      break;
    }
    case "insideout": {
      umbrella(g, 0, 0.12, 0, 1.15);
      cloud(g, 0, 0.22, 0, 0.65);
      for (let i = 0; i < 12; i++)
        cone(
          0.013,
          0.065,
          blue,
          g,
          Math.sin(i * 2.4) * 0.21,
          -0.32 + (i % 4) * 0.11,
          Math.cos(i * 2.4) * 0.15,
        );
      cyl(0.3, 0.01, blue, g, 0, -0.4, 0);
      break;
    }
    case "pigeon": {
      block(0.5, 0.2, 0.28, wood, g, 0, -0.25, 0.05);
      block(0.42, 0.025, 0.32, gold, g, 0, -0.14, 0.06);
      const bird = ball(0.16, blue, g, 0, 0.03, 0);
      bird.scale.y = 1.3;
      ball(0.1, dark, g, 0.04, 0.24, 0);
      cone(0.04, 0.12, gold, g, 0.15, 0.24, 0, 4).rotation.z = -Math.PI / 2;
      ball(0.015, black, g, 0.08, 0.27, 0.08);
      block(0.16, 0.1, 0.008, cream, g, -0.19, -0.11, 0.08).rotation.z = 0.4;
      for (const x of [-0.045, 0.045]) cyl(0.009, 0.1, coral, g, x, -0.1, 0);
      cone(0.13, 0.07, violet, g, 0.04, 0.35, 0);
      break;
    }
    case "ferris": {
      for (const x of [-0.15, 0.15])
        tube(
          [
            [x, -0.38, 0.1],
            [0, 0.04, 0],
            [x, -0.38, -0.1],
          ],
          0.018,
          gold,
          g,
        );
      const wheel = ring(0.3, 0.02, violet, g, 0, 0.06, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        tube(
          [
            [0, 0.06, 0],
            [Math.cos(a) * 0.3, 0.06 + Math.sin(a) * 0.3, 0],
          ],
          0.008,
          gold,
          g,
        );
        block(
          0.1,
          0.07,
          0.09,
          i % 2 ? coral : mint,
          g,
          Math.cos(a) * 0.3,
          -0.01 + Math.sin(a) * 0.3,
          0.015,
        );
      }
      wheel.rotation.z = 0.1;
      block(0.44, 0.04, 0.3, dark, g, 0, -0.39, 0);
      break;
    }
    case "moth": {
      block(0.3, 0.28, 0.2, violet, g, 0, -0.21, -0.05);
      for (const x of [-0.22, 0.22]) {
        block(0.09, 0.47, 0.15, dark, g, x, -0.13, -0.03);
        cone(0.09, 0.2, gold, g, x, 0.2, -0.03, 4);
      }
      star(g, 0, 0.03, 0.07, 0.075, yellow);
      const body = ball(0.07, wood, g, 0, 0.2, 0.18);
      body.scale.y = 1.6;
      for (const side of [-1, 1]) {
        const wing = ball(0.18, pink, g, side * 0.15, 0.23, 0.17);
        wing.scale.set(1, 0.65, 0.15);
        wing.rotation.z = side * 0.35;
        ball(0.04, cream, g, side * 0.17, 0.23, 0.2);
      }
      break;
    }
    case "lanternwhale": {
      const whale = fish(g, 0, 0, 0, 1.1, gold);
      for (let i = 0; i < 7; i++) {
        const band = ring(0.13, 0.006, wood, g, -0.23 + i * 0.075, 0, 0);
        band.rotation.y = Math.PI / 2;
        band.scale.y = 1.3;
      }
      const glow = new T.MeshStandardMaterial({
        color: "#f2d68a",
        emissive: "#d7a34c",
        emissiveIntensity: 0.35,
      });
      ball(0.11, glow, whale, 0, 0, 0);
      tube(
        [
          [0, -0.11, 0],
          [0, -0.32, 0],
        ],
        0.008,
        wood,
        g,
      );
      star(g, 0, -0.38, 0, 0.06);
      break;
    }
    case "cinema": {
      block(0.61, 0.39, 0.05, dark, g, 0, 0.11, -0.16);
      block(0.52, 0.3, 0.012, cream, g, 0, 0.11, -0.12);
      ball(0.09, coral, g, 0.06, 0.12, -0.1);
      for (let i = 0; i < 3; i++)
        block(0.43, 0.025, 0.014, gold, g, 0, 0.35 - i * 0.24, -0.08);
      for (let i = 0; i < 6; i++) {
        block(
          0.1,
          0.12,
          0.09,
          red,
          g,
          -0.18 + (i % 3) * 0.18,
          -0.25,
          Math.floor(i / 3) * 0.21,
        );
        block(
          0.1,
          0.04,
          0.13,
          red,
          g,
          -0.18 + (i % 3) * 0.18,
          -0.32,
          0.04 + Math.floor(i / 3) * 0.21,
        );
      }
      break;
    }
    case "ghost": {
      const body = ball(0.23, cream, g, 0, 0.08, 0);
      body.scale.y = 1.4;
      for (let i = 0; i < 5; i++)
        ball(0.065, cream, g, -0.18 + i * 0.09, -0.18, 0.02);
      for (const x of [-0.07, 0.07]) ball(0.025, dark, g, x, 0.16, 0.21);
      block(0.28, 0.07, 0.17, wood, g, 0, -0.31, 0.13);
      cyl(0.008, 0.39, gold, g, 0.12, -0.1, 0.13);
      ring(0.075, 0.008, gold, g, -0.17, -0.2, 0.13).rotation.y = Math.PI / 2;
      for (const x of [-0.25, 0.25]) ball(0.06, cream, g, x, -0.03, 0.05);
      break;
    }
    case "nightclub": {
      cyl(0.4, 0.05, dark, g, 0, -0.33, 0);
      for (let i = 0; i < 9; i++)
        block(
          0.13,
          0.007,
          0.13,
          [mint, violet, pink][i % 3],
          g,
          ((i % 3) - 1) * 0.14,
          -0.299,
          (Math.floor(i / 3) - 1) * 0.14,
        );
      ball(0.13, gold, g, 0, 0.32, 0);
      for (let i = 0; i < 8; i++)
        block(
          0.04,
          0.04,
          0.015,
          cream,
          g,
          Math.sin(i) * 0.11,
          0.32 + Math.cos(i) * 0.1,
          0.075,
        );
      cyl(0.08, 0.11, wood, g, 0.2, -0.23, 0.04, 0.06);
      for (let i = 0; i < 5; i++) {
        const l = ball(
          0.1,
          leaf,
          g,
          0.2 + Math.sin(i * 2.4) * 0.07,
          -0.07 + i * 0.035,
          0.04 + Math.cos(i * 2.4) * 0.06,
        );
        l.scale.set(0.5, 1.6, 0.3);
      }
      break;
    }
    case "cloudfactory": {
      block(0.43, 0.29, 0.3, cream, g, 0, -0.18, 0);
      cone(0.32, 0.18, coral, g, 0, 0.05, 0, 4).rotation.y = Math.PI / 4;
      for (let i = 0; i < 3; i++) {
        cyl(0.035, 0.2, wood, g, -0.14 + i * 0.14, 0.1, -0.08);
        cloud(g, -0.14 + i * 0.14, 0.28 + i * 0.06, -0.08, 0.4 + i * 0.05);
        block(0.06, 0.08, 0.01, blue, g, -0.13 + i * 0.13, -0.16, 0.16);
      }
      break;
    }
    case "balloonhouse": {
      house(g, 0, -0.27, 0, 0.8);
      for (let i = 0; i < 7; i++) {
        const x = Math.sin(i * 2.4) * 0.24,
          z = Math.cos(i * 2.4) * 0.14,
          y = 0.27 + (i % 3) * 0.065;
        const balloon = ball(
          0.12,
          [coral, mint, violet, yellow][i % 4],
          g,
          x,
          y,
          z,
        );
        balloon.scale.y = 1.25;
        tube(
          [
            [0, -0.14, 0],
            [x, y - 0.14, z],
          ],
          0.003,
          wood,
          g,
        );
      }
      break;
    }
    case "crane": {
      const shape = new T.Shape();
      shape.moveTo(-0.04, -0.05);
      shape.lineTo(-0.42, 0.2);
      shape.lineTo(-0.12, 0.28);
      shape.lineTo(0.02, 0.02);
      shape.lineTo(0.13, 0.3);
      shape.lineTo(0.4, 0.22);
      shape.lineTo(0.1, -0.07);
      shape.closePath();
      const origami = add(
        new T.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }),
        cream,
        g,
      );
      origami.rotation.x = -0.2;
      tube(
        [
          [0, -0.04, 0],
          [0.2, 0.12, 0.1],
          [0.27, 0.27, 0.1],
          [0.34, 0.24, 0.1],
        ],
        0.022,
        coral,
        g,
      );
      cone(0.03, 0.27, cream, g, -0.1, -0.18, 0, 3).rotation.z = -0.4;
      flower(g, -0.17, -0.4, 0.07, pink, 0.7);
      break;
    }
    case "book": {
      const spine = block(0.04, 0.3, 0.1, wood, g);
      for (const side of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const page = block(
            0.21,
            0.29,
            0.009,
            i === 0 ? coral : cream,
            g,
            side * 0.12,
            0.02,
            i * 0.012,
          );
          page.rotation.y = side * (0.25 + i * 0.15);
          page.rotation.z = side * 0.18;
        }
      for (let i = 0; i < 3; i++)
        star(g, (i - 1) * 0.21, 0.32 + (i % 2) * 0.1, 0, 0.045);
      spine.rotation.z = 0.05;
      break;
    }
    case "bubblecastle": {
      cloud(g, 0, -0.37, 0, 0.9);
      block(0.29, 0.23, 0.23, mint, g, 0, -0.08, 0);
      for (const x of [-0.2, 0.2])
        for (const z of [-0.15, 0.15]) {
          ball(0.12, glass, g, x, 0.04, z);
          cyl(0.06, 0.26, cream, g, x, -0.06, z);
          cone(0.1, 0.18, pink, g, x, 0.2, z);
        }
      ball(0.36, glass, g);
      ring(0.35, 0.006, white, g).rotation.y = -0.6;
      break;
    }
    case "volcano": {
      cone(0.35, 0.47, wood, g, 0, -0.13, 0, 9);
      cyl(0.16, 0.02, red, g, 0, 0.09, 0);
      cloud(g, 0.08, 0.19, 0.03, 1);
      for (let i = 0; i < 3; i++) {
        const z = block(
          0.07,
          0.012,
          0.012,
          violet,
          g,
          -0.12 + i * 0.12,
          0.38 + i * 0.08,
          0,
        );
        z.rotation.z = -0.4;
      }
      pedestal(g, leaf, 0.4);
      break;
    }
    case "snail": {
      tube(
        [
          [-0.4, -0.28, 0.03],
          [-0.1, -0.22, 0],
          [0.26, -0.2, 0],
          [0.32, -0.07, 0],
        ],
        0.075,
        mint,
        g,
      );
      ball(0.25, blue, g, -0.05, 0.02, 0);
      for (let i = 0; i < 3; i++) {
        const continent = ball(
          0.09,
          leaf,
          g,
          -0.05 + Math.sin(i * 2.4) * 0.18,
          0.03 + Math.cos(i * 2.4) * 0.17,
          0.16,
        );
        continent.scale.z = 0.3;
      }
      for (const x of [0.24, 0.34]) {
        cyl(0.007, 0.13, mint, g, x, 0.04, 0.02);
        ball(0.017, black, g, x, 0.12, 0.03);
      }
      break;
    }
    case "flamingo": {
      const body = ball(0.17, pink, g, -0.08, -0.02, 0);
      body.scale.x = 1.4;
      tube(
        [
          [0.05, 0.03, 0],
          [0.12, 0.22, 0],
          [0.07, 0.35, 0],
          [0.21, 0.37, 0],
        ],
        0.026,
        pink,
        g,
      );
      cone(0.035, 0.09, black, g, 0.27, 0.36, 0, 4).rotation.z = -Math.PI / 2;
      cyl(0.008, 0.34, coral, g, -0.06, -0.32, 0);
      tube(
        [
          [0.02, -0.12, 0],
          [0.14, -0.26, 0],
          [0.08, -0.32, 0],
        ],
        0.009,
        coral,
        g,
      );
      const scope = cyl(0.065, 0.4, violet, g, 0.3, 0.3, 0.04);
      scope.rotation.z = -0.6;
      cyl(0.009, 0.45, gold, g, 0.36, 0, 0.04);
      break;
    }
    case "walkingfish": {
      fish(g, 0, 0.04, 0, 1.05, coral);
      for (const x of [-0.11, 0.11]) {
        cyl(0.017, 0.3, gold, g, x, -0.2, 0);
        boot(g, x, -0.36, 0.03);
      }
      block(0.16, 0.045, 0.19, wood, g, -0.27, -0.4, 0.04);
      break;
    }
    case "turtletrain": {
      const shell = ball(0.3, leaf, g, 0, -0.1, 0);
      shell.scale.set(1.35, 0.65, 1);
      ball(0.085, mint, g, 0.43, -0.14, 0);
      ball(0.012, black, g, 0.48, -0.12, 0.065);
      for (const x of [-0.22, 0.22])
        for (const z of [-0.2, 0.2]) ball(0.065, mint, g, x, -0.24, z);
      const track = ring(0.23, 0.014, gold, g, 0, 0.06, 0);
      track.rotation.x = Math.PI / 2;
      block(0.16, 0.09, 0.1, coral, g, -0.12, 0.15, 0.15);
      cyl(0.025, 0.11, cream, g, -0.15, 0.25, 0.15);
      for (const x of [-0.17, -0.07]) ball(0.025, black, g, x, 0.1, 0.21);
      break;
    }
    case "frog": {
      ball(0.24, cream, g, 0, 0.02, 0);
      ball(0.2, glass, g, 0, 0.12, 0.07);
      const head = ball(0.14, mint, g, 0, 0.13, 0.09);
      for (const x of [-0.08, 0.08]) {
        ball(0.06, mint, g, x, 0.23, 0.12);
        ball(0.025, black, g, x, 0.24, 0.17);
        boot(g, x, -0.23, 0.07);
      }
      block(0.2, 0.24, 0.12, coral, g, 0, 0.02, -0.2);
      cyl(0.006, 0.3, gold, g, 0.24, 0.07, 0);
      block(0.12, 0.08, 0.01, mint, g, 0.3, 0.22, 0);
      head.rotation.z = 0.1;
      break;
    }
    case "duck": {
      const body = ball(0.19, yellow, g, -0.05, -0.22, 0);
      body.scale.x = 1.3;
      cyl(0.035, 0.66, yellow, g, 0.09, 0.12, 0);
      ball(0.09, yellow, g, 0.12, 0.47, 0);
      cone(0.045, 0.13, coral, g, 0.23, 0.46, 0, 4).rotation.z = -Math.PI / 2;
      ball(0.012, black, g, 0.16, 0.49, 0.07);
      for (const x of [-0.1, 0.03]) boot(g, x, -0.41, 0.03);
      break;
    }
    case "mobius": {
      const verts: number[] = [],
        indices: number[] = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i * Math.PI * 2) / 64;
        for (const s of [-1, 1]) {
          const w = s * 0.085;
          verts.push(
            (0.3 + w * Math.cos(a / 2)) * Math.cos(a),
            w * Math.sin(a / 2),
            (0.3 + w * Math.cos(a / 2)) * Math.sin(a),
          );
        }
      }
      for (let i = 0; i < 64; i++) {
        const n = i * 2;
        indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const m = mat("#a6b87c");
      m.side = T.DoubleSide;
      const strip = add(geo, m, g);
      strip.rotation.x = 0.65;
      for (let i = 0; i < 5; i++)
        flower(
          g,
          Math.cos(i * 1.25) * 0.3,
          Math.sin(i * 1.25) * 0.08,
          Math.sin(i * 1.25) * 0.21,
          pink,
          0.45,
        );
      break;
    }
    case "cube": {
      for (const x of [-0.23, 0.23])
        for (const y of [-0.23, 0.23])
          for (const z of [-0.23, 0.23]) ball(0.035, gold, g, x, y, z);
      for (let axis = 0; axis < 3; axis++)
        for (const a of [-0.23, 0.23])
          for (const b of [-0.23, 0.23]) {
            const p = [0, a, b];
            if (axis === 1) p.splice(0, 3, a, 0, b);
            if (axis === 2) p.splice(0, 3, a, b, 0);
            const beam = block(
              axis === 0 ? 0.5 : 0.035,
              axis === 1 ? 0.5 : 0.035,
              axis === 2 ? 0.5 : 0.035,
              [coral, mint, violet][axis],
              g,
              ...(p as [number, number, number]),
            );
            beam.rotation.z = axis === 0 ? 0.03 : 0;
          }
      const inner = block(0.24, 0.24, 0.24, gold, g);
      inner.rotation.set(0.3, 0.6, 0.2);
      break;
    }
    case "chess": {
      cyl(0.16, 0.06, cream, g, 0, -0.3, 0);
      cyl(0.075, 0.25, cream, g, 0, -0.15, 0, 0.12);
      block(0.16, 0.17, 0.12, cream, g, 0, 0.04, 0);
      const neck = block(0.11, 0.22, 0.12, cream, g, 0.03, 0.2, 0);
      neck.rotation.z = 0.4;
      block(0.21, 0.09, 0.12, cream, g, 0.07, 0.31, 0);
      ball(0.013, black, g, 0.12, 0.33, 0.065);
      for (let i = 0; i < 4; i++)
        tube(
          [
            [-0.14, -0.22, 0.05],
            [-0.28, 0.07 + i * 0.045, -0.02],
            [-0.44, 0.28 + i * 0.04, -0.04],
          ],
          0.012,
          i % 2 ? coral : gold,
          g,
        );
      break;
    }
    case "waterfall": {
      block(0.43, 0.12, 0.32, leaf, g, 0, 0.3, -0.04);
      for (let i = 0; i < 24; i++) {
        const x = ((i % 4) - 1.5) * 0.085,
          y = 0.22 - Math.floor(i / 4) * 0.1,
          z = 0.08 + (i % 3) * 0.02;
        block(
          0.073,
          0.07,
          0.075,
          i % 3 ? blue : mint,
          g,
          x + (i > 15 ? Math.sin(i) * 0.1 : 0),
          y,
          z,
        );
      }
      cyl(0.34, 0.04, blue, g, 0, -0.4, 0);
      for (let i = 0; i < 3; i++)
        ring(
          0.2 + i * 0.04,
          0.008,
          [coral, yellow, mint][i],
          g,
          0,
          -0.13,
          0.03,
          Math.PI,
        );
      break;
    }
    case "portal": {
      const portal = ring(0.31, 0.035, gold, g);
      portal.rotation.y = -0.2;
      const disc = cyl(0.29, 0.015, violet, g);
      disc.rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const r = ring(
          0.06 + i * 0.052,
          0.008,
          i % 2 ? pink : blue,
          g,
          0,
          0,
          0.018 + i * 0.005,
        );
        r.rotation.z = i * 0.2;
      }
      for (const x of [-0.15, 0.15])
        block(0.05, 0.22, 0.09, wood, g, x, -0.34, 0);
      star(g, 0, 0, 0.04, 0.055, cream);
      break;
    }
    case "eye": {
      const eye = ball(0.3, cream, g);
      eye.scale.set(1.5, 0.7, 0.4);
      ball(0.14, blue, g, 0, 0, 0.115);
      ball(0.075, black, g, 0, 0, 0.23);
      ball(0.027, white, g, -0.025, 0.033, 0.29);
      ring(0.43, 0.018, gold, g).rotation.x = 0.8;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI) / 4;
        const lash = block(
          0.015,
          0.1,
          0.015,
          dark,
          g,
          Math.cos(a) * 0.38,
          Math.sin(a) * 0.24 + 0.035,
          0,
        );
        lash.rotation.z = -a + Math.PI / 2;
      }
      break;
    }
    case "starboat": {
      const hull = ball(0.28, wood, g, 0, -0.18, 0);
      hull.scale.set(1.5, 0.3, 0.6);
      block(0.4, 0.025, 0.11, cream, g, 0, -0.12, 0);
      cyl(0.008, 0.44, gold, g, 0.15, 0.08, 0);
      ring(0.045, 0.008, gold, g, 0.15, 0.32, 0);
      ball(0.05, yellow, g, 0.15, 0.23, 0);
      for (let i = 0; i < 8; i++)
        star(
          g,
          Math.sin(i * 2.4) * 0.4,
          -0.31 + (i % 3) * 0.25,
          Math.cos(i * 2.4) * 0.18,
          0.035,
        );
      break;
    }
    case "hourglass": {
      for (const y of [-0.35, 0.35]) cyl(0.22, 0.04, gold, g, 0, y, 0);
      for (const x of [-0.17, 0.17])
        for (const z of [-0.11, 0.11]) cyl(0.009, 0.66, wood, g, x, 0, z);
      for (const side of [-1, 1])
        cone(0.18, 0.3, glass, g, 0, side * 0.16, 0).rotation.z =
          side === 1 ? Math.PI : 0;
      for (let i = 0; i < 5; i++)
        tube(
          [
            [Math.sin(i) * 0.08, 0.24, 0],
            [0, 0, 0],
            [Math.cos(i) * 0.12, -0.26, 0],
          ],
          0.014,
          [coral, yellow, mint, blue, violet][i],
          g,
        );
      break;
    }
    case "musicbox": {
      block(0.47, 0.16, 0.34, wood, g, 0, -0.27, 0);
      const lid = block(0.47, 0.04, 0.34, coral, g, 0, -0.04, -0.1);
      lid.rotation.x = -1;
      const sun = ball(0.13, yellow, g, 0, 0.07, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const ray = block(
          0.018,
          0.07,
          0.015,
          gold,
          g,
          Math.sin(a) * 0.2,
          0.07 + Math.cos(a) * 0.2,
          0,
        );
        ray.rotation.z = -a;
      }
      ring(0.07, 0.012, gold, g, 0.3, -0.26, 0).rotation.y = Math.PI / 2;
      sun.scale.z = 0.4;
      break;
    }
    case "socktemple": {
      block(0.58, 0.06, 0.39, cream, g, 0, -0.35, 0);
      block(0.44, 0.3, 0.24, gold, g, 0, -0.15, 0);
      const door = ring(0.11, 0.025, cream, g, 0, -0.14, 0.13);
      door.rotation.z = 0.2;
      ball(0.075, blue, g, 0, -0.14, 0.14);
      for (const x of [-0.25, 0.25]) {
        cyl(0.025, 0.4, cream, g, x, -0.12, 0.11);
        cone(0.08, 0.14, gold, g, x, 0.15, 0.11, 4);
      }
      cone(0.36, 0.17, coral, g, 0, 0.16, 0, 4).rotation.y = Math.PI / 4;
      for (let i = 0; i < 3; i++) {
        block(
          0.07,
          0.17,
          0.035,
          [mint, pink, violet][i],
          g,
          -0.13 + i * 0.13,
          -0.12,
          0.3,
        );
        block(
          0.12,
          0.055,
          0.035,
          [mint, pink, violet][i],
          g,
          -0.105 + i * 0.13,
          -0.21,
          0.3,
        );
      }
      break;
    }
    case "heartweather": {
      for (const x of [-0.11, 0.11]) ball(0.18, coral, g, x, 0, 0);
      const point = cone(0.23, 0.35, coral, g, 0, -0.2, 0, 4);
      point.rotation.z = Math.PI;
      cloud(g, 0.15, 0.25, 0, 0.68);
      ball(0.09, yellow, g, -0.19, 0.3, 0);
      for (let i = 0; i < 3; i++)
        ring(
          0.25 + i * 0.025,
          0.012,
          [pink, yellow, mint][i],
          g,
          0,
          0.02,
          0.08,
          Math.PI,
        );
      break;
    }
    case "universe": {
      ball(0.39, glass, g);
      ring(0.38, 0.008, gold, g).rotation.x = 1.1;
      ring(0.38, 0.008, coral, g).rotation.y = 0.8;
      ball(0.09, gold, g);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          r = 0.13 + (i % 3) * 0.07;
        ball(
          0.025 + (i % 3) * 0.013,
          [violet, blue, mint][i % 3],
          g,
          Math.cos(a) * r,
          Math.sin(a) * r * 0.8,
          Math.sin(i * 3) * 0.15,
        );
      }
      star(g, 0.18, 0.16, 0.1, 0.04);
      block(0.31, 0.045, 0.31, wood, g, 0, -0.42, 0);
      break;
    }
    default:
      throw new Error(`No sculpture exists for ${id}`);
  }
  const bounds = new T.Box3().setFromObject(g),
    size = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3());
  const scale = 0.83 / Math.max(size.x, size.y, size.z);
  g.scale.setScalar(scale);
  g.position.copy(center.multiplyScalar(-scale));
  g.position.y += 0.025;
  if (large) root.scale.setScalar(3);
  root.userData.specimen = id;
  root.userData.footprint = {
    width: size.x * scale,
    height: size.y * scale,
    depth: size.z * scale,
    bottom: (-size.y * scale) / 2 + 0.025,
  };
  return root;
}
