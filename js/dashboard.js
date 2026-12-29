// Bedienoberfläche. Sie steuert das Spiel nur über Events und die Konfiguration.
globalThis.Dashboard = class {
  constructor(bus, store) {
    this.bus = bus; this.store = store; const $ = this.$ = id => document.getElementById(id);
    this.esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const cfg = () => store.get(), change = fn => { const c = structuredClone(cfg()); fn(c); return store.set(c); };

    $('send').onclick = e => { const b = e.target.closest('button'); if (b) bus.emit('gift', { user: $('tUser').value, gift: b.dataset.gift, count: Number($('tCount').value) }); };
    document.querySelectorAll('[data-cmd]').forEach(b => { b.onclick = () => bus.emit(b.dataset.cmd); });
    // data-num="shark.hp" schreibt in config.shark.hp
    document.querySelectorAll('[data-num]').forEach(i => { i.onchange = () => change(c => { const k = i.dataset.num.split('.'), last = k.pop(); k.reduce((o, x) => o[x], c)[last] = i.type === 'checkbox' ? i.checked : i.value; }); });
    $('tiers').onchange = e => change(c => { c.tiers[e.target.dataset.t][e.target.dataset.k] = e.target.value; });
    $('gifts').onchange = e => {
      const { c: col, g, k } = e.target.dataset;
      if (e.target.type === 'file') return void this.picture(e.target.files[0], store.get().columns[col].team, g, change);
      change(c => { if (k === 'icon') delete c.columns[col].gifts[g].img; if (k === 'team') { const other = c.columns.find(x => x.team === e.target.value); if (other) other.team = c.columns[col].team; c.columns[col].team = e.target.value; } else c.columns[col].gifts[g][k] = e.target.value; });
    };
    $('gifts').onclick = e => { const b = e.target.closest('button'); if (b && cfg().columns.length > 2) change(c => c.columns.splice(b.dataset.del, 1)); };
    $('addTeam').onclick = () => change(c => {
      const team = Conf.TEAMS.find(t => !c.columns.some(k => k.team === t.id)), free = Conf.SETS.find(set => set.every(g => !Conf.findGift(c, Conf.names(g.name)[0])));
      if (team && c.columns.length < 10) c.columns.push({ team: team.id, gifts: structuredClone(free ?? [0, 1, 2].map(() => ({ icon: 'paket', name: '' }))) });
    });
    $('testFollow').onclick = () => bus.emit('follow', { user: $('tUser').value, id: Math.random() });
    $('testLikes').onclick = () => { const e = cfg().likes.every, t = this.total ?? 0, room = this.room ??= globalThis.LIVE ? null : 'demo'; if (room) { bus.emit('likes', { total: t, room }); bus.emit('likes', { total: (Math.floor(t / e) + 1) * e, room }); } };
    $('resetWins').onclick = () => { const b = $('resetWins'); if (b.dataset.sure) { bus.emit('cmd:resetwins'); delete b.dataset.sure; b.textContent = 'Siege zurücksetzen'; } else { b.dataset.sure = 1; b.textContent = 'Wirklich alle löschen?'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Siege zurücksetzen'; }, 4000); } };
    $('reset').onclick = () => { const b = $('reset'); if (b.dataset.sure) { store.set(null); delete b.dataset.sure; b.textContent = 'Alles auf Standard'; } else { b.dataset.sure = 1; b.textContent = 'Wirklich zurücksetzen?'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Alles auf Standard'; }, 4000); } };
    $('actions').innerHTML = Object.values(Conf.ACTIONS).map(a => `<div><dt>${a.name}</dt><dd>${a.info}</dd></div>`).join('');

    const name = id => Conf.team(id).name;
    const LIVE = { verbunden: u => `Verbunden mit @${u}. Echte Geschenke zählen.`, offline: u => `@${u} ist gerade nicht live. Das Spiel verbindet sich von selbst, sobald du live bist.`, 'nie-live': u => `TikTok findet für @${u} noch kein Live. Das ist normal, wenn du noch nie live warst. Prüfe sonst, ob der Name stimmt. Sobald du live bist, verbindet sich das Spiel von selbst.`, 'kein-name': () => 'Auf dem Server fehlt noch dein TikTok-Name (TIKTOK_USER).', 'server-weg': () => 'Der Server antwortet gerade nicht. Neuer Versuch läuft …', fehler: () => 'TikTok antwortet gerade nicht. Neuer Versuch läuft …' };
    bus.on('live:status', d => { $('liveInfo').textContent = (LIVE[d.state] ?? (() => 'Verbindung wird aufgebaut …'))(d.user); $('live').dataset.on = d.state === 'verbunden'; });
    if (globalThis.LIVE) { $('liveInfo').textContent = 'Verbindung wird aufgebaut …'; $('simRow').hidden = $('testLikes').hidden = true; $('simInfo').textContent = 'Mit TikTok-Verbindung gibt es keine erfundenen Zuschauer.'; }
    bus.on('live:gifts', () => this.draw());
    bus.on('config', () => this.draw())
      .on('state', d => { this.list = d.fighters; }).on('round:start', d => { this.list = []; this.log(`Runde ${d.round} beginnt`); })
      .on('round:end', d => this.log(d.winner ? `${name(d.winner)} gewinnt Runde ${d.round} (${d.wins} ${d.wins === 1 ? 'Sieg' : 'Siege'})` : `Runde ${d.round} endet ohne Sieger`))
      .on('round:pause', d => { $('pause').textContent = d.paused ? 'Fortsetzen' : 'Pause'; })
      .on('action', a => this.log(`${a.user}: ${a.count}× ${a.gift}, ${name(a.team)} +${a.points}`))
      .on('bonus', b => this.log(b.kind === 'follow' ? `${b.user} folgt, ${name(b.teams[0])} +${b.points}` : `${b.total.toLocaleString('de-DE')} Likes, alle +${b.points}`))
      .on('likes:state', d => { this.total = d.total; })
      .on('out', d => d.by && this.log(`${name(d.team)} scheidet aus`))
      .on('wins', d => { const l = Object.entries(d.wins).sort((a, b) => b[1] - a[1]); $('wins').innerHTML = l.map(([t, n]) => `<li><img alt="" src="${Art.ballUrl(t)}"><span>${name(t)}</span><b>${n}</b></li>`).join('') || '<li class="empty">Noch keine Siege</li>'; })
      .on('visit', d => this.log(`${d.user} bringt ${name(d.team)} in die Arena`))
      .on('join', d => this.log(`${d.user} ist im Team ${name(d.team).replace('Team ', '')}`))
      .on('round:tick', d => { const s = Math.ceil(d.left / 1000); $('status').textContent = `Runde ${d.round}, ${d.phase === 'run' ? 'noch' : d.phase === 'wait' ? 'wartet auf Gegner,' : 'nächste in'} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; });
    setInterval(() => this.drawRank(), 500);
    this.draw();
  }
  async picture(file, team, g, change) {
    if (!file) return;
    try {
      const data = await Art.square(file);
      const saved = change(c => { const col = c.columns.find(x => x.team === team); if (col) col.gifts[g].img = data; });
      this.$('picNote').textContent = saved ? 'Bild übernommen.' : 'Bild übernommen, aber der Browser konnte es nicht dauerhaft speichern.';
    } catch { this.$('picNote').textContent = 'Dieses Bild konnte nicht gelesen werden. Nimm am besten PNG oder JPG.'; }
  }
  log(text) { const li = document.createElement('li'); li.textContent = text; const l = this.$('log'); l.prepend(li); while (l.children.length > 40) l.lastChild.remove(); }
  drawRank() {
    if (!this.list || document.hidden) return;
    const html = this.list.map(f => `<li><img alt="" src="${Art.ballUrl(f.id)}"><span>${Conf.team(f.id).name}</span><b>${f.hp.toLocaleString('de-DE')}</b></li>`).join('') || '<li class="empty">Noch niemand in der Arena</li>';
    if (html !== this.rankHtml) this.$('rank').innerHTML = this.rankHtml = html;
  }
  draw() {
    const { $, esc } = this, c = this.store.get(), focus = document.activeElement?.id, first = g => esc(g.name.split(',')[0].trim());
    const opts = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('');
    const actions = Object.fromEntries(Object.entries(Conf.ACTIONS).map(([k, a]) => [k, a.name])), teams = Object.fromEntries(Conf.TEAMS.map(t => [t.id, t.name]));
    document.querySelectorAll('[data-num]').forEach(i => { const v = i.dataset.num.split('.').reduce((o, k) => o[k], c); if (i.type === 'checkbox') i.checked = v; else i.value = v; });
    $('send').innerHTML = c.columns.map(k => `<div><img alt="${Conf.team(k.team).name}" src="${Art.ballUrl(k.team)}">${k.gifts.map(g => (g.name ? `<button data-gift="${first(g)}" title="${first(g)}" aria-label="${first(g)}, ${Conf.team(k.team).name}"><img alt="" src="${Conf.picture(g) ?? Art.iconUrl(g.icon)}"></button>` : '<i></i>')).join('')}</div>`).join('');
    $('tiers').innerHTML = Conf.T.map(t => `<div class="row"><strong>${Conf.TIERS[t]}</strong><label>Aktion <select id="t${t}" data-t="${t}" data-k="action">${opts(actions, c.tiers[t].action)}</select></label><label class="s">Leben <input id="p${t}" data-t="${t}" data-k="points" type="number" min="1" max="100000" value="${c.tiers[t].points}"></label></div>`).join('');
    const count = {}; c.columns.forEach(k => k.gifts.forEach(g => Conf.names(g.name).forEach(n => { count[n] = (count[n] ?? 0) + 1; }))); const twice = Object.keys(count).filter(n => count[n] > 1);
    $('giftNote').textContent = twice.length ? `Doppelt vergeben: ${twice.join(', ')}. Es zählt nur die erste Zuordnung.` : '';
    // Mit TikTok-Verbindung: Namen vorschlagen und unbekannte melden
    if (Conf.live.size !== this.known) { this.known = Conf.live.size; $('giftNames').innerHTML = [...Conf.live.values()].sort((a, b) => a.coins - b.coins || a.name.localeCompare(b.name)).map(g => `<option value="${esc(g.name)}">${g.coins.toLocaleString('de-DE')} Coins</option>`).join(''); }
    const missing = Conf.live.size ? c.columns.flatMap(k => k.gifts).filter(g => g.name && !Conf.names(g.name).some(n => Conf.liveGift(n))).map(g => g.name) : [];
    if (missing.length) $('giftNote').textContent += ` Bei TikTok gerade nicht gefunden: ${missing.join(', ')}.`;
    $('gifts').innerHTML = c.columns.map((k, i) => `<div class="team"><div class="who"><img alt="" src="${Art.ballUrl(k.team)}"><label>Land <select id="c${i}" data-c="${i}" data-k="team">${opts(teams, k.team)}</select></label><button data-del="${i}" aria-label="${Conf.team(k.team).name} entfernen" title="Entfernen">×</button></div>
      ${k.gifts.map((g, j) => `<div class="gift"><label class="pic" title="Eigenes Bild wählen"><img alt="Eigenes Bild für ${first(g)} wählen" src="${Conf.picture(g) ?? Art.iconUrl(g.icon)}"><input id="c${i}f${j}" data-c="${i}" data-g="${j}" type="file" accept="image/*"></label><label>${Conf.TIERS[Conf.T[j]]} <input id="c${i}g${j}" data-c="${i}" data-g="${j}" data-k="name" maxlength="60" list="giftNames" value="${esc(g.name)}"></label><label>Bild <select id="c${i}i${j}" data-c="${i}" data-g="${j}" data-k="icon">${g.img ? '<option value="" selected>Eigenes</option>' : ''}${opts(Conf.ICONS, g.img ? null : g.icon)}</select></label></div>`).join('')}</div>`).join('');
    $('addTeam').hidden = c.columns.length >= 10;
    if (focus) $(focus)?.focus({ preventScroll: true });
  }
};
