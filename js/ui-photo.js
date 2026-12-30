/* Interface, import d’un meuble ou d’un plan d’après une image, avec Claude */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, E = S3D.Editor, V = S3D.View3D, UI = S3D.UI, el = U.el;
  const { $, lire, garder, ligne } = UI.base;

  // La page envoie la photo à api.anthropic.com avec la clé de l'utilisateur, qui ne sert qu'à cet appel.
  // Pas de SDK : index.html s'ouvre en double-clic, sans compilation.
  const AI_KEY = 'simu3d.cleClaude', AI_MODEL = 'simu3d.modeleClaude';
  // prix en dollars par million de tokens (entrée, sortie) ; avant : le modèle remplacé, pour un choix gardé sous son nom
  const AI_MODELS = [
    { id: 'claude-opus-5-6', avant: 'claude-opus-5-5', name: 'Opus 5.6 (le plus précis)', pin: 4, pout: 20, fb: true },
    { id: 'claude-sonnet-5-6', avant: 'claude-sonnet-5-5', name: 'Sonnet 5.6 (moitié prix)', pin: 2, pout: 10, fb: true },
    { id: 'claude-haiku-5-5', name: 'Haiku 5.5 (presque gratuit, moins précis)', pin: 0.1, pout: 0.5 },
  ];

  // réduit la photo (1568 px au plus grand côté) et la convertit en JPEG : moins de tokens, envoi plus rapide
  const photoToJpeg = (file, maxSide) => new Promise((ok, ko) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, (maxSide || 1568) / Math.max(im.naturalWidth, im.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(im.naturalWidth * k));
      cv.height = Math.max(1, Math.round(im.naturalHeight * k));
      const cx = cv.getContext('2d');
      cx.fillStyle = '#fff';
      cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(im, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      const data = cv.toDataURL('image/jpeg', 0.85);
      ok({ url: data, data: data.slice(data.indexOf(',') + 1) });
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      ko(new Error('Cette image ne peut pas être lue. Essayez une photo JPEG ou PNG.'));
    };
    im.src = url;
  });
  const aiBaseList = () => C.photoBases().map((d) => ({ id: d.id, name: d.name }));
  // prix d'une réponse, en dollars, d'après les tokens comptés et le modèle qui a répondu (model : celui demandé, s'il n'est pas reconnu)
  const cout = (rep, model) => {
    const used = AI_MODELS.find((m) => m.id === rep.model) || model, u = rep.usage || {};
    return ((u.input_tokens || 0) * used.pin + (u.output_tokens || 0) * used.pout) / 1e6;
  };
  // site en ligne avec relais (server.js) : la photo passe par le serveur, qui garde la clé
  async function aiRelay(url, kind, jpeg, hint) {
    let r;
    try {
      r = await fetch(kind === 'plan' ? url.replace(/meuble$/, 'plan') : url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(kind === 'plan' ? { image: jpeg, hint } : { image: jpeg, hint, bases: aiBaseList() }) });
    } catch (e) {
      throw new Error('Le serveur ne répond pas. Vérifiez votre connexion Internet.');
    }
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || !j.out) throw new Error((j && j.error) || 'Le serveur a refusé la demande (' + r.status + ').');
    return { out: j.out, cost: null };
  }
  // application de bureau : la clé est rangée par l'application et l'appel à Claude part d'elle, pas de la page
  async function aiApp(app, kind, model, jpeg, hint) {
    const r = await app.analyse({ kind, model: model.id, image: jpeg, hint, bases: kind === 'plan' ? undefined : aiBaseList() });
    if (!r || !r.out) throw new Error((r && r.error) || 'L’analyse a échoué.');
    return { out: r.out, cost: cout(r, model) };
  }
  // message à montrer quand Claude refuse la demande ; j : sa réponse d'erreur, si elle est lisible
  const aiError = (status, j) => {
    const msg = (j && j.error && j.error.message) || '';
    if (status === 401) return 'Claude refuse cette clé. Vérifiez-la avec « Changer la clé ».';
    if (/credit balance/i.test(msg)) return 'Ce compte Claude n’a plus de crédit. Ajoutez-en dans la Console, rubrique Billing.';
    if (status === 429) return 'Trop de demandes. Réessayez dans une minute.';
    if (status >= 500) return 'Claude est indisponible. Réessayez plus tard.';
    return 'Demande refusée (' + status + ')' + (msg ? ' : ' + msg : '');
  };
  // appel direct à Claude avec la clé de l'utilisateur. Rend { out, cost } : la réponse lue et son prix. Une panne lève une erreur à montrer telle quelle
  async function aiFurniture(key, model, kind, jpeg, hint) {
    // envoie la demande ; fallback : avec le repli de l'API sur un autre modèle
    const send = (fallback) => {
      const headers = { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' };
      const body = kind === 'plan' ? S3D_PHOTO.planParams(model.id, jpeg, hint) : S3D_PHOTO.params(model.id, jpeg, hint, aiBaseList());
      if (fallback) { // si le modèle refuse la demande, l'API la repasse d'elle-même à un autre modèle
        headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
        body.fallbacks = 'default';
      }
      return fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body) });
    };
    let r;
    try {
      r = await send(!!model.fb);
      if (r.status === 400 && model.fb) r = await send(false);
    } catch (e) {
      throw new Error('Claude ne répond pas. Vérifiez votre connexion Internet.');
    }
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) throw new Error(aiError(r.status, j));
    if (j.stop_reason === 'refusal') throw new Error('Claude a refusé cette photo. Essayez-en une autre.');
    // coupée, ou hors de la forme demandée (schema_enforcement_failed) : rien n'est à lire
    if (j.stop_reason !== 'end_turn') throw new Error('La réponse de Claude est incomplète. Réessayez.');
    // le dernier bloc de texte : un bloc plus tôt peut porter un JSON inachevé
    const blk = (j.content || []).filter((b) => b.type === 'text').pop();
    let out;
    try {
      out = JSON.parse(blk.text);
    } catch (e) {
      throw new Error('La réponse de Claude est illisible. Réessayez.');
    }
    return { out, cost: cout(j, model) };
  }
  // Clé protégée par mot de passe, pour une mise en ligne : la clé est chiffrée (AES-GCM, clé dérivée du mot de passe par PBKDF2)
  // dans js/cle-protegee.js. Un mot de passe trop simple se devine et donne la clé.
  const b64 = (buf) => btoa(String.fromCharCode.apply(null, new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const pwKey = async (pw, salt, iter) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  // chiffre la clé avec le mot de passe ; rend ce qui s'écrit dans js/cle-protegee.js
  async function lockKey(key, pw) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 600000;
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pwKey(pw, salt, iter), new TextEncoder().encode(key));
    return { v: 1, iter, salt: b64(salt), iv: b64(iv), data: b64(data) };
  }
  // rend la clé en clair, ou lève « Mot de passe incorrect. »
  async function unlockKey(box, pw) {
    try {
      const k = await pwKey(pw, unb64(box.salt), box.iter);
      return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, k, unb64(box.data)));
    } catch (e) {
      throw new Error('Mot de passe incorrect.');
    }
  }
  /** Fenêtre qui chiffre une clé par mot de passe et donne le fichier à mettre en ligne. */
  UI.lockDialog = function () {
    const form = el('div');
    const frow = (label, ctl) => form.append(ligne(label, ctl));
    const mk = (ph) => el('input', { type: 'password', placeholder: ph, autocomplete: 'off', spellcheck: 'false' });
    const key = mk('sk-ant-…'), p1 = mk('12 caractères au moins'), p2 = mk('le même');
    frow('Clé API Claude', key);
    frow('Mot de passe', p1);
    frow('Encore une fois', p2);
    const status = el('p', { class: 'ai-status', role: 'status' }, 'Prenez une longue phrase, difficile à deviner.');
    form.append(status);
    const bad = (t) => {
      status.textContent = t;
      status.classList.add('bad');
    };
    UI.modal('Protéger la clé par un mot de passe',
      'À faire avant de mettre Maquetto en ligne. Seules les personnes qui ont le mot de passe pourront importer des photos avec votre clé, et ce sera facturé sur votre compte.',
      form, [
        { label: 'Annuler' },
        { label: 'Créer le fichier', primary: true, action: () => {
          const k = key.value.trim(), pw = p1.value;
          if (!k) bad('Collez la clé API Claude.');
          else if (pw.length < 12) bad('Il faut au moins 12 caractères.');
          else if (pw !== p2.value) bad('Les deux mots de passe sont différents.');
          else if (!window.crypto || !crypto.subtle) bad('Ce navigateur ne peut pas chiffrer la clé.');
          else lockKey(k, pw).then((box) => {
            U.download('cle-protegee.js', '// Clé API Claude chiffrée par mot de passe (créée par Maquetto). Ne contient pas la clé en clair.\nwindow.S3D_CLE = ' + JSON.stringify(box) + ';\n', 'text/javascript');
            UI.closeModal();
            UI.toast('Fichier créé. Mettez-le à la place de js/cle-protegee.js avant la mise en ligne.');
          }, () => bad('Le chiffrement a échoué.'));
          return false;
        } },
      ]);
  };
  // champ de la photo et son aperçu ; lire() rend l'image prête à l'envoi, ou null si aucune n'est choisie
  function champPhoto(cfg, say) {
    let shot = null;
    const img = el('img', { class: 'preview', alt: 'Photo choisie' }), file = el('input', { type: 'file', accept: 'image/*' });
    file.addEventListener('change', async () => {
      shot = null;
      img.removeAttribute('src');
      if (!file.files[0]) return;
      try {
        shot = await photoToJpeg(file.files[0], cfg.maxSide);
        img.src = shot.url;
        say('Image prête. Cliquez « ' + cfg.go + ' ».');
      } catch (e) {
        say(e.message, true);
      }
    });
    return { file, img, lire: () => shot };
  }
  // rangée de la clé : « Enregistrée » et le bouton pour en changer, sinon le champ où la taper.
  // locked : la clé chiffrée fournie avec le site, on tape alors son mot de passe. Dans l'application (appMode), c'est elle qui garde la clé.
  function champCle(appMode, locked) {
    let hasKey = false;
    const key = el('input', { type: 'password', placeholder: locked ? 'mot de passe' : 'sk-ant-…', autocomplete: 'off', spellcheck: 'false' });
    const keyRow = el('div', { class: 'ai-key' });
    const gardee = () => (appMode ? (hasKey ? 'app' : '') : lire(AI_KEY));
    // redessine la rangée de la clé : « Enregistrée » et son bouton, ou le champ à remplir
    const drawKey = () => {
      keyRow.textContent = '';
      if (gardee()) keyRow.append(el('span', null, 'Enregistrée sur cet ordinateur'), el('button', { type: 'button', class: 'mini', onclick: () => {
        if (appMode) {
          hasKey = false;
          appMode.forgetKey();
        } else garder(AI_KEY, '');
        drawKey();
      } }, locked ? 'Oublier' : 'Changer la clé'));
      else {
        keyRow.append(key);
        if (!locked && !appMode) keyRow.append(el('button', { type: 'button', class: 'mini', title: 'Chiffrer la clé avec un mot de passe', onclick: () => UI.lockDialog() }, 'Protéger…'));
      }
    };
    // fait accepter ce qu'on vient de taper : l'application range la clé, ou le mot de passe ouvre celle du site
    const accepter = async (typed) => {
      if (!appMode) return unlockKey(locked, typed);
      try {
        await appMode.setKey(typed);
        hasKey = true;
        drawKey();
      } catch (e) {
        throw new Error('La clé n’a pas pu être enregistrée.');
      }
      return 'app';
    };
    drawKey();
    if (appMode) appMode.keyState().then((st) => {
      hasKey = !!(st && st.has);
      drawKey();
    });
    return { rangee: keyRow, gardee, tapee: () => (locked ? key.value : key.value.trim()), accepter: appMode || locked ? accepter : null };
  }
  // pendant l'analyse : le bouton tourne et compte le temps, le reste est bloqué, et un clic à côté ne ferme pas la fenêtre.
  // Rend de quoi tout remettre en place ; libelle : le texte du bouton
  function patienter(form, status, libelle) {
    const fenetre = status.closest('.dialog'), go = fenetre.querySelector('button.primary'), champs = [...form.querySelectorAll('input, select, button'), go], dehors = $('modal').onpointerdown, debut = Date.now();
    const temps = el('span'), compter = () => {
      const s = Math.floor((Date.now() - debut) / 1000);
      temps.textContent = 'Analyse… ' + (s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0'));
    };
    compter();
    const horloge = setInterval(compter, 1000);
    champs.forEach((c) => (c.disabled = true));
    go.classList.add('attente');
    go.replaceChildren(el('i', { class: 'roue', 'aria-hidden': 'true' }), temps);
    $('modal').onpointerdown = null;
    return () => {
      clearInterval(horloge);
      champs.forEach((c) => (c.disabled = false));
      go.classList.remove('attente');
      go.textContent = libelle;
      if (!$('modal').onpointerdown) $('modal').onpointerdown = dehors;
    };
  }
  // prix d'une analyse, à la suite du message de fin ; rien quand c'est le site qui paie
  const prix = (cost) => (cost == null ? '' : ' (' + (cost < 0.01 ? 'moins de 0,01' : 'environ ' + cost.toFixed(2).replace('.', ',')) + ' $)');
  // lance l'analyse de la photo choisie, s'il y a une photo et une clé ; d : la fenêtre, voir aiDialog
  async function analyser(d) {
    const { relay, locked, cle, say } = d;
    if (d.busy) return;
    if (!d.photo.lire()) return say('Choisissez d’abord une image.', true);
    let k = relay ? 'relais' : cle.gardee();
    if (!k) {
      const typed = cle.tapee();
      if (!typed) return say(locked ? 'Tapez le mot de passe.' : 'Collez votre clé API Claude (Console Claude, rubrique API keys).', true);
      try {
        k = cle.accepter ? await cle.accepter(typed) : typed;
      } catch (e) {
        return say(e.message, true);
      }
    }
    return envoyer(d, k);
  }
  // envoie la photo à Claude avec la clé k et donne sa réponse à cfg.onResult
  async function envoyer(d, k) {
    const { cfg, relay, appMode, say } = d, model = AI_MODELS.find((m) => m.id === d.sel.value) || AI_MODELS[0];
    d.busy = true;
    say(cfg.wait);
    const fini = patienter(d.form, d.status, cfg.go);
    try {
      const jpeg = d.photo.lire().data, cote = d.hint.value.trim();
      const { out, cost } = relay ? await aiRelay(relay, cfg.kind, jpeg, cote) : appMode ? await aiApp(appMode, cfg.kind, model, jpeg, cote) : await aiFurniture(k, model, cfg.kind, jpeg, cote);
      // ce qui a servi est gardé pour la prochaine fois
      if (!relay && !appMode) garder(AI_KEY, k);
      if (!relay) garder(AI_MODEL, model.id);
      if (!UI.modalOpen() || !d.status.isConnected) return; // fenêtre fermée entre-temps
      const done = await cfg.onResult(out);
      UI.toast(done + prix(cost));
    } catch (e) {
      say(e.message, true);
    } finally {
      fini();
      d.busy = false;
    }
  }
  /**
   * Fenêtre d'analyse d'une image par Claude.
   * @param {Object} cfg kind ('meuble' ou 'plan'), title, sub, costNote, go (texte du bouton), fileLabel, hintPh, maxSide, empty et wait (messages),
   *   onResult(out) : fait quelque chose de la réponse et rend le message de fin
   */
  function aiDialog(cfg) {
    // relay : site en ligne avec relais ; appMode : application de bureau ; locked : clé chiffrée fournie avec le site, on demande son mot de passe
    const relay = window.S3D_RELAIS || '', appMode = window.S3D_APP || null, locked = window.S3D_CLE || null;
    const form = el('div'), status = el('p', { class: 'ai-status', role: 'status' }, cfg.empty);
    const frow = (label, ctl) => form.append(ligne(label, ctl));
    const say = (t, bad) => {
      status.textContent = t;
      status.classList.toggle('bad', !!bad);
    };
    const photo = champPhoto(cfg, say), hint = el('input', { type: 'text', placeholder: cfg.hintPh, spellcheck: 'false' });
    frow(cfg.fileLabel, photo.file);
    frow('Cote connue', hint);
    const sel = el('select', null, AI_MODELS.map((m) => el('option', { value: m.id }, m.name)));
    // le modèle gardé la dernière fois ; un modèle remplacé mène à son successeur, un inconnu au premier de la liste
    const garde = lire(AI_MODEL);
    sel.value = (AI_MODELS.find((m) => m.id === garde || m.avant === garde) || AI_MODELS[0]).id;
    const cle = champCle(appMode, locked);
    if (!relay) {
      frow('Modèle', sel);
      frow(locked ? 'Mot de passe' : 'Clé API Claude', cle.rangee);
    }
    form.append(status);
    const d = { cfg, relay, appMode, locked, form, status, say, photo, hint, sel, cle, busy: false };
    UI.modal(cfg.title,
      cfg.sub + (relay ? '' : ' ' + cfg.costNote),
      el('div', { class: 'furn-form' }, form, photo.img), [
        { label: 'Annuler' },
        { label: cfg.go, primary: true, action: () => {
          analyser(d);
          return false;
        } },
      ]);
  }
  /** Fenêtre « Créer un meuble à partir d'une photo » : la réponse de Claude ouvre l'atelier, déjà rempli. */
  UI.photoDialog = () => aiDialog({
    kind: 'meuble', title: 'Créer un meuble à partir d’une photo', go: 'Analyser la photo', fileLabel: 'Photo', hintPh: 'ex. largeur 120 cm',
    sub: 'Claude dessine une version simplifiée du meuble et estime ses dimensions. Vous pourrez les corriger avant de l’ajouter.',
    costNote: 'Une analyse coûte de quelques centimes à 0,50 $ selon le meuble, sur le compte de la clé.',
    empty: 'Choisissez une photo où le meuble est entier et bien visible.', wait: 'Claude regarde la photo. Comptez de 20 secondes à 2 minutes.',
    onResult: (out) => {
      const base = C.get(out.base) || C.get('box'), hex = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.toLowerCase() : d);
      const n = (v, lo, hi, d) => (v > 0 || (lo === 0 && v === 0) ? U.clamp(v, lo, hi) : d * 100) / 100;
      UI.furnitureDialog({
        preset: { name: (out.name || '').trim() || base.name, base: base.id, w: n(out.width_cm, 1, 2000, base.w), d: n(out.depth_cm, 1, 2000, base.d), h: n(out.height_cm, 1, 1000, base.h), elev: n(out.elev_cm, 0, 1000, 0), color: hex(out.color, base.c1), color2: hex(out.color2, base.c2 || base.c1), pieces: S3D.Assemblage.depuisClaude(out) },
        note: 'Dimensions estimées par Claude, confiance ' + (out.confidence || 'moyenne') + '. ' + (out.note ? out.note + ' ' : '') + 'Corrigez-les si besoin.',
      });
      return 'Photo analysée';
    },
  });
  // ---- plan d'après une image : murs redressés et raccordés, puis ouvertures et noms de pièces
  function applyPlan(out) {
    const r = S3D.planFromImage(out);
    E.fit();
    if (V.ok) V.fit();
    return r;
  }
  /** Fenêtre « Créer le plan à partir d'une image » : la réponse de Claude devient un nouveau plan. */
  UI.planDialog = () => aiDialog({
    kind: 'plan', title: 'Créer le plan à partir d’une image', go: 'Analyser le plan', fileLabel: 'Image du plan', hintPh: 'ex. le séjour fait 339 cm de large', maxSide: 2400,
    sub: 'Claude relève les murs, les portes, les fenêtres et le nom des pièces, un niveau à la fois. Le résultat est un nouveau plan, à côté de celui qui est ouvert.',
    costNote: 'Une analyse coûte entre 0,20 et 0,50 $, sur le compte de la clé.',
    empty: 'Choisissez l’image d’un plan vu de dessus et donnez une cote que vous connaissez.', wait: 'Claude relève le plan. Comptez de 30 secondes à 2 minutes.',
    onResult: async (out) => {
      let r = null;
      await UI.nouveauPlan(() => {
        r = applyPlan(out);
      });
      const { nw, no } = r;
      UI.modal('Plan créé', nw + ' murs et ' + no + ' ouvertures. Dimensions estimées par Claude, confiance ' + (out.confidence || 'moyenne') + '.',
        el('div', null,
          out.scale_source ? el('p', null, 'Échelle : ' + out.scale_source) : null,
          out.note ? el('p', null, 'À vérifier : ' + out.note) : null,
          el('p', null, 'Comparez quelques cotes avec vos mesures. Double-cliquez sur une cote pour corriger un mur, ou utilisez « Ajuster l’échelle… » dans le panneau Projet si tout est trop grand ou trop petit.')), [{ label: 'Fermer', primary: true }]);
      return 'Plan créé';
    },
  });
})();
