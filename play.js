const el = (id) => document.getElementById(id);
let s = Story.fresh(),
  role = 0,
  duo = false,
  route = [],
  destination = -1,
  keys = {},
  last = performance.now(),
  old = "",
  msgTimer,
  typing,
  online = false;
const local =
  location.protocol === "file:" || !location.search.includes("room=");
const id = Math.random().toString(36).slice(2);
function notify(t, senior = false) {
  el("toast").classList.toggle("senior", senior);
  clearTimeout(msgTimer);
  el("toast").hidden = false;
  el("toast").textContent = t;
  msgTimer = setTimeout(() => (el("toast").hidden = true), 3000);
}
function send(data) {
  data.revision = s.revision;
  data.scene = s.scene;
  fetch("/action", {
    method: "POST",
    body: JSON.stringify({ id, ...data }),
  }).catch(() => notify("Koneksi terputus"));
}
if (!local) {
  duo = true;
  role = Number(new URLSearchParams(location.search).get("room") === "pio");
  const stream = new EventSource("/stream?role=" + role + "&id=" + id);
  stream.onmessage = (e) => {
    let data = JSON.parse(e.data);
    if (data.error) {
      stream.close();
      notify("Peran ini sedang dimainkan.");
      return;
    }
    s = data.s;
    online = data.online;
  };
  stream.onerror = () => {
    online = false;
  };
}
function command(cmd) {
  let j = Story.near(s, role);
  if (cmd === "use" && s.scene === 2 && j >= 4) notify(Story.memories[j - 4]);
  if (duo) send({ cmd, scene: s.scene });
  else {
    Story.act(s, role, cmd);
    if (s.scene === 0) role = 1;
    if (s.scene >= 1) role = 0;
  }
}
el("helpBtn").onclick = el("mode").onclick = () =>
  (el("help").hidden = !el("help").hidden);
function pathTo(x, z, j = -1) {
  if (!Story.canWalk(s, role)) return;
  let p = s.people[role];
  let grid = (v) => Math.round(v * 4);
  let q = [[grid(p.x), grid(p.z), []]],
    seen = new Set();
  while (q.length) {
    let [a, b, path] = q.shift();
    if (Math.hypot(a / 4 - x, b / 4 - z) < 0.22) {
      route = path;
      destination = j;
      return;
    }
    for (let [u, v] of [
      [a + 1, b],
      [a - 1, b],
      [a, b + 1],
      [a, b - 1],
    ]) {
      let key = u + "," + v;
      if (!seen.has(key) && Story.free(u / 4, v / 4, role)) {
        seen.add(key);
        q.push([u, v, [...path, [u / 4, v / 4]]]);
      }
    }
  }
  notify("Ketuk lantai yang kosong.");
}
function go(j) {
  pathTo(...Story.spots[j].slice(0, 2), j);
}
el("goal").onclick = () => go(Story.goals(s)[0]);
stage.onpointerdown = (e) => {
  const [pointerX, pointerY] = mobile.point(e);
  const x = ((pointerX - camera.x) / camera.scale - 384) / 44;
  const z = ((pointerY - camera.y) / camera.scale - 315) / 29;
  if (!Story.canWalk(s, role)) return;
  if (s.scene === 2 && Math.abs(X(x) - 208) < 61 && Y(z) > 335 && Y(z) < 477)
    return go(0);
  if (s.scene === 0) {
    for (const j of Story.goals(s)) {
      if (
        j >= 7 &&
        Math.abs(X(x) - coworkers[j - 7].x) < 55 &&
        Y(z) > 139 &&
        Y(z) < 264
      )
        return go(j);
      if (
        j < 2 &&
        Math.abs(X(x) - X(Story.spots[j][0])) < 57 &&
        Y(z) > 340 &&
        Y(z) < 474
      )
        return go(j);
    }
  }
  if (s.scene === 2 && Y(z) > 150 && Y(z) < 225) {
    const index = coworkers.findIndex(
      (person) => Math.abs(person.x - X(x)) < 49,
    );
    if (index >= 0) {
      pathTo(index ? 6 : -6, 0, 7 + index);
      return;
    }
  }
  pathTo(x, z);
};
onkeydown = (e) => {
  if (e.target === el("full")) return;
  if (s.scene < 0) {
    if (["Enter", "Space"].includes(e.code) && e.target !== el("introSound")) {
      e.preventDefault();
      if (!e.repeat) openingScene.next();
    }
    return;
  }
  if (e.target === el("introSound")) return;
  keys[e.code] = 1;
  if (e.repeat) return;
  if (e.code === "KeyE" && Story.canWalk(s, role)) command("use");
  if (["Space", "Enter"].includes(e.code)) {
    e.preventDefault();
    const answers = el("actions").querySelectorAll("button");
    if (answers.length === 1) answers[0].click();
    else if (answers.length > 1 && e.target.closest("#actions"))
      e.target.click();
  }
};
onkeyup = (e) => (keys[e.code] = 0);
onblur = () => (keys = {});
function place(node, x, y) {
  node.style.left = camera.x + x * camera.scale + "px";
  node.style.top = camera.y + y * camera.scale + "px";
}
function option(text, cmd) {
  let b = document.createElement("button");
  b.textContent = text;
  b.onclick = () => {
    typing?.();
    typing = null;
    command(cmd);
  };
  el("actions").append(b);
}
function updateUI() {
  let n = s.scene,
    play = n === 2 || (n === 0 && !s.talk),
    waiting = duo && !online;
  const active = Story.canWalk(s, role);
  let key = [
    role,
    n,

    s.found.length,

    s.revision,
    waiting,
    s.ready[role],
    s.choice,
  ].join("/");
  if (key !== old) {
    old = key;
    el("panel").className = "";
    el("mode").textContent = duo
      ? Story.names[role] + " • " + (online ? "2/2" : "1/2")
      : Story.names[role];
    el("panel").hidden = play && !waiting;
    el("quest").hidden = !play || waiting;

    el("goal").disabled = !active;
    el("actions").replaceChildren();
    el("markers").replaceChildren();
    typing?.();
    typing = null;
    if (waiting) {
      el("speaker").textContent = "Rus & Pio";
      el("words").textContent = "Menunggu koneksi kedua pemain…";
    } else if (play && n === 0) {
      const goals = Story.goals(s);
      el("goal").textContent =
        s.met.length === 2
          ? active
            ? "Pio · Duduk di meja kiri  ★"
            : "Pio menuju mejanya"
          : (active ? "Pio · Kenalan dengan " : "Menunggu Pio menyapa ") +
            goals.map((j) => Story.spots[j][2]).join(" & ") +
            "  " +
            s.met.length +
            "/2";
      for (const j of goals) {
        const button = document.createElement("button");
        button.textContent = j >= 7 ? "★ " + Story.spots[j][2] : "★";
        button.dataset.j = j;
        button.disabled = !active;
        button.title =
          j >= 7
            ? "Sapa " + Story.spots[j][2]
            : "Duduk di " + Story.spots[j][2];
        button.onclick = () => go(j);
        el("markers").append(button);
      }
    } else if (play) {
      el("goal").textContent = active
        ? "★ Rus · Hampiri Pio"
        : "Rus sedang menghampiri Pio";
      for (const j of [0, 4, 5, 6]) {
        if (s.found.includes(j)) continue;
        let b = document.createElement("button");
        b.textContent = j >= 4 ? "♥" : "★";
        b.dataset.j = j;
        b.disabled = !active;
        b.title = Story.spots[j][2];
        b.onclick = () => go(j);
        el("markers").append(b);
      }
    } else {
      let [speaker, line] = s.talk ? Story.conversation(s) : Story.lines[n];
      if (n >= 4 && n <= 7) line = Story.chats[s.choice][n - 4];
      if (n === 3 && duo && role === 1) {
        speaker = "Pio · dalam hati";
        line = "Eh, ada yang menghampiri mejaku…";
      }
      el("speaker").textContent = speaker;
      el("panel").className = speaker.startsWith("Pio")
        ? "portrait girl"
        : speaker.startsWith("Rus")
          ? "portrait"
          : "";
      if (s.ready[role]) el("words").textContent = line;
      else typing = voice.type(el("words"), line, speaker, 24);
      if (Story.choices(s)) {
        if (role === 1) {
          Story.choices(s).forEach(([label], index) =>
            option(label, index === 0 ? "a" : "b"),
          );
        } else el("actions").textContent = "Pio sedang memilih jawaban…";
      } else if (n === 3) {
        if (role === 0) {
          option("Kenalkan diri", "a");
          option("Tanya hari pertama", "b");
        } else el("actions").textContent = "Rus sedang memilih sapaan…";
      } else {
        if (s.ready[role]) el("actions").textContent = "Menunggu pasangan…";
        else option(n === 8 ? "Main lagi ↻" : "Lanjut  ▼", "next");
      }
    }
  }
  s.people.forEach((p, i) => {
    let label = el(i ? "pio" : "rus");
    label.hidden =
      !play || waiting || (n === 0 && i === 0) || (n === 2 && i === 1);
    place(label, X(p.x), Y(p.z) - (Story.atSeat(p, i) ? 81 : 86));
  });
  for (let b of el("markers").children) {
    let j = +b.dataset.j,
      [x, z] = Story.spots[j];
    place(
      b,
      ...[
        [208, 356],
        [166, 382],
        [277, 110],
        [515, 108],
        [380, 78],
        [114, 103],
        [734, 95],
        [128, 129],
        [641, 129],
      ][j],
    );
  }
}
let sent = 0;
function frame(t) {
  let dt = Math.min(0.16, (t - last) / 1000);
  last = t;

  const walking =
    Story.canWalk(s, role) && (!duo || online) && el("help").hidden;
  mobile.sync(walking);
  if (walking) {
    let p = s.people[role];
    let dx =
      (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0);
    let dz =
      (keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0);
    if (mobile.dx || mobile.dz) {
      dx = mobile.dx;
      dz = mobile.dz;
    }
    if (dx || dz) {
      route = [];
      destination = -1;
    }
    if (route.length) {
      dx = route[0][0] - p.x;
      dz = route[0][1] - p.z;
      if (Math.hypot(dx, dz) < 0.066) route.shift();
    }
    if (dx || dz) {
      if (duo) {
        if (t - sent > 45) {
          send({ dx, dz });
          sent = t;
        }
      } else Story.move(p, dx, dz, dt * 2.4, role);
    }
    if (!route.length && destination >= 0) {
      if (s.scene === 2 && destination >= 7)
        notify(coworkers[destination - 7].greeting, destination === 8);
      else if (Story.near(s, role) === destination) command("use");
      destination = -1;
    }
  } else {
    route = [];
    destination = -1;
  }
  openingScene.update();
  if (s.scene < 0) {
    requestAnimationFrame(frame);
    return;
  }
  draw(s, role, dt);
  updateUI();
  requestAnimationFrame(frame);
}
frame(performance.now());
