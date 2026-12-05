/* Estado compartido entre la carta del cliente y el panel de la barra.
   Cada acción es un evento; todos los dispositivos del local reciben los mismos eventos en el mismo orden. */
(function () {
  var P = new URLSearchParams(location.search);
  var local = (P.get('l') || 'demo').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'demo';
  var SERVIDOR = 'https://ntfy.sh/';
  var RANGO = { nuevo: 0, prep: 1, listo: 2, entregado: 3 };

  var AM = window.AM = { local: local, params: P, estado: { pedidos: {}, llamados: {} }, conectado: false };
  var S = AM.estado, vistos = {}, pendientes = {}, oyentes = [], oyentesCon = [];
  var canal, fuente, bc, abiertoEn = 0, items = {};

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
    u.search = '';
    if (local !== 'demo') u.searchParams.set('l', local);
    if (mesa) u.searchParams.set('mesa', mesa);
    return u.href;
  };

  /* Necesita qrcode.js cargado antes. */
  AM.qr = function (texto) {
    var q = window.qrcode(0, 'M'); q.addData(texto); q.make();
    var n = q.getModuleCount(), d = '', t = n + 4;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ' + t + ' ' + t + '" shape-rendering="crispEdges" role="img" aria-label="Código QR">' +
      '<path fill="#fff" d="M-2 -2h' + t + 'v' + t + 'h-' + t + 'z"/><path fill="#111" d="' + d + '"/></svg>';
  };

  AM.alCambiar = function (fn) { oyentes.push(fn); };
  AM.alConectar = function (fn) { oyentesCon.push(fn); fn(AM.conectado); };
  function avisarCon(v) {
    if (AM.conectado === v) return;
    AM.conectado = v;
    oyentesCon.forEach(function (fn) { fn(v); });
  }

  /* El orden que vale es el del servidor. Lo hecho en este dispositivo y todavía no confirmado
     se aplica al final; cuando el servidor lo confirma, pasa a su lugar definitivo. */
  var delServidor = [], enServidor = {}, sinConfirmar = [];

  function reducir(e, cuando) {
    var mesa = parseInt(e.mesa, 10);
    switch (e.k) {
      case 'pedido':
        if (!Array.isArray(e.items) || !mesa) return;
        S.pedidos[e.id] = {
          id: e.id, mesa: mesa, nota: String(e.nota || '').slice(0, 200), ts: cuando,
          items: e.items.filter(function (p) { return items[p[0]] && p[1] > 0; }).map(function (p) { return [p[0], Math.min(99, parseInt(p[1], 10))]; }),
          estado: pendientes[e.id] || 'nuevo'
        };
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
      case 'atendido':
        delete S.llamados[e.id];
        break;
      case 'cierre':
        Object.keys(S.pedidos).forEach(function (id) { if (S.pedidos[id].mesa === mesa) delete S.pedidos[id]; });
        Object.keys(S.llamados).forEach(function (id) { if (S.llamados[id].mesa === mesa) delete S.llamados[id]; });
        break;
      case 'reset':
        S.pedidos = {}; S.llamados = {}; pendientes = {};
        break;
    }
  }

  function reconstruir() {
    S.pedidos = {}; S.llamados = {}; pendientes = {};
    delServidor.forEach(function (x) { reducir(x.e, x.cuando); });
    sinConfirmar.forEach(function (x) { reducir(x.e, x.cuando); });
  }

  function aplicar(e, cuando, historico, servidor) {
    if (!e || !e.u || typeof e.k !== 'string') return;
    var conocido = !!vistos[e.u];
    if (servidor) {
      if (enServidor[e.u]) return;
      enServidor[e.u] = 1;
      delServidor.push({ e: e, cuando: cuando });
      sinConfirmar = sinConfirmar.filter(function (x) { return x.e.u !== e.u; });
    } else {
      if (conocido) return;
      sinConfirmar.push({ e: e, cuando: cuando });
    }
    vistos[e.u] = 1;
    reconstruir();
    /* Si ya se había visto en este dispositivo, se repinta pero no se vuelve a avisar. */
    oyentes.forEach(function (fn) { fn(e, !!historico || conocido); });
  }

  var historialOk = false;

  function abrir() {
    if (fuente) fuente.close();
    abiertoEn = Date.now();
    fuente = new EventSource(SERVIDOR + canal + '/sse?since=12h');
    fuente.onopen = function () { abiertoEn = Date.now(); avisarCon(true); };
    fuente.onerror = function () { avisarCon(false); };
    fuente.onmessage = function (m) {
      try {
        var d = JSON.parse(m.data);
        if (d.event !== 'message') return;
        /* Con el historial ya cargado, lo que llega por acá es nuevo. Si no se pudo cargar,
           lo que llega en los primeros segundos se toma como historial para que no suene todo junto. */
        aplicar(JSON.parse(d.message), d.time * 1000, !historialOk && Date.now() - abiertoEn < 2500, true);
      } catch (_) {}
    };
  }

  /* Primero se trae lo ocurrido en las últimas horas (sin sonar ni avisar) y después se escucha en vivo. */
  function historial() {
    return fetch(SERVIDOR + canal + '/json?poll=1&since=12h')
      .then(function (r) { if (!r.ok) throw new Error('historial'); return r.text(); })
      .then(function (t) {
        t.split(/\r?\n/).forEach(function (linea) {
          if (!linea) return;
          try {
            var d = JSON.parse(linea);
            if (d.event === 'message') aplicar(JSON.parse(d.message), d.time * 1000, true, true);
          } catch (_) {}
        });
        historialOk = true;
      })
      .catch(function () {});
  }

  AM.conectar = function () {
    canal = 'alm-' + window.CARTA.canal;
    try {
      bc = new BroadcastChannel(canal);
      bc.onmessage = function (m) { aplicar(m.data, Date.now(), false); };
    } catch (_) {}
    historial().then(function () {
      abrir();
      setInterval(function () { if (fuente.readyState === 2) abrir(); }, 4000);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden && fuente.readyState === 2) abrir();
      });
    });
  };

  function publicar(e, intento, maximo) {
    return fetch(SERVIDOR + canal, { method: 'POST', body: JSON.stringify(e) })
      .then(function (r) { if (!r.ok) throw new Error('envio'); })
      .catch(function (err) {
        if (intento >= maximo) throw err;
        return new Promise(function (ok) { setTimeout(ok, 1200 * (intento + 1)); })
          .then(function () { return publicar(e, intento + 1, maximo); });
      });
  }

  /* opciones.esperar: no se da por hecho hasta que el servidor lo recibe (para el pedido del cliente). */
  AM.enviar = function (e, opciones) {
    e.u = AM.id(10);
    function eco() { aplicar(e, Date.now(), false); if (bc) bc.postMessage(e); }
    if (opciones && opciones.esperar) return publicar(e, 0, 2).then(eco);
    eco();
    return publicar(e, 0, 6);
  };
})();
