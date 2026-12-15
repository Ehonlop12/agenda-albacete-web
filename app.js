const API_URL = "https://agenda-albacete-backend.onrender.com";

let todosLosEventos = [];
let categoriaActual = "";
let vistaActual = "lista";
let fechaCalendario = new Date();

async function cargarEventos() {
  try {
    const res = await fetch(API_URL + "/eventos");
    todosLosEventos = await res.json();
    document.getElementById("estado-carga").classList.add("hidden");
    renderizar();
  } catch (err) {
    document.getElementById("estado-carga").innerHTML =
      '<p class="text-red-600 font-medium">No se pudo conectar con el servidor.</p>' +
      '<button onclick="location.reload()" class="mt-3 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm">Reintentar</button>';
  }
}

function filtrarCategoria(cat) {
  categoriaActual = cat;
  document.querySelectorAll(".cat-btn").forEach(function (btn) {
    const texto = btn.textContent.trim();
    const activo = (cat === "" && texto === "Todos") || (cat !== "" && cat.indexOf(texto) !== -1);
    btn.className = activo
      ? "cat-btn shrink-0 px-4 py-2 rounded-full text-sm font-medium bg-indigo-600 text-white shadow-sm"
      : "cat-btn shrink-0 px-4 py-2 rounded-full text-sm font-medium bg-white text-slate-700 border border-slate-200 hover:bg-slate-100";
  });
  renderizar();
}

function cambiarVista(vista) {
  vistaActual = vista;
  const esLista = vista === "lista";
  document.getElementById("vista-lista").classList.toggle("hidden", !esLista);
  document.getElementById("vista-calendario").classList.toggle("hidden", esLista);
  document.getElementById("btn-vista-lista").className = esLista
    ? "px-3 py-1.5 rounded-md text-sm font-medium bg-white text-indigo-800 shadow-sm transition"
    : "px-3 py-1.5 rounded-md text-sm font-medium text-indigo-100 hover:text-white transition";
  document.getElementById("btn-vista-calendario").className = !esLista
    ? "px-3 py-1.5 rounded-md text-sm font-medium bg-white text-indigo-800 shadow-sm transition"
    : "px-3 py-1.5 rounded-md text-sm font-medium text-indigo-100 hover:text-white transition";
  renderizar();
}

function normalizarTexto(str) {
  return (str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function renderizar() {
  const filtrados = categoriaActual
    ? todosLosEventos.filter(function (e) {
        return normalizarTexto(e.categoria) === normalizarTexto(categoriaActual);
      })
    : todosLosEventos;

  if (vistaActual === "lista") {
    document.getElementById("vista-lista").classList.remove("hidden");
    renderizarLista(filtrados);
  } else {
    renderizarCalendario(filtrados);
  }
}

function formatearFecha(fechaIso) {
  const d = new Date(fechaIso + "T00:00:00");
  return d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
}

function abrirGoogleCalendar(idx) {
  const ev = todosLosEventos[idx];
  const fechaLimpia = ev.fecha_inicio.replace(/-/g, "");
  const horaLimpia = ev.hora_inicio ? ev.hora_inicio.replace(/:/g, "").slice(0, 4) + "00" : "190000";
  const inicio = fechaLimpia + "T" + horaLimpia;
  const base = "https://google.com";
  const params =
    "&text=" + encodeURIComponent(ev.titulo) +
    "&dates=" + inicio + "/" + inicio +
    "&details=" + encodeURIComponent(ev.descripcion_corta) +
    "&location=" + encodeURIComponent(ev.recinto + ", Albacete");
  window.open(base + params, "_blank");
}

function abrirMaps(idx) {
  const ev = todosLosEventos[idx];
  const q = encodeURIComponent(ev.recinto + " " + (ev.direccion || "") + " Albacete");
  window.open("https://google.com" + q, "_blank");
}

function tarjetaEventoHTML(ev) {
  const idx = todosLosEventos.indexOf(ev);
  const hora = ev.hora_inicio ? " - " + ev.hora_inicio.slice(0, 5) + "h" : "";
  const fechaTexto = ev.fecha_fin && ev.fecha_fin !== ev.fecha_inicio
    ? "Del " + formatearFecha(ev.fecha_inicio) + " al " + formatearFecha(ev.fecha_fin)
    : formatearFecha(ev.fecha_inicio) + hora;

  const imgBloque = ev.cartel_url
    ? '<div class="sm:w-44 shrink-0 bg-slate-100 cursor-pointer" onclick="abrirModal(\'' + ev.cartel_url + '\')">' +
      '<img src="' + ev.cartel_url + '" alt="' + ev.titulo + '" class="w-full h-52 sm:h-full object-cover" /></div>'
    : "";

  const enlaceExtra = ev.enlace_info_entradas
    ? '<a href="' + ev.enlace_info_entradas + '" target="_blank" class="text-emerald-600 hover:underline font-medium">Entradas / Info</a>'
    : "";

  return (
    '<article class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col sm:flex-row">' +
      imgBloque +
      '<div class="p-5 flex-1 flex flex-col justify-between">' +
        '<div>' +
          '<div class="flex flex-wrap items-center justify-between gap-2 mb-2">' +
            '<span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">' + ev.categoria + '</span>' +
            '<span class="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">' + (ev.precio || "Consultar") + '</span>' +
          '</div>' +
          '<h3 class="text-lg font-bold text-slate-900 leading-snug">' + ev.titulo + '</h3>' +
          '<p class="text-sm text-indigo-700 font-medium mt-1 capitalize">' + fechaTexto + '</p>' +
          '<p class="text-sm text-slate-600 mt-1"><strong>' + ev.recinto + '</strong>' + (ev.direccion ? " (" + ev.direccion + ")" : "") + '</p>' +
          '<p class="text-sm text-slate-600 mt-3 leading-relaxed">' + ev.descripcion_corta + '</p>' +
        '</div>' +
        '<div class="flex flex-wrap items-center gap-4 mt-4 pt-3 border-t border-slate-100 text-xs font-medium">' +
          '<button onclick="abrirGoogleCalendar(' + idx + ')" class="text-indigo-600 hover:underline">+ Guardar en mi calendario</button>' +
          '<button onclick="abrirMaps(' + idx + ')" class="text-slate-600 hover:underline">Como llegar</button>' +
          enlaceExtra +
        '</div>' +
      '</div>' +
    '</article>'
  );
}

function renderizarLista(eventos) {
  const contenedor = document.getElementById("vista-lista");
  if (!eventos.length) {
    contenedor.innerHTML = '<p class="text-center text-slate-500 py-10">No hay eventos proximos en esta categoria.</p>';
    return;
  }
  contenedor.innerHTML = eventos.map(tarjetaEventoHTML).join("");
}

function cambiarMes(delta) {
  fechaCalendario.setMonth(fechaCalendario.getMonth() + delta);
  renderizar();
}

function renderizarCalendario(eventos) {
  const year = fechaCalendario.getFullYear();
  const month = fechaCalendario.getMonth();
  document.getElementById("titulo-mes").textContent = fechaCalendario.toLocaleDateString("es-ES", { month: "long", year: "numeric" });

  const primerDia = new Date(year, month, 1);
  const diasEnMes = new Date(year, month + 1, 0).getDate();
  const offset = (primerDia.getDay() + 6) % 7;

  const grid = document.getElementById("grid-calendario");
  grid.innerHTML = "";

  for (let i = 0; i < offset; i++) {
    grid.innerHTML += '<div class="h-14 sm:h-20 bg-slate-50/50 rounded-lg"></div>';
  }

  for (let dia = 1; dia <= diasEnMes; dia++) {
    const fechaStr = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(dia).padStart(2, "0");
    const eventosDia = eventos.filter(function (e) {
      if (e.fecha_fin) return fechaStr >= e.fecha_inicio && fechaStr <= e.fecha_fin;
      return e.fecha_inicio === fechaStr;
    });

    const tieneEventos = eventosDia.length > 0;
    const claseCelda = tieneEventos
      ? "border-indigo-300 bg-indigo-50/60 hover:bg-indigo-100"
      : "border-slate-100 hover:bg-slate-50";
    const claseNum = tieneEventos ? "text-indigo-700" : "text-slate-600";
    const badge = tieneEventos
      ? '<span class="text-xs font-bold bg-indigo-600 text-white rounded-full px-1.5 py-0.5 self-end">' + eventosDia.length + '</span>'
      : "";

    grid.innerHTML +=
      '<button onclick="verDia(\'' + fechaStr + '\')" class="h-14 sm:h-20 p-1.5 rounded-lg border text-left flex flex-col justify-between transition ' + claseCelda + '">' +
        '<span class="text-xs sm:text-sm font-semibold ' + claseNum + '">' + dia + '</span>' +
        badge +
      '</button>';
  }
}

function verDia(fechaStr) {
  const filtrados = todosLosEventos.filter(function (e) {
    const pasaCat = !categoriaActual || normalizarTexto(e.categoria) === normalizarTexto(categoriaActual);
    const pasaFecha = e.fecha_fin ? (fechaStr >= e.fecha_inicio && fechaStr <= e.fecha_fin) : e.fecha_inicio === fechaStr;
    return pasaCat && pasaFecha;
  });

  const detalle = document.getElementById("detalle-dia-calendario");
  if (!filtrados.length) {
    detalle.innerHTML = '<p class="text-sm text-slate-500">No hay eventos registrados el ' + formatearFecha(fechaStr) + '.</p>';
    return;
  }
  detalle.innerHTML =
    '<h3 class="font-bold text-slate-800 capitalize mb-3">Eventos del ' + formatearFecha(fechaStr) + '</h3>' +
    '<div class="space-y-4">' + filtrados.map(tarjetaEventoHTML).join("") + '</div>';
}

function abrirModal(url) {
  document.getElementById("img-modal").src = url;
  document.getElementById("modal-cartel").classList.remove("hidden");
  document.getElementById("modal-cartel").classList.add("flex");
}

function cerrarModal() {
  document.getElementById("modal-cartel").classList.add("hidden");
  document.getElementById("modal-cartel").classList.remove("flex");
}

cargarEventos();
