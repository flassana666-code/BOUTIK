/* Page de connexion */
/* Si une session existe déjà, inutile d'afficher le formulaire : l'utilisateur est redirigé. */
if (AUTH.session()) location.replace('index.html');
const $ = (s) => document.querySelector(s);
let registering = false;

/* Affiche ou masque le mot de passe sans changer sa valeur. */
$('#eye').onclick = () => {
  const p = $('#pw'), show = p.type === 'password';
  p.type = show ? 'text' : 'password';
  $('#eye').textContent = show ? 'Masquer' : 'Afficher';
};

/* Bascule entre la connexion et la création d'un compte Vendeur. */
$('#mode').onclick = () => {
  registering = !registering;
  $('#title').textContent = registering ? 'Créer un compte' : 'Connexion';
  $('#sub').textContent = registering
    ? 'Créez un compte pour accéder à la boutique.'
    : 'Entrez vos identifiants pour accéder à la boutique.';
  $('#nameField').hidden = !registering;
  $('#name').required = registering;
  $('#confirmField').hidden = !registering;
  $('#pwConfirm').required = registering;
  $('#pw').autocomplete = registering ? 'new-password' : 'current-password';
  $('#submit').textContent = registering ? 'Créer le compte' : 'Se connecter';
  $('.demo').hidden = registering;
  $('#reset').hidden = registering;
  $('#mode').textContent = registering
    ? 'Déjà un compte ? Se connecter'
    : 'Créer un compte';
  $('#err').textContent = '';
  $('#pw').value = '';
  $('#pwConfirm').value = '';
};

/* Les boutons de démonstration remplissent simplement les deux champs du formulaire. */
document.querySelectorAll('.demo button').forEach((b) => {
  b.onclick = () => {
    $('#email').value = b.dataset.e;
    $('#pw').value = b.dataset.p;
    $('#pw').focus();
  };
});

/* La restauration demande confirmation pour éviter une suppression accidentelle des comptes créés. */
$('#reset').onclick = () => {
  if (!confirm('Restaurer les comptes de démonstration ? Les comptes créés seront supprimés.')) return;
  AUTH.reset();
  $('#err').textContent = 'Comptes restaurés : utilisez un compte de démonstration.';
};

/* À la soumission, l'adresse est normalisée et le mot de passe est vérifié ou enregistré. */
$('#f').onsubmit = async (e) => {
  e.preventDefault();
  const mail = $('#email').value.trim().toLowerCase();
  const password = $('#pw').value;

  if (registering) {
    if (password !== $('#pwConfirm').value) {
      $('#err').textContent = 'Les mots de passe ne correspondent pas.';
      $('#pwConfirm').select();
      return;
    }

    const users = AUTH.users();
    if (users.some((user) => user.email.toLowerCase() === mail)) {
      $('#err').textContent = 'Cette adresse e-mail existe déjà.';
      $('#email').select();
      return;
    }

    const name = $('#name').value.trim().replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
    const user = {
      id: `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 9)}`,
      nom: name,
      email: mail,
      role: 'Vendeur',
      pass: await AUTH.hash(password),
    };

    try {
      const data = JSON.parse(localStorage.getItem('boutik') || 'null') || {};
      data.users = [...users, user];
      localStorage.setItem('boutik', JSON.stringify(data));
      AUTH.login(user);
    } catch {
      $('#err').textContent = 'Impossible d’enregistrer le compte dans le navigateur.';
      return;
    }

    if (!AUTH.session()) {
      $('#err').textContent = 'Compte créé, mais le navigateur bloque la session. Ouvrez le site avec Live Server.';
      return;
    }
    location.replace('index.html');
    return;
  }

  const user = AUTH.users().find((item) => item.email.toLowerCase() === mail);
  if (user && user.pass === await AUTH.hash(password)) {
    AUTH.login(user);
    if (!AUTH.session()) {
      $('#err').textContent = 'Le navigateur bloque le stockage : ouvrez le site avec Live Server.';
      return;
    }
    location.replace('index.html');
  } else {
    $('#err').textContent = 'E-mail ou mot de passe incorrect.';
    $('#pw').select();
  }
};
