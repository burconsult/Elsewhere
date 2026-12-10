import { Download } from "lucide-react";
import "./departure.css";

const title = "Permission to go nowhere.";
const message = "You are under no obligation to go anywhere else.";

function printReceipt() {
  const sheet = document.createElement("canvas");
  sheet.width = 1200;
  sheet.height = 1500;
  const ink = sheet.getContext("2d");
  if (!ink) return;
  const paper = "#f3ead5",
    green = "#354537",
    red = "#984739",
    line = "#b5b49b";
  ink.fillStyle = paper;
  ink.fillRect(0, 0, 1200, 1500);
  let seed = 719;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 11500; i++) {
    ink.fillStyle = i % 3 ? "#816b4515" : "#fffdf462";
    ink.fillRect(rand() * 1200, rand() * 1500, 1 + rand() * 2, 1 + rand() * 2);
  }
  const rule = (y: number, dash: number[] = []) => {
    ink.setLineDash(dash);
    ink.strokeStyle = line;
    ink.lineWidth = 2;
    ink.beginPath();
    ink.moveTo(91, y);
    ink.lineTo(1109, y);
    ink.stroke();
    ink.setLineDash([]);
  };
  const text = (
    value: string,
    x: number,
    y: number,
    font: string,
    color = green,
  ) => {
    ink.font = font;
    ink.fillStyle = color;
    ink.fillText(value, x, y);
  };
  ink.strokeStyle = line;
  ink.lineWidth = 2;
  ink.strokeRect(65, 61, 1070, 1381);
  ink.strokeRect(72, 68, 1056, 1367);
  text("ELSEWHERE*", 91, 153, "bold 44px Georgia");
  ink.textAlign = "right";
  text("DEPARTMENT OF SMALL ESCAPES", 1109, 128, "22px monospace");
  text("FORM Ø–72  /  FINAL RECEIPT", 1109, 163, "18px monospace");
  ink.textAlign = "left";
  rule(192);
  text("IT IS HEREBY ACKNOWLEDGED", 93, 281, "21px monospace");
  text(
    "Permission to",
    86,
    412,
    '570 112px "Fraunces Variable", Georgia, serif',
  );
  text("go nowhere.", 89, 539, "italic 114px Georgia, serif", red);
  text(
    "You have found all 72 places that do not exist.",
    93,
    643,
    "37px Georgia",
  );
  text(message, 93, 699, "37px Georgia");
  rule(776, [4, 6]);
  text("ALL TWELVE CABINETS ACCOUNTED FOR", 93, 835, "22px monospace");
  const tally = [
    "I",
    "II",
    "III",
    "IV",
    "V",
    "VI",
    "VII",
    "VIII",
    "IX",
    "X",
    "XI",
    "XII",
  ];
  for (const [index, numeral] of tally.entries()) {
    const x = 92 + (index % 6) * 111,
      y = 873 + Math.floor(index / 6) * 78;
    ink.strokeStyle = line;
    ink.strokeRect(x, y, 98, 64);
    text(numeral, x + 11, y + 38, "bold 23px Georgia");
    ink.strokeStyle = green;
    ink.lineWidth = 3;
    ink.beginPath();
    ink.moveTo(x + 65, y + 34);
    ink.lineTo(x + 71, y + 40);
    ink.lineTo(x + 84, y + 25);
    ink.stroke();
  }
  ink.save();
  ink.translate(930, 938);
  ink.rotate(-0.15);
  ink.textAlign = "center";
  ink.strokeStyle = red;
  for (const radius of [118, 108]) {
    ink.lineWidth = radius === 118 ? 4 : 2;
    ink.beginPath();
    ink.arc(0, 0, radius, 0, Math.PI * 2);
    ink.stroke();
  }
  text("FILED UNDER", 0, -39, "16px monospace", red);
  text("NOWHERE", 0, 11, "bold 30px Georgia", red);
  text("72 / 72", 0, 53, "21px monospace", red);
  ink.restore();
  rule(1090, [8, 7]);
  text("VALID UNTIL", 93, 1162, "22px monospace");
  text("Whenever.", 90, 1234, "italic 56px Georgia");
  ink.textAlign = "right";
  text("AMOUNT DUE", 1109, 1162, "22px monospace");
  text("One deep breath.", 1109, 1234, "italic 56px Georgia");
  rule(1306);
  ink.textAlign = "center";
  text("NOT VALID FOR ANYTHING. KEEP IT ANYWAY.", 600, 1378, "21px monospace");
  const link = document.createElement("a");
  link.download = "elsewhere-final-receipt.png";
  link.href = sheet.toDataURL("image/png");
  link.click();
}

export default function DepartureReceipt() {
  return (
    <section className="else-departure" aria-labelledby="else-departure-title">
      <div className="else-departure-stamp" aria-hidden="true">
        <small>FILED UNDER</small>
        <strong>nowhere</strong>
        <small>72 / 72</small>
      </div>
      <div className="else-departure-copy">
        <span>FORM Ø–72 / THE FINAL RECEIPT</span>
        <h3 id="else-departure-title">{title}</h3>
        <p>{message}</p>
      </div>
      <button type="button" onClick={printReceipt}>
        <Download size={14} aria-hidden="true" /> Save the final receipt
      </button>
    </section>
  );
}
