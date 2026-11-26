/* Boutik – authentification et rôles (démonstration côté navigateur) */
/* SHA-256 en JavaScript pur : calcule l'empreinte du mot de passe côté navigateur. */
function sha256(msg) {
  const b = [...new TextEncoder().encode(msg)],
    K = [],
    H = [];
  for (let n = 2, c = 0; c < 64; n++) {
    let pr = true;
    for (let d = 2; d * d <= n; d++)
      if (n % d === 0) {
        pr = false;
        break;
      }
    if (pr) {
      if (c < 8) H[c] = Math.floor((n ** 0.5 % 1) * 2 ** 32);
      K[c] = Math.floor((n ** (1 / 3) % 1) * 2 ** 32);
      c++;
    }
  }
  const len = b.length * 8;
  b.push(0x80);
  while (b.length % 64 !== 56) b.push(0);
  for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (len >>> (i * 8)) & 255);
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < b.length; o += 64) {
    const w = [];
    for (let i = 0; i < 16; i++)
      w[i] =
        (b[o + 4 * i] << 24) |
        (b[o + 4 * i + 1] << 16) |
        (b[o + 4 * i + 2] << 8) |
        b[o + 4 * i + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3),
        s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 =
        (h +
          (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) +
          ((e & f) ^ (~e & g)) +
          K[i] +
          w[i]) |
        0;
      const t2 =
        ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) |
        0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = bb;
      bb = a;
      a = (t1 + t2) | 0;
    }
    [a, bb, c, d, e, f, g, h].forEach((v, i) => (H[i] = (H[i] + v) | 0));
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

const AUTH = {
  /* K désigne la clé où l'utilisateur actuellement connecté est conservé. */
  K: "boutik_session",
  /* Trois comptes de démonstration sont fournis avec un mot de passe déjà transformé. */
  defaults: [
    {
      id: "u1",
      nom: "Administrateur",
      email: "admin@boutik.ml",
      role: "Admin",
      pass: "e29668ad22483419add006a0d69591a52fd602c0e012a297ad1d44d4317c11bd",
    },
    {
      id: "u2",
      nom: "Vendeur",
      email: "vendeur@boutik.ml",
      role: "Vendeur",
      pass: "b1851b00fd8e1b629e1a64f1a1897202fe6210e71689d4f64107afc8f6e1c669",
    },
    {
      id: "u3",
      nom: "Magasinier",
      email: "magasinier@boutik.ml",
      role: "Magasinier",
      pass: "d7773d47040e50e4e9cea920d89e6b710415f47fbfc7709de03d30038fa64680",
    },
  ],
  /* modules accessibles par rôle (null = tous) */
  access: {
    Admin: null,
    Vendeur: ["dashboard", "products", "stock", "sales", "payments", "reports"],
    Magasinier: [
      "dashboard",
      "products",
      "stock",
      "moves",
      "purchases",
      "suppliers",
    ],
  },
  async hash(t) {
    return sha256("boutik:" + t);
  },
  /* restaure les trois comptes de démonstration (les autres données sont conservées) */
  reset() {
    /* Ne remet que les utilisateurs aux valeurs initiales ; les autres données locales restent intactes. */
    const d = JSON.parse(localStorage.getItem("boutik") || "null") || {};
    d.users = this.defaults.map((u) => ({ ...u }));
    localStorage.setItem("boutik", JSON.stringify(d));
  },
  users() {
    /* Récupère les utilisateurs sauvegardés et assure un mot de passe aux anciens comptes incomplets. */
    const d = JSON.parse(localStorage.getItem("boutik") || "null");
    return ((d && d.users) || this.defaults).map((u) =>
      u.pass
        ? u
        : {
            ...u,
            pass: (this.defaults.find((x) => x.email === u.email) || {}).pass,
          },
    );
  },
  session() {
    /* session() lit la session de cet onglet ; une donnée invalide équivaut à une déconnexion. */
    try {
      return JSON.parse(sessionStorage.getItem(this.K));
    } catch {
      return null;
    }
  },
  login(u) {
    /* Session minimale : seules des informations non sensibles sont conservées. */
    sessionStorage.setItem(
      this.K,
      JSON.stringify({ id: u.id, nom: u.nom, role: u.role }),
    );
  },
  logout() {
    sessionStorage.removeItem(this.K);
    location.replace("login.html");
  },
  guard() {
    /* Redirige immédiatement hors de l'application si aucune session n'a été créée. */
    if (!this.session()) location.replace("login.html");
  },
  can(role, mod) {
    /* Admin n'a aucune restriction ; les autres rôles ne voient que les modules autorisés. */
    if (!(role in this.access)) return false;
    const a = this.access[role];
    return !a || a.includes(mod);
  },
};
