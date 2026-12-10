import type { Atmosphere, World } from "./worlds";
import type { Pressing } from "./editions";
import { editionOf, pressingLabel } from "./editions";
import { japaneseTitles } from "./japanese";
import { sceneSky } from "./atmospheres";
export function downloadPostcard(
  world: World,
  canvas: HTMLCanvasElement | null,
  atmosphere: Atmosphere,
  copy?: Pressing,
) {
  const paper = document.createElement("canvas");
  paper.width = 1200;
  paper.height = 1500;
  const ctx = paper.getContext("2d");
  if (!ctx) return;
  const edition = editionOf(copy);
  ctx.fillStyle = copy && copy.edition !== "studio" ? edition.paper : "#f3eedf";
  ctx.fillRect(0, 0, 1200, 1500);
  ctx.fillStyle = "#374438";
  ctx.font = "25px monospace";
  ctx.fillText(
    copy?.edition === "japan"
      ? "ELSEWHERE  /  夢の特装版"
      : "ELSEWHERE  /  A SMALL ESCAPE FROM REALITY",
    65,
    75,
  );
  ctx.fillStyle = sceneSky(world, atmosphere);
  ctx.fillRect(40, 110, 1120, 800);
  if (canvas) {
    const scale = Math.min(1120 / canvas.width, 800 / canvas.height),
      w = canvas.width * scale,
      h = canvas.height * scale;
    ctx.drawImage(canvas, 40 + (1120 - w) / 2, 110 + (800 - h) / 2, w, h);
  } else {
    ctx.fillStyle = "#354535";
    ctx.font = "italic 90px Georgia";
    ctx.textAlign = "center";
    ctx.fillText(world.short, 600, 530, 1000);
    ctx.textAlign = "left";
  }
  ctx.fillStyle = "#344337";
  if (copy?.edition === "japan") {
    ctx.font = '26px "Hiragino Mincho ProN",serif';
    ctx.fillStyle = "#365e94";
    ctx.fillText(japaneseTitles[world.id], 65, 948, 1050);
    ctx.fillStyle = "#344337";
  }
  ctx.font = copy?.edition === "japan" ? "50px Georgia" : "60px Georgia";
  let line = "",
    y = copy?.edition === "japan" ? 1000 : 1008;
  for (const word of world.name.split(" ")) {
    if (ctx.measureText(line + word).width > 1070) {
      ctx.fillText(line, 65, y);
      line = "";
      y += 68;
    }
    line += word + " ";
  }
  ctx.fillText(line, 65, y);
  ctx.font = "21px monospace";
  ctx.fillText(world.coordinates, 65, y + 59);
  ctx.font = "18px monospace";
  if (copy) {
    ctx.fillStyle = edition.color;
    ctx.fillText(
      `${edition.rarity}  /  ${pressingLabel(copy)}`,
      65,
      1165,
      1070,
    );
    ctx.fillStyle = "#344337";
  }
  ctx.fillText(
    `SPECIMEN ${String(world.number).padStart(3, "0")} / 072     ${atmosphere.toUpperCase()}  /  ${edition.name.toUpperCase()}`,
    65,
    1200,
  );
  ctx.strokeStyle = "#a5ab96";
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(65, 1250);
  ctx.lineTo(1135, 1250);
  ctx.stroke();
  ctx.font = "italic 33px Georgia";
  ctx.fillText(world.receipt, 65, 1335, 1070);
  ctx.font = "20px monospace";
  ctx.fillText(
    copy?.source === "preview"
      ? "EXHIBITION PROOF. NOT A COLLECTED COPY."
      : copy?.serial || "NO RETURN ADDRESS. NO REASON TO RUSH.",
    65,
    1430,
    1070,
  );
  const a = document.createElement("a");
  a.download = `elsewhere-${world.id}${copy?.source === "preview" ? "-" + copy.edition + "-proof" : ""}.png`;
  a.href = paper.toDataURL("image/png");
  a.click();
}
