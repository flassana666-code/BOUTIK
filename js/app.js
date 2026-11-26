/* Boutik – gestion de boutique (HTML/CSS/JS, données dans le localStorage) */

/* Sélecteurs raccourcis : $ trouve un élément, fmt formate les montants en FCFA. */
const $ = s => document.querySelector(s);
const fmt = n => Number(n || 0).toLocaleString('fr-FR') + ' FCFA';
/* uid crée un identifiant court unique ; day produit une date ISO locale reculée de N jours. */
const uid = () => Math.random().toString(36).slice(2, 9);
const day = (back = 0) => { const x = new Date(); x.setDate(x.getDate() - back); return x.toISOString().slice(0, 10); };
/* sum additionne une propriété numérique dans une liste, par exemple les montants des ventes. */
const sum = (a, f) => a.reduce((s, x) => s + (+x[f] || 0), 0);

/* ---------- Données ---------- */
function seed() {
  /* Jeux de données initiaux utilisés seulement lorsqu'aucune sauvegarde n'existe encore. */
  const products = [
    { id: 'p1', nom: 'Riz parfumé 25 kg', categorie: 'Alimentation', prix: 16500, stock: 40, seuil: 10 },
    { id: 'p2', nom: 'Huile végétale 5 L', categorie: 'Alimentation', prix: 7500, stock: 6, seuil: 8 },
    { id: 'p3', nom: 'Savon de Marseille', categorie: 'Hygiène', prix: 500, stock: 120, seuil: 30 },
    { id: 'p4', nom: 'Sucre 1 kg', categorie: 'Alimentation', prix: 750, stock: 60, seuil: 20 }];
  const price = id => products.find(p => p.id === id).prix;
  return {
    products,
    suppliers: [{ id: 'f1', nom: 'Grand Marché Distribution', tel: '+223 70 00 00 00', adresse: 'Bamako' }],
    users: AUTH.defaults.map(u => ({ ...u })),
    sales: [[0, 'p1', 2, 'Espèces'], [1, 'p3', 20, 'Orange Money'], [2, 'p4', 10, 'Espèces'], [4, 'p2', 3, 'Moov Money']]
      .map(([n, p, q, m], i) => ({ id: 's' + i, date: day(n), product: p, qte: q, mode: m, total: q * price(p) })),
    purchases: [], expenses: [{ id: 'e1', date: day(1), libelle: 'Loyer de la boutique', categorie: 'Loyer', montant: 50000 }], moves: [],
    settings: { shopName: 'Boutik' }
  };
}
/* La sauvegarde locale a priorité sur les données initiales ; save les rend persistantes. */
let db = Object.assign(seed(), JSON.parse(localStorage.getItem('boutik') || 'null') || {});
const save = () => localStorage.setItem('boutik', JSON.stringify(db));
db.users = AUTH.users();
db.settings = Object.assign({ shopName: 'Boutik' }, db.settings || {});
save();
const ME = AUTH.session() || {};
/* P retrouve un produit ; nameOf affiche le nom associé à un identifiant ou « — ». */
const P = id => db.products.find(p => p.id === id);
const nameOf = (k, id) => (db[k].find(x => x.id === id) || {}).nom || '—';
/* move centralise toute modification de stock afin d'écrire aussi son historique. */
function move(pid, type, qte, motif) {
  P(pid).stock += type === 'Entrée' ? qte : -qte;
  db.moves.unshift({ id: uid(), date: day(), product: pid, type, qte, motif });
}

/* ---------- Modules : f = [champ, libellé, type, format, calculé] ---------- */
const M = {
  products: { n: ['Nouveau produit', 'Modifier le produit'], f: [['nom', 'Nom', 's'], ['categorie', 'Catégorie', 's'], ['prix', 'Prix de vente (FCFA)', 'n', 'm'], ['stock', 'Stock', 'n'], ['seuil', 'Seuil d’alerte', 'n']],
    after: r => r.stock > 0 && db.moves.unshift({ id: uid(), date: day(), product: r.id, type: 'Entrée', qte: r.stock, motif: 'Stock initial' }) },
  sales: { n: ['Nouvelle vente', ''], lock: 1, f: [['date', 'Date', 'd'], ['product', 'Produit', 'r:products'], ['qte', 'Quantité', 'n'], ['mode', 'Paiement', 'o:Espèces|Orange Money|Moov Money|Carte'], ['total', 'Total', 'n', 'm', 1]],
    ok: r => { const p = P(r.product); if (r.qte > p.stock) return `Stock insuffisant : ${p.stock} disponible(s)`; r.total = p.prix * r.qte; },
    after: r => move(r.product, 'Sortie', r.qte, 'Vente'), undo: r => move(r.product, 'Entrée', r.qte, 'Annulation de vente') },
  purchases: { n: ['Nouvel achat', ''], lock: 1, f: [['date', 'Date', 'd'], ['supplier', 'Fournisseur', 'r:suppliers'], ['product', 'Produit', 'r:products'], ['qte', 'Quantité', 'n'], ['cout', 'Coût unitaire (FCFA)', 'n', 'm'], ['total', 'Total', 'n', 'm', 1]],
    ok: r => { r.total = r.qte * r.cout; },
    after: r => move(r.product, 'Entrée', r.qte, 'Achat'), undo: r => move(r.product, 'Sortie', Math.min(r.qte, P(r.product).stock), 'Annulation d’achat') },
  suppliers: { n: ['Nouveau fournisseur', 'Modifier le fournisseur'], f: [['nom', 'Nom', 's'], ['tel', 'Téléphone', 's'], ['adresse', 'Adresse', 's']] },
  expenses: { n: ['Nouvelle dépense', 'Modifier la dépense'], f: [['date', 'Date', 'd'], ['libelle', 'Libellé', 's'], ['categorie', 'Catégorie', 'o:Loyer|Salaires|Transport|Électricité|Autre'], ['montant', 'Montant (FCFA)', 'n', 'm']] },
  users: { n: ['Nouvel utilisateur', 'Modifier l’utilisateur'], f: [['nom', 'Nom', 's'], ['email', 'E-mail', 's'], ['role', 'Rôle', 'o:Admin|Vendeur|Magasinier'], ['pass', 'Mot de passe', 'p']],
    ok: r => db.users.some(u => u.email.toLowerCase() === r.email.toLowerCase() && u.id !== r.id) ? 'Cette adresse e-mail existe déjà'
      : (r.role !== 'Admin' && !db.users.some(u => u.role === 'Admin' && u.id !== r.id)) ? 'Il doit rester au moins un administrateur' : null }
};
/* nav définit les écrans disponibles ; cur est l'écran affiché, q est le texte de recherche. */
const nav = [['dashboard', 'Tableau de bord'], ['products', 'Produits'], ['stock', 'Stock'], ['moves', 'Mouvements de stock'], ['sales', 'Ventes'], ['payments', 'Paiements'], ['reports', 'Rapports de vente'], ['purchases', 'Achats'], ['suppliers', 'Fournisseurs'], ['expenses', 'Dépenses'], ['users', 'Utilisateurs'], ['settings', 'Paramètres']];
let cur = 'dashboard', q = '', reportFrom = day(29), reportTo = day();

/* ---------- Vues ---------- */
/* T construit les tableaux HTML communs ; hit filtre les lignes selon la recherche. */
const T = (heads, rows) => rows ? `<div class="card scroll"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`
  : '<div class="card"><p class="empty">Rien à afficher pour le moment.</p></div>';
const hit = r => JSON.stringify(r).toLowerCase().includes(q);
const meter = p => `<span class="meter ${p.stock <= p.seuil ? 'low' : ''}"><i style="width:${Math.min(100, p.stock / (p.seuil * 3 || 1) * 100)}%"></i></span>`;

function cell(f, r) {
  const [k, , t, x] = f;
  if (t[0] === 'r') return nameOf(t.slice(2), r[k]);
  return x === 'm' ? fmt(r[k]) : (r[k] ?? '');
}
function tbl(k) {
  const m = M[k], cols = m.f.filter(f => f[2] !== 'p'), rows = db[k].filter(hit).reverse().map(r =>
    `<tr>${cols.map(f => `<td>${cell(f, r)}${k === 'products' && f[0] === 'stock' ? meter(r) : ''}</td>`).join('')}
    <td class="act">${m.lock ? '' : `<button data-e="${r.id}">Modifier</button>`}<button class="del" data-d="${r.id}">Supprimer</button></td></tr>`).join('');
  return T([...cols.map(f => f[1]), ''], rows);
}
const stockV = () => T(['Produit', 'Catégorie', 'En stock', 'Seuil', ''], db.products.filter(hit).map(p =>
  `<tr><td>${p.nom}</td><td>${p.categorie}</td><td>${p.stock}${meter(p)}</td><td>${p.seuil}</td><td class="act"><button data-a="${p.id}">Ajuster</button></td></tr>`).join(''));
const movesV = () => T(['Date', 'Produit', 'Type', 'Quantité', 'Motif'], db.moves.filter(hit).map(m =>
  `<tr><td>${m.date}</td><td>${nameOf('products', m.product)}</td><td><span class="tag ${m.type === 'Sortie' ? 'out' : ''}">${m.type}</span></td><td>${m.qte}</td><td>${m.motif}</td></tr>`).join(''));
function payV() {
  const modes = ['Espèces', 'Orange Money', 'Moov Money', 'Carte'];
  return `<div class="chips">${modes.map(o => `<div>${o}<b>${fmt(sum(db.sales.filter(s => s.mode === o), 'total'))}</b></div>`).join('')}</div>` +
    T(['Date', 'Produit', 'Mode de paiement', 'Montant'], db.sales.filter(hit).slice().reverse().map(s =>
      `<tr><td>${s.date}</td><td>${nameOf('products', s.product)}</td><td>${s.mode}</td><td>${fmt(s.total)}</td></tr>`).join(''));
}
function reportV() {
  const filter = `<form id="reportFilter" class="report-filters card">
    <label>Du <input type="date" name="from" value="${reportFrom}" required></label>
    <label>Au <input type="date" name="to" value="${reportTo}" required></label>
    <button class="btn">Afficher le rapport</button>
  </form>`;
  if (reportFrom > reportTo) {
    return filter + '<div class="card"><p class="empty">La date de début doit précéder la date de fin.</p></div>';
  }
  const rows = db.sales
    .filter(s => s.date >= reportFrom && s.date <= reportTo && hit(s))
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));
  const total = sum(rows, 'total');
  const avg = rows.length ? total / rows.length : 0;
  const kp = (label, value) => `<div class="kpi"><span>${label}</span><b>${value}</b></div>`;
  const methods = ['Espèces', 'Orange Money', 'Moov Money', 'Carte'];
  return filter +
    `<div class="kpis">${kp('Chiffre d’affaires', fmt(total))}${kp('Nombre de ventes', rows.length)}${kp('Panier moyen', fmt(avg))}</div>` +
    `<h3>Ventes par mode de paiement</h3><div class="chips">${methods.map(mode =>
      `<div>${mode}<b>${fmt(sum(rows.filter(s => s.mode === mode), 'total'))}</b></div>`).join('')}</div>` +
    '<h3>Détail des ventes</h3>' +
    T(['Date', 'Produit', 'Quantité', 'Paiement', 'Montant'],
      rows.map(s => `<tr><td>${s.date}</td><td>${nameOf('products', s.product)}</td><td>${s.qte}</td><td>${s.mode}</td><td>${fmt(s.total)}</td></tr>`).join(''));
}
function settingsV() {
  return `<div class="card settings-card">
    <h2>Paramètres de la boutique</h2>
    <p>Personnalisez le nom affiché dans l’application.</p>
    <form id="settingsForm">
      <label for="shopName">Nom de la boutique</label>
      <input id="shopName" name="shopName" type="text" maxlength="80" required>
      <button class="btn">Enregistrer</button>
    </form>
    <p class="muted">Devise utilisée : FCFA</p>
  </div>`;
}
function dash() {
  /* Les indicateurs résument soldes, ventes, sorties financières et stocks faibles. */
  const vt = sum(db.sales, 'total'), vj = sum(db.sales.filter(s => s.date === day()), 'total');
  const out = sum(db.purchases, 'total') + sum(db.expenses, 'montant'), low = db.products.filter(p => p.stock <= p.seuil);
  const days = [...Array(7)].map((_, i) => { const d = day(6 - i); return [d.slice(5), sum(db.sales.filter(s => s.date === d), 'total')]; });
  const mx = Math.max(...days.map(d => d[1]), 1);
  const kp = (l, v, neg) => `<div class="kpi ${neg ? 'neg' : ''}"><span>${l}</span><b>${v}</b></div>`;
  return `<div class="kpis">${kp('Solde (ventes − achats − dépenses)', fmt(vt - out), vt - out < 0)}${kp('Ventes du jour', fmt(vj))}${kp('Ventes totales', fmt(vt))}${kp('Achats et dépenses', fmt(out))}</div>
  <div class="grid2"><div class="card"><h3>Ventes des 7 derniers jours</h3><div class="bars">${days.map(([l, v]) => `<div><i style="height:${v / mx * 100}%" title="${fmt(v)}"></i><span>${l}</span></div>`).join('')}</div></div>
  <div class="card"><h3>Stock à réapprovisionner</h3>${low.length ? low.map(p => `<p class="lw"><b>${p.nom}</b><span>${p.stock} / seuil ${p.seuil}</span></p>`).join('') : '<p class="empty">Tous les stocks sont suffisants.</p>'}</div></div>`;
}
function render() {
  /* Chaque rendu rafraîchit l'utilisateur, le menu autorisé et le contenu de la page active. */
  $('#me').innerHTML = `<b>${ME.nom || ''}</b><small>${ME.role || ''}</small><button id="out">Se déconnecter</button>`;
  $('#menu').innerHTML = nav.filter(n => AUTH.can(ME.role, n[0])).map(([k, l]) => `<a href="#${k}" class="${k === cur ? 'on' : ''}">${l}</a>`).join('');
  $('#title').textContent = nav.find(n => n[0] === cur)[1];
  $('#add').hidden = !M[cur];
  $('#add').textContent = M[cur] ? M[cur].n[0] : '';
  $('.brand b').textContent = db.settings.shopName;
  $('#view').innerHTML = { dashboard: dash, stock: stockV, moves: movesV, payments: payV, reports: reportV, settings: settingsV }[cur]?.() ?? tbl(cur);
  if (cur === 'settings') $('#shopName').value = db.settings.shopName;
}

/* ---------- Formulaire ---------- */
function inp(n, t, v = '') {
  /* inp choisit le contrôle HTML adapté au type déclaré dans la configuration du module. */
  if (t === 'p') return `<input name="${n}" type="password" autocomplete="new-password" minlength="6" ${v ? 'placeholder="Laisser vide pour conserver"' : 'required'}>`;
  if (t[0] === 'r') return `<select name="${n}" required><option value="">Choisir</option>${db[t.slice(2)].map(o => `<option value="${o.id}" ${o.id === v ? 'selected' : ''}>${o.nom}</option>`).join('')}</select>`;
  if (t[0] === 'o') return `<select name="${n}">${t.slice(2).split('|').map(o => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  return `<input name="${n}" required value="${v}" type="${t === 'n' ? 'number' : t === 'd' ? 'date' : 'text'}" ${t === 'n' ? 'min="0" step="any"' : ''}>`;
}
function form(k, id) {
  /* form prépare une création ou une modification à partir de la structure M[k]. */
  const m = M[k], old = id && db[k].find(x => x.id === id), r = old || { date: day() };
  $('#frm').innerHTML = `<h2>${m.n[id ? 1 : 0]}</h2>` + m.f.filter(f => !f[4]).map(([n, l, t]) => `<label>${l}${inp(n, t, r[n])}</label>`).join('') +
    '<div class="row"><button type="button" class="ghost" id="no">Annuler</button><button class="btn">Enregistrer</button></div>';
  $('#no').onclick = () => $('#dlg').close();
  $('#frm').onsubmit = async ev => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    /* Conversion numérique, chiffrement du mot de passe et échappement contre l'injection HTML. */
    m.f.forEach(([n, , t]) => { if (t === 'n' && !(n in d) === false) d[n] = +d[n]; });
    if ('pass' in d) { if (d.pass) d.pass = await AUTH.hash(d.pass); else delete d.pass; }
    for (const f in d) if (typeof d[f] === 'string' && f !== 'pass') d[f] = d[f].replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const rec = { ...(old || { id: uid() }), ...d }, err = m.ok && m.ok(rec);
    if (err) return toast(err, 1);
    if (old) Object.assign(old, rec); else { db[k].push(rec); m.after && m.after(rec); }
    save(); $('#dlg').close(); render(); toast('Enregistré');
  };
  $('#dlg').showModal();
}
function toast(msg, err) {
  /* toast affiche temporairement une confirmation ou une erreur. */
  const t = $('#toast'); t.textContent = msg; t.className = 'show' + (err ? ' err' : '');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 2600);
}

/* ---------- Événements ---------- */
document.addEventListener('click', e => {
  /* Un seul gestionnaire traite les boutons dynamiques : modifier, supprimer, ajuster, etc. */
  const b = e.target, k = cur;
  if (b.dataset.e) form(k, b.dataset.e);
  if (b.dataset.d && confirm('Supprimer cet élément ?')) {
    const r = db[k].find(x => x.id === b.dataset.d);
    if (k === 'users') {
      if (r.id === ME.id) return toast('Vous ne pouvez pas supprimer votre propre compte', 1);
      if (r.role === 'Admin' && db.users.filter(u => u.role === 'Admin').length < 2) return toast('Il doit rester au moins un administrateur', 1);
    }
    M[k].undo && M[k].undo(r); db[k] = db[k].filter(x => x !== r); save(); render(); toast('Supprimé');
  }
  if (b.dataset.a) {
    const n = parseFloat(prompt('Quantité à ajouter (négative pour retirer) :'));
    if (n) { if (n < 0 && -n > P(b.dataset.a).stock) return toast('Stock insuffisant', 1); move(b.dataset.a, n > 0 ? 'Entrée' : 'Sortie', Math.abs(n), 'Ajustement'); save(); render(); }
  }
  if (b.id === 'out') AUTH.logout();
  if (b.id === 'add') form(k);
  if (b.id === 'burger') document.body.classList.toggle('open');
  if (b.closest('nav')) document.body.classList.remove('open');
});
document.addEventListener('submit', e => {
  if (e.target.id === 'reportFilter') {
    e.preventDefault();
    const data = new FormData(e.target);
    reportFrom = data.get('from');
    reportTo = data.get('to');
    render();
  }
  if (e.target.id === 'settingsForm') {
    e.preventDefault();
    const shopName = $('#shopName').value.trim();
    if (!shopName) return toast('Indiquez le nom de la boutique.', 1);
    db.settings.shopName = shopName;
    save();
    render();
    toast('Paramètres enregistrés');
  }
});
$('#q').oninput = e => { q = e.target.value.toLowerCase(); render(); $('#q').focus(); };
/* go lit le fragment d'URL, vérifie l'autorisation du rôle puis affiche la vue correspondante. */
const go = () => { const h = location.hash.slice(1); cur = nav.some(n => n[0] === h && AUTH.can(ME.role, n[0])) ? h : 'dashboard'; q = ''; $('#q').value = ''; render(); };
addEventListener('hashchange', go); go();
