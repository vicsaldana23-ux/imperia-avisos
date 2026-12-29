/* Página para activar las notificaciones de IMPERIA. No guarda datos de nadie: el pase viene en el enlace que da la app y solo sirve para registrar este celular. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var instalada = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var RED = 'No pudimos conectar. Revisa tu internet e intenta de nuevo.', d = leer(location.search);

  function leer(q) {
    var p = new URLSearchParams(q), s = p.get('s') || '', t = p.get('t') || '', u = p.get('u') || '';
    return { s: /^[\w-]{20,120}$/.test(s) ? s : '', t: /^[\w.]{20,90}$/.test(t) ? t : '', u: /^https:\/\/script\.google\.com\/[\w\/.-]+$/.test(u) ? u : '', x: p.get('x') || '', y: p.get('y') || '' };
  }
  function poner(titulo, partes, boton, al) {
    $('titulo').textContent = titulo; var c = $('cuerpo'); c.textContent = ''; $('error').textContent = '';
    (partes || []).forEach(function (x) {
      if (typeof x === 'string') { var p = document.createElement('p'); p.textContent = x; c.appendChild(p); }
      else if (Array.isArray(x)) { var ol = document.createElement('ol'); x.forEach(function (y) { var li = document.createElement('li'); li.textContent = y; ol.appendChild(li); }); c.appendChild(ol); }
      else c.appendChild(x);
    });
    var b = $('boton'); b.classList.toggle('oculto', !boton); b.disabled = false; b.textContent = boton || ''; b.onclick = al || null;
  }
  function error(t) { $('error').textContent = t; $('boton').disabled = false; }
  /* Texto sin encabezados especiales: Google contesta sin pedir permisos entre sitios. */
  function pedir(datos) {
    return fetch('https://script.google.com/macros/s/' + d.s + '/exec', { method: 'POST', body: JSON.stringify(datos), redirect: 'follow' }).then(function (r) { return r.json(); }, function () { throw new Error(RED); })
      .then(function (r) { if (!r || !r.ok) { var e = new Error((r && r.error) || RED); e.claro = true; throw e; } return r; });
  }
  function bytes(b64) { var s = atob(b64.replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function igual(a, b) { if (!a) return false; a = new Uint8Array(a); if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }

  function listo() {
    var n = ['Los avisos de IMPERIA llegan a este celular.', iphone ? 'No borres este icono: si lo quitas, dejan de llegar.' : 'Tu app sigue en el mismo lugar de siempre. Ya puedes cerrar esta página.'];
    poner('Notificaciones activadas', n);
  }
  function pegar() {
    var i = document.createElement('input'); i.placeholder = 'Pega aquí el enlace'; i.setAttribute('aria-label', 'Enlace de activación');
    poner('Falta tu enlace', ['Abre la app de IMPERIA, toca la campana y luego «Activar en este celular». Copia el enlace y pégalo aquí.', i], 'Continuar', function () {
      var q = i.value.indexOf('?'), n = leer(q >= 0 ? i.value.trim().slice(q) : ''); if (!n.s || !n.t) { error('Ese enlace no es el de activación.'); return; } d = n; empezar();
    });
  }
  function empezar() {
    if (iphone && !instalada) {
      poner('Agrega IMPERIA Avisos a tu iPhone', ['Apple solo permite notificaciones a lo que está en la pantalla de inicio. Es una sola vez:', ['Abre esta página en Safari.', 'Toca Compartir (el cuadro con la flecha hacia arriba).', 'Elige «Agregar a Inicio» y luego «Agregar».', 'Abre el icono nuevo «IMPERIA Avisos» y toca «Activar».'], 'Necesitas iOS 16.4 o más reciente.']); return;
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { poner('Este navegador no puede recibir notificaciones', [iphone ? 'Actualiza tu iPhone a iOS 16.4 o más reciente.' : 'Abre este mismo enlace en Chrome.']); return; }
    if (Notification.permission === 'denied') { poner('Las notificaciones están bloqueadas', [iphone ? 'Ve a Ajustes → Notificaciones → IMPERIA Avisos y enciéndelas. Luego vuelve a abrir este icono.' : 'Toca el candado junto a la dirección de esta página → Permisos → Notificaciones → Permitir. Luego vuelve a cargarla.']); return; }
    poner('Un momento…', []);
    Promise.all([pedir({ que: 'info', t: d.t }), navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; })]).then(function (r) {
      var llave = bytes(r[0].llave), reg = r[1];
      poner('Recibe los avisos de IMPERIA', ['Vacaciones, días festivos, tus recompensas, tu rango y las promociones, en tu celular.'], 'Activar notificaciones', function () {
        $('boton').disabled = true; $('error').textContent = '';
        /* El permiso se pide directo al tocar el botón: el iPhone lo exige. */
        Promise.resolve(Notification.requestPermission()).then(function (p) {
          if (p !== 'granted') { if (Notification.permission === 'denied') empezar(); else error('Para recibirlas, toca «Permitir» cuando tu celular lo pregunte.'); return null; }
          return reg.pushManager.getSubscription().then(function (v) { return v && !igual(v.options && v.options.applicationServerKey, llave) ? v.unsubscribe().then(function () { return null; }) : v; })
            .then(function (v) { return v || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llave }); })
            .then(function (v) { return pedir({ que: 'alta', t: d.t, sub: v.toJSON(), aparato: iphone ? 'iPhone' : (/Android/.test(navigator.userAgent) ? 'Android' : 'Computadora') }); })
            .then(function () { try { localStorage.setItem('activo', '1'); } catch (e) {} listo(); });
        }).then(null, function (e) { error(e.claro || e.message === RED ? e.message : 'Tu celular no pudo activar las notificaciones. Intenta de nuevo.'); });
      });
    }, function (e) { poner('No se pudo abrir', [e.claro || e.message === RED ? e.message : RED], 'Reintentar', empezar); });
  }

  if (d.u) { poner(d.x || 'IMPERIA', d.y ? [d.y] : []); $('abrir').href = d.u; $('abrir').classList.remove('oculto'); return; }     // se tocó una notificación en iPhone
  var activo = false; try { activo = localStorage.getItem('activo') === '1'; } catch (e) {}
  if (activo && window.Notification && Notification.permission === 'granted' && navigator.serviceWorker) {
    navigator.serviceWorker.getRegistration().then(function (r) { return r ? r.pushManager.getSubscription() : null; }).then(function (v) {
      if (v && !(d.s && d.t && !(iphone && instalada))) listo(); else if (d.s && d.t) empezar(); else pegar();
    }, function () { if (d.s && d.t) empezar(); else pegar(); });
  } else if (d.s && d.t) empezar(); else pegar();
})();
