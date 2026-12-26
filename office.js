// The same logical map is shared by the local and network games.
const stage = document.createElement("canvas");
document.getElementById("game").prepend(stage);
const ctx = stage.getContext("2d");
const art = {};
for (const name of ["room", "desk", "actors", "seated", "walk", "senior"]) {
  const image = new Image();
  image.src = name + ".png";
  art[name] = image;
}
const camera = { scale: 1, x: 0, y: 0 };
const X = (x) => 384 + 44 * x;
const Y = (z) => 315 + 29 * z;

// Frame the playable map using the actual viewport, including wide phones.
const view = { width: 800, height: 450 };
function resizeMap(zoom) {
  const density = Math.min(
    1920 / view.width,
    1080 / view.height,
    Math.max(1, zoom * (window.devicePixelRatio || 1)),
  );
  const w = Math.round(view.width * density),
    h = Math.round(view.height * density);
  if (stage.width !== w || stage.height !== h) {
    stage.width = w;
    stage.height = h;
  }
}
// The room atlas is drawn at two source pixels per world unit. Lay the
// original office over continuous strips of wall, wainscot and parquet.
let roomLayer;
function officeFloor() {
  const margin = Math.max(420, Math.ceil((view.width / view.height) * 256));
  if (roomLayer && roomLayer.margin >= margin) return roomLayer;
  const layer = document.createElement("canvas");
  layer.width = 1536 + margin * 4;
  layer.height = 1450;
  const tile = layer.getContext("2d", { alpha: false });
  tile.translate(2 * margin, 0);
  const start = -2 * margin,
    end = 1536 + 2 * margin;
  function strip(sx, sy, w, h, y, origin) {
    for (
      let x = origin + Math.floor((start - origin) / w) * w;
      x < end;
      x += w
    ) {
      tile.drawImage(art.room, sx, sy, w, h, x, y, w, h);
    }
  }
  strip(837, 0, 30, 256, 0, 0);
  strip(646, 256, 201, 87, 256, 0);
  strip(654, 343, 192, 27, 343, 654);
  strip(914, 370, 371, 390, 370, 914);
  for (let y = 760; y < layer.height; y += 208)
    strip(914, 552, 371, 208, y, 914);
  // Keep the window, existing upper furniture and sunlight. The lower
  // corners use the same floor tiles as the two new aisles.
  function center(x, y, w, h) {
    tile.drawImage(art.room, x, y, w, h, x, y, w, h);
  }
  center(7, 0, 1525, 256);
  center(13, 256, 1516, 87);
  center(86, 343, 1443, 417);
  // Fade the existing window light into the new aisle.
  for (let x = 7; x < 86; x++) {
    tile.globalAlpha = (x - 7) / 79;
    center(x, 343, 1, 417);
  }
  tile.globalAlpha = 1;
  center(174, 760, 1170, 261);
  roomLayer = { layer, margin };
  return roomLayer;
}
function shadow(x, y, w, h) {
  ctx.fillStyle = "#542b384a";
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
}
// The gait follows distance travelled. Keep the current stride between network packets.
const strides = [{}, {}];
function gait(p, i, t) {
  const g = strides[i];
  const distance = Math.hypot(p.x - g.x, p.z - g.z);
  if (distance > 0.001 && distance < 1) {
    g.phase = ((g.phase || 0) + (distance * Math.PI) / 0.6) % (2 * Math.PI);
    g.until = t + 110;
  }
  g.x = p.x;
  g.z = p.z;
  return t < g.until ? g.phase : null;
}

// Each row contains two full-body poses per person. Anchor them at the soles.
const walkFrames = [
  [
    [201, 336],
    [534, 336],
    [907, 336],
    [1268, 336],
  ],
  [
    [195, 700],
    [537, 700],
    [898, 700],
    [1261, 700],
  ],
  [
    [200, 1058],
    [538, 1058],
    [906, 1058],
    [1268, 1058],
  ],
];
function walkSprite(i, view, phase) {
  const step = phase >= Math.PI ? 1 : 0;
  const [center, sole] = walkFrames[view][i * 2 + step];
  if (view === 2 && step) ctx.scale(-1, 1);
  // Alternate the front arm without reversing the hair part or the leading foot.
  if (view === 0 && step) {
    const slice = (start, end) => {
      ctx.drawImage(
        art.walk,
        center - 126,
        sole - 336 + start,
        252,
        end - start,
        -50,
        -134 + start * 0.4,
        100,
        (end - start) * 0.4,
      );
    };
    slice(0, 165);
    ctx.save();
    ctx.scale(-1, 1);
    slice(165, 265);
    ctx.restore();
    slice(265, 340);
    return;
  }
  ctx.drawImage(
    art.walk,
    center - 126,
    sole - 336,
    252,
    340,
    -50,
    -134,
    100,
    136,
  );
}
function person(p, i, t, scene) {
  if (scene >= 1 && i === 1) return;
  const phase = gait(p, i, t);
  const x = X(p.x);
  const y = Y(p.z);
  shadow(x, y, 20, 4);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.6, 0.6);
  const side = Math.abs(Math.sin(p.a)) > 0.6;
  const view = side ? 1 : Math.cos(p.a) < 0 ? 2 : 0;
  {
    if (side && p.a < 0) ctx.scale(-1, 1);
    const sx = view * 512 + 104,
      sy = i * 512 + 6;
    if (phase === null) {
      ctx.drawImage(art.actors, sx, sy, 304, 486, -42, -137, 84, 137);
    } else {
      walkSprite(i, view, phase);
    }
  }
  ctx.restore();
}
const coworkers = [
  {
    x: 128,
    greeting: "Pagi! Kalau mau ambil hasil cetak, printernya di dekat jendela.",
  },
  {
    x: 641,
    greeting: "Pagi juga! Berkasnya bisa disimpan di lemari sebelah kalender.",
  },
];
// Layer the approved seated sprite behind the shared desk and its laptop.
function seniorStation(paint) {
  ctx.save();
  const visible = new Path2D();
  visible.rect(-320, 0, 640, 496);
  visible.rect(33, 0, 200, 218);
  ctx.clip(visible, "evenodd");
  paint();
  ctx.restore();

  // Reuse the empty teal chair and laptop from the adjacent workspace.
  ctx.drawImage(art.desk, 915, 0, 200, 233, 33, 0, 200, 233);
  ctx.save();
  ctx.translate(130, 11);
  ctx.scale(0.4, 0.4);
  ctx.drawImage(art.senior, 974, 0, 441, 460, -221, 0, 441, 460);
  ctx.drawImage(art.senior, 1054, 460, 267, 114, -141, 460, 267, 114);
  ctx.restore();
  // Foreground laptop.
  ctx.drawImage(art.desk, 1201, 201, 116, 66, 71, 201, 116, 66);
}
// A front-facing notebook for each empty near-side seat.
// The opposite pair and seated characters already include their laptops.
function laptop(x, y, depth) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, depth);
  function box(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }
  box(-52, 4, 104, 73, 6, "#68392459");
  box(-50, 0, 100, 55, 6, "#231b27");
  box(-47, 3, 94, 49, 4, "#555065");
  box(-43, 7, 86, 41, 2, "#aecef5");
  box(-39, 10, 78, 35, 1, "#eef5ff");
  box(-39, 10, 78, 7, 1, "#6989c9");
  box(-35, 20, 17, 22, 1, "#aec9f1");
  for (let k = 0; k < 4; k++)
    box(-13, 21 + k * 6, k === 3 ? 28 : 46, 3, 1, "#9bb7dc");
  box(-52, 52, 104, 22, 4, "#2a2230");
  box(-49, 54, 98, 16, 2, "#968b8c");
  for (let row = 0; row < 2; row++)
    for (let key = 0; key < 10; key++)
      box(-44 + key * 9, 56 + row * 5, 7, 4, 1, "#413749");
  box(-11, 66, 22, 3, 1, "#cbc1bd");
  ctx.restore();
}
// Each block contains two chairs along each long edge.
function workstation(column, lower, occupied) {
  const center = column ? 604 : 164;
  const sourceX = column ? 1130 : 387;
  const sourceY = lower ? 528 : 0;
  const y = lower ? 311 : 151;
  ctx.save();
  ctx.translate(center, y);
  ctx.scale(0.3, 0.3);
  const paint = () =>
    ctx.drawImage(
      art.desk,
      sourceX - 320,
      sourceY,
      640,
      496,
      -320,
      0,
      640,
      496,
    );
  if (column && !lower) seniorStation(paint);
  else if (!lower || occupied) paint();
  else {
    // Mirror the unused left seat into the right bay when its owner leaves.
    for (const direction of [1, -1]) {
      ctx.save();
      ctx.scale(direction, 1);
      ctx.beginPath();
      ctx.rect(-320, 0, 321, 496);
      ctx.clip();
      paint();
      ctx.restore();
    }
  }
  // Occlude the near edge of the keyboards behind the chair backs.
  if (!lower) {
    ctx.beginPath();
    ctx.moveTo(-190, 270);
    ctx.lineTo(190, 270);
    ctx.lineTo(190, 335);
    ctx.bezierCurveTo(180, 298, 84, 298, 67, 335);
    ctx.lineTo(-61, 335);
    ctx.bezierCurveTo(-78, 298, -172, 298, -190, 335);
    ctx.closePath();
    ctx.clip();
  }
  const yFront = lower ? 193 : 271;
  const depth = lower ? 0.8 : 0.62;
  laptop(-121, yFront, depth);
  if (!lower || !occupied) laptop(123, yFront, depth);
  ctx.restore();
}
let previousScene = -1,
  enteredAt = 0;
function draw(s, role, dt) {
  if (!Object.values(art).every((a) => a.naturalWidth)) return;
  const t = performance.now();
  if (s.scene !== previousScene) {
    enteredAt = t;
    previousScene = s.scene;
  }
  const elapsed = t - enteredAt;
  const close = !!s.talk || s.scene === 1 || s.scene >= 3;
  const ratio = Math.max(
    view.height / 720,
    Math.min(view.width / 788, view.height / 512),
  );
  const opening = !!s.talk;
  const scale = close
    ? Math.min(
        view.width / (opening ? 392 : s.scene === 1 ? 486 : 414),
        view.height / 305,
      )
    : ratio;
  const k = 1 - Math.exp(-dt * 6);
  camera.scale += (scale - camera.scale) * k;
  const player = s.people[s.scene === 0 ? 1 : 0];
  const edge = Math.max(0, view.width / (2 * ratio) - 47);
  const focus =
    384 + Math.sign(player.x) * Math.max(0, Math.abs(player.x * 44) - edge);
  camera.x +=
    (view.width / 2 -
      (opening
        ? s.talk.npc
          ? 583
          : 185
        : s.scene === 1
          ? 296
          : s.scene >= 3
            ? 241
            : focus) *
        scale -
      camera.x) *
    k;
  camera.y +=
    ((close ? view.height * 0.365 : view.height * 0.5) -
      (opening ? 225 : close ? 405 : 256) * scale -
      camera.y) *
    k;
  const { layer: floor, margin } = officeFloor();
  camera.scale = Math.max(ratio, camera.scale);
  camera.x = Math.max(
    view.width - (768 + margin) * camera.scale,
    Math.min(camera.x, margin * camera.scale),
  );
  camera.y = Math.min(0, Math.max(view.height - 725 * camera.scale, camera.y));
  ctx.setTransform(
    stage.width / view.width,
    0,
    0,
    stage.height / view.height,
    0,
    0,
  );
  ctx.fillStyle = "#302330";
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.transform(camera.scale, 0, 0, camera.scale, camera.x, camera.y);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(floor, -margin, 0, floor.width / 2, floor.height / 2);
  for (let j = 0; j < 28; j++) {
    ctx.fillStyle =
      "rgba(255,246,184," + (0.4 + 0.36 * Math.sin(t / 610 + j)) + ")";
    ctx.fillRect(
      42 + j * 9 + Math.sin(t / 1400 + j) * 11,
      155 + ((j * 61 + t / 60) % 258),
      2,
      2,
    );
  }
  const people = s.people
    .map((p, i) => ({ p, i }))
    .filter((o) => o.i || s.scene > 0)
    .sort((a, b) => a.p.z - b.p.z);
  function layer(min, max) {
    for (const { p, i } of people)
      if (p.z >= min && p.z < max) {
        const glance =
          i === 0 &&
          s.scene === 1 &&
          (elapsed < 440 || (elapsed > 1270 && elapsed < 1630));
        person(glance ? { ...p, a: Math.PI } : p, i, t, s.scene);
      }
  }
  layer(-10, -0.45);
  workstation(0, false, true);
  workstation(1, false, true);
  layer(-0.45, 4.27);
  workstation(0, true, s.scene >= 1 && Story.atSeat(s.people[1], 1));
  workstation(1, true, false);
  layer(4.27, 10);
  if ((s.scene === 1 && elapsed > 440) || s.scene === 8) {
    const first = s.scene === 1;
    const x = first ? 384 : 242,
      y = (first ? 355 : 360) + Math.sin(t / 340) * 2;
    ctx.fillStyle = first ? "#fff6d7" : "#ff7991";
    ctx.strokeStyle = "#582637";
    ctx.lineWidth = 3;
    ctx.textAlign = "center";
    ctx.font = "bold 23px system-ui";
    ctx.strokeText(first ? "…" : "♥", x, y);
    ctx.fillText(first ? "…" : "♥", x, y);
    ctx.textAlign = "start";
  }
}
