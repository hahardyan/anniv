const Story = (() => {
  const names = ["Rus", "Pio"];
  // Logical coordinates shared by rendering, pathfinding and multiplayer.
  const seats = [
    [6, 4.5],
    [-4, 4.5],
  ];
  const atSeat = (p, i) =>
    Math.hypot(p.x - seats[i][0], p.z - seats[i][1]) < 0.16;
  const spots = [
    [-2.5, 4.5, "Hampiri Pio"],
    [...seats[1], "Meja Pio"],
    [-2.5, -3.6, "Printer"],
    [3, -3.6, "Arsip"],
    [0, -4, "Kalender"],
    [-5.45, -3.8, "Jendela"],
    [7, -3.75, "Pantry"],
    [-5.75, 0, "Angel"],
    [5.75, 0, "Demon"],
  ];
  // Each choice points to a named line. Shared replies join up before the mission ends.
  const meetings = [
    {
      start: ["Pio", "Pagi! Aku boleh kenalan?", "ask"],
      ask: [
        "Angel",
        "Pagi, aku Angel. Kamu yang baru masuk hari ini, ya? Gimana rasanya?",
        [
          ["Masih deg-degan", "nervous"],
          ["Senang bisa ke sini", "happy"],
        ],
      ],
      nervous: [
        "Pio",
        "Iya, aku Pio. Masih deg-degan. Tadi di depan pintu sampai latihan nyapa dulu.",
        "warm",
      ],
      warm: [
        "Angel",
        "Aku juga dulu begitu! Kalau bingung, panggil aku aja, Pio.",
      ],
      happy: [
        "Pio",
        "Aku Pio. Senang banget akhirnya bisa ketemu langsung!",
        "invite",
      ],
      invite: [
        "Angel",
        "Sama! Biasanya cuma lihat nama di grup. Nanti istirahat bareng, yuk.",
      ],
    },
    {
      start: [
        "Pio",
        "Selamat pagi, Pak. Saya Pio, hari ini baru mulai masuk.",
        "welcome",
      ],
      welcome: [
        "Demon",
        "Pagi, Pio. Saya Demon. Selamat bergabung! Di ruangan ini ada Tim Program dan Tim Data.",
        "difference",
      ],
      difference: ["Pio", "Kalau boleh tahu, bedanya apa, Pak?", "program"],
      program: [
        "Demon",
        "Misalnya kita mau mengadakan pelatihan guru. Tim Program menyusun materi, mengatur jadwal, dan menyiapkan kegiatannya.",
        "data",
      ],
      data: [
        "Demon",
        "Tim Data mengolah data guru, mengecek daftar peserta, lalu merekap hasil pelatihan.",
        "ask",
      ],
      ask: [
        "Demon",
        "Kedua tim sering kerja bareng. Ada lagi yang mau kamu tanyakan, Pio?",
        [
          ["Meja saya di mana?", "seat"],
          ["Kok masih sepi, Pak?", "quiet"],
        ],
      ],
      quiet: [
        "Pio",
        "Kok masih sepi, Pak? Apa saya datang terlalu pagi?",
        "schedule",
      ],
      schedule: [
        "Demon",
        "Jamnya sudah pas, kok. Selama pandemi, kami masuk bergantian. Nanti masih ada yang datang.",
        [["Kalau saya duduk di mana, Pak?", "seat"]],
      ],
      seat: ["Pio", "Saya duduk di mana, Pak?", "directions"],
      directions: [
        "Demon",
        "Dari pintu masuk, lihat meja pertama di sebelah kiri. Kursimu yang di kanan, dekat lorong tengah. Laptopnya sudah siap.",
        "thanks",
      ],
      thanks: ["Pio", "Oh, yang dekat lorong itu, ya. Terima kasih, Pak!"],
    },
  ];
  function conversation(s) {
    return meetings[s.talk.npc][s.talk.node];
  }
  function choices(s) {
    if (!s.talk) return null;
    const next = conversation(s)[2];
    return Array.isArray(next) ? next : null;
  }
  // After Pio sits down, Rus glances over, walks over and chooses a greeting.
  const lines = [
    null,
    ["Rus · dalam hati", "Eh… kayaknya ada pegawai baru. Siapa, ya?"],
    null,
    ["Rus · dalam hati", "Hmm… mulai dari mana, ya?"],
    ["Rus", ""],
    ["Pio", ""],
    ["Rus", ""],
    ["Pio", ""],
    [
      "Februari 2021",
      "Pagi itu, kami baru tahu nama masing-masing. Belum ada yang tahu bakal seperti apa cerita kami nanti.",
    ],
  ];
  const chats = [
    [
      "Pagi! Aku Rus. Meja aku di seberang sana.",
      "Pagi, aku Pio. Hari ini hari pertamaku di sini.",
      "Oh, pantes baru ketemu. Kalau butuh apa-apa, panggil aja, ya.",
      "Siap. Makasih, Rus!",
    ],
    [
      "Pagi! Kamu baru masuk hari ini, ya?",
      "Iya. Kelihatan banget, ya? Hehe… Aku Pio.",
      "Aku Rus. Tadi pas masuk aku mikir, kok ada yang belum pernah kulihat?",
      "Sekarang udah kenal, kan? Pagi, Rus!",
    ],
  ];
  const memories = [
    "Februari 2021. Di antara jadwal masuk yang bergantian, hari ini kita sama-sama di kantor.",
    "Dari jendela ini, dua meja kita terlihat bersebelahan di pantulan kaca.",
    "Ada dua cangkir kosong. Suatu hari nanti, aku ingin hafal minuman kesukaanmu.",
  ];
  function fresh() {
    return {
      scene: -5,
      talk: null,
      answers: [null, null],
      met: [],
      revision: 0,
      ready: [false, false],
      choice: 0,
      found: [],

      people: [
        { x: 0, z: 4.75, a: Math.PI },
        { x: 0, z: 4.75, a: Math.PI },
      ],
    };
  }
  function free(x, z, i = 1) {
    if (i === 0 && Math.hypot(x - seats[1][0], z - seats[1][1]) < 1.15)
      return false;
    if (Math.abs(x) > 9.5 || z > 4.95 || z < -4.12) return false;
    const inColumn = Math.abs(Math.abs(x) - 5) < 2.32;
    if (inColumn && ((z > -3.26 && z < -0.45) || (z > 0.62 && z < 4.27)))
      return false;
    return true;
  }
  function move(p, dx, dz, speed, i = 1) {
    let d = Math.hypot(dx, dz);
    if (d < 0.01) return;
    let f = Math.min(1, speed / d);
    if (free(p.x + dx * f, p.z, i)) p.x += dx * f;
    if (free(p.x, p.z + dz * f, i)) p.z += dz * f;
    p.a = Math.atan2(dx, dz);
  }
  function canWalk(s, i) {
    return (
      !s.talk && ((s.scene === 0 && i === 1) || (s.scene === 2 && i === 0))
    );
  }
  function goals(s) {
    if (s.scene === 2) return [0];
    return s.met.length === 2
      ? [1]
      : [7, 8].filter((j) => !s.met.includes(j - 7));
  }
  function near(s, i) {
    if (!canWalk(s, i)) return;
    const p = s.people[i];
    const targets = s.scene === 2 ? [0, 4, 5, 6] : goals(s);
    return targets.find(
      (j) =>
        Math.hypot(p.x - spots[j][0], p.z - spots[j][1]) <
        (j >= 4 && j <= 6 ? 1.14 : 0.85),
    );
  }
  function act(s, i, cmd, duo = false) {
    let p = s.people[i];
    if (s.scene === 0) {
      if (s.talk) {
        const { npc } = s.talk;
        const options = choices(s);
        let next = conversation(s)[2];
        if (options) {
          const index = ["a", "b"].indexOf(cmd);
          if (i !== 1 || !options[index]) return;
          if (options.length > 1) s.answers[npc] = index;
          next = options[index][1];
        } else {
          if (cmd !== "next") return;
          if (duo) {
            s.ready[i] = true;
            if (!s.ready.every(Boolean)) return;
          }
        }
        s.ready = [false, false];
        s.revision++;
        if (!next) {
          s.met.push(npc);
          s.talk = null;
        } else s.talk.node = next;
        return;
      }
      if (cmd !== "use") return;
      const j = near(s, i);
      if (j === undefined) return;
      s.revision++;
      if (j >= 7) {
        Object.assign(p, { x: spots[j][0], z: 0, a: Math.PI });
        s.talk = { npc: j - 7, node: "start" };
      } else {
        Object.assign(p, { x: seats[i][0], z: seats[i][1], a: Math.PI });
        s.people[0].a = -Math.PI / 2;
        s.scene++;
      }
      return;
    }
    if (s.scene === 2) {
      const j = near(s, i);
      if (cmd !== "use" || j === undefined) return;
      if (j >= 4) {
        if (!s.found.includes(j)) s.found.push(j);
        return;
      }
      Object.assign(p, { x: spots[0][0], z: spots[0][1], a: -Math.PI / 2 });
      s.scene = 3;
      s.revision++;
      return;
    }
    if (s.scene === 3) {
      if (i !== 0) return;
      if (!["a", "b"].includes(cmd)) return;
      s.choice = cmd === "b" ? 1 : 0;
    } else if (cmd !== "next") return;
    if (duo && s.scene !== 3) {
      s.ready[i] = true;
      if (!s.ready.every(Boolean)) return;
    }
    s.ready = [false, false];
    if (s.scene === 8) Object.assign(s, fresh());
    else s.scene++;
  }
  return {
    atSeat,
    names,
    spots,
    lines,
    chats,

    memories,
    fresh,
    near,
    move,

    canWalk,
    goals,
    choices,
    conversation,
    act,
    free,
  };
})();
if (typeof module !== "undefined") module.exports = Story;
