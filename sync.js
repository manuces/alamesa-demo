/* Demostración: todo corre en este navegador, sin servidor.
   La carta y el panel comparten un registro de eventos guardado en el propio dispositivo. */
(function () {
  var P = new URLSearchParams(location.search);
  var local = (P.get('l') || 'demo').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'demo';
  var RANGO = { nuevo: 0, prep: 1, listo: 2, entregado: 3 };
  var VIGENCIA = 12 * 60 * 60 * 1000;

  var AM = window.AM = { local: local, params: P, estado: { pedidos: {}, llamados: {}, agotados: {}, dia: { n: 0, total: 0, items: {} } } };
  var S = AM.estado, vistos = {}, oyentes = [], items = {}, clave, bc, memoria = [], largo = 0;

  AM.cargarCarta = function () {
    return new Promise(function (ok, mal) {
      var s = document.createElement('script');
      s.src = 'cartas/' + local + '.js';
      s.onload = function () {
        var C = window.CARTA;
        if (!C) return mal(new Error('carta'));
        C.secciones.forEach(function (sec) { sec.items.forEach(function (i) { items[i.id] = i; }); });
        ok(C);
      };
      s.onerror = function () { mal(new Error('carta')); };
      document.head.appendChild(s);
    });
  };

  AM.item = function (id) { return items[id]; };
  AM.id = function (n) {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789', r = '';
    for (var i = 0; i < n; i++) r += a[Math.floor(Math.random() * a.length)];
    return r;
  };
  AM.esc = function (t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  AM.precio = function (n) { return '$ ' + Math.round(n).toLocaleString('es-UY'); };
  AM.total = function (lista) {
    return lista.reduce(function (t, par) { var it = items[par[0]]; return t + (it ? it.precio * par[1] : 0); }, 0);
  };
  AM.hace = function (ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return 'recién';
    if (m < 60) return 'hace ' + m + ' min';
    return 'hace ' + Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  };
  AM.enlace = function (pagina, mesa) {
    var u = new URL(pagina, location.href);
    u.search = ''; u.hash = '';
    if (local !== 'demo') u.searchParams.set('l', local);
    if (mesa) u.searchParams.set('mesa', mesa);
    return u.href;
  };
  AM.embebida = (function () { try { return window.self !== window.top; } catch (_) { return true; } })();

  /* Necesita qrcode.js cargado antes. */
  AM.qr = function (texto) {
    var q = window.qrcode(0, 'M'); q.addData(texto); q.make();
    var n = q.getModuleCount(), d = '', t = n + 4;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ' + t + ' ' + t + '" shape-rendering="crispEdges" role="img" aria-label="Código QR">' +
      '<path fill="#fff" d="M-2 -2h' + t + 'v' + t + 'h-' + t + 'z"/><path fill="#111" d="' + d + '"/></svg>';
  };

  AM.alCambiar = function (fn) { oyentes.push(fn); };

  /* --- registro --- */
  function leer() {
    try {
      var l = JSON.parse(localStorage.getItem(clave) || '[]');
      return Array.isArray(l) ? l : [];
    } catch (_) { return memoria; }
  }
  function guardar(l) {
    memoria = l;
    try { localStorage.setItem(clave, JSON.stringify(l)); } catch (_) {}
  }

  function reducir(e, cuando, pendientes) {
    var mesa = parseInt(e.mesa, 10);
    switch (e.k) {
      case 'pedido':
        if (!Array.isArray(e.items) || !mesa) return;
        S.pedidos[e.id] = {
          id: e.id, mesa: mesa, nota: String(e.nota || '').slice(0, 200), ts: cuando,
          items: e.items.filter(function (p) { return items[p[0]] && p[1] > 0; }).map(function (p) { return [p[0], Math.min(99, parseInt(p[1], 10))]; }),
          estado: pendientes[e.id] || 'nuevo'
        };
        S.dia.n++;
        S.pedidos[e.id].items.forEach(function (p) { S.dia.total += items[p[0]].precio * p[1]; S.dia.items[p[0]] = (S.dia.items[p[0]] || 0) + p[1]; });
        break;
      case 'estado':
        if (!(e.v in RANGO)) return;
        if (S.pedidos[e.id]) { if (RANGO[e.v] > RANGO[S.pedidos[e.id].estado]) S.pedidos[e.id].estado = e.v; }
        else pendientes[e.id] = e.v;
        break;
      case 'llamado':
        if (!mesa) return;
        S.llamados[e.id] = { id: e.id, mesa: mesa, tipo: e.tipo === 'cuenta' ? 'cuenta' : 'mozo', ts: cuando };
        break;
      case 'stock':
        if (!items[e.id]) return;
        if (e.v) S.agotados[e.id] = 1; else delete S.agotados[e.id];
        break;
      case 'atendido':
        delete S.llamados[e.id];
        break;
      case 'cierre':
        Object.keys(S.pedidos).forEach(function (id) { if (S.pedidos[id].mesa === mesa) delete S.pedidos[id]; });
        Object.keys(S.llamados).forEach(function (id) { if (S.llamados[id].mesa === mesa) delete S.llamados[id]; });
        break;
    }
  }

  /* Reconstruye el estado desde el registro y devuelve los eventos que este contexto todavía no había visto. */
  function reconstruir() {
    var l = leer(), nuevos = [], pendientes = {};
    S.pedidos = {}; S.llamados = {}; S.agotados = {}; S.dia = { n: 0, total: 0, items: {} };
    l.forEach(function (x) {
      if (!x || !x.e || !x.e.u) return;
      reducir(x.e, x.t, pendientes);
      if (!vistos[x.e.u]) { vistos[x.e.u] = 1; nuevos.push(x.e); }
    });
    var achico = l.length < largo;
    largo = l.length;
    return { nuevos: nuevos, achico: achico };
  }

  function alRecibir() {
    var r = reconstruir();
    if (r.achico && !r.nuevos.length) oyentes.forEach(function (fn) { fn({ k: 'reset' }, true); });
    r.nuevos.forEach(function (e) { oyentes.forEach(function (fn) { fn(e, false); }); });
  }

  AM.conectar = function () {
    clave = 'alm-registro-' + window.CARTA.canal;
    var ahora = Date.now(), l = leer(), vigente = l.filter(function (x) { return x && ahora - x.t < VIGENCIA; });
    if (vigente.length !== l.length) guardar(vigente);
    reconstruir();
    try {
      bc = new BroadcastChannel(clave);
      bc.onmessage = alRecibir;
    } catch (_) {}
    window.addEventListener('storage', function (ev) { if (ev.key === clave) alRecibir(); });
  };

  AM.enviar = function (e) {
    e.u = AM.id(10);
    var l = e.k === 'reset' ? [] : leer();
    if (e.k !== 'reset') l.push({ e: e, t: Date.now() });
    guardar(l);
    vistos[e.u] = 1;
    reconstruir();
    oyentes.forEach(function (fn) { fn(e, false); });
    if (bc) bc.postMessage(1);
    return Promise.resolve();
  };
})();
