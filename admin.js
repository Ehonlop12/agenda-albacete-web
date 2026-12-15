const API_URL = "https://agenda-albacete-backend.onrender.com";

let adminToken = new URLSearchParams(window.location.search).get("token") || localStorage.getItem("ab_admin_token") || "";
let eventosCargados = [];

function iniciar() {
  if (adminToken) {
    localStorage.setItem("ab_admin_token", adminToken);
    document.getElementById("caja-login").classList.add("hidden");
    document.getElementById("panel-eventos").classList.remove("hidden");
    cargarEventosAdmin();
  }
}

function guardarToken() {
  const val = document.getElementById("input-token").value.trim();
  if (!val) return;
  adminToken = val;
  iniciar();
}

function cerrarSesion() {
  localStorage.removeItem("ab_admin_token");
  adminToken = "";
  document.getElementById("caja-login").classList.remove("hidden");
  document.getElementById("panel-eventos").classList.add("hidden");
}

async function cargarEventosAdmin() {
  const contenedor = document.getElementById("lista-admin");
  contenedor.innerHTML = '<p class="text-slate-500 py-6 text-center">Cargando eventos...</p>';
  try {
    const res = await fetch(API_URL + "/eventos");
    eventosCargados = await res.json();
    if (!eventosCargados.length) {
      contenedor.innerHTML = '<p class="text-slate-500 py-6 text-center">No hay eventos publicados ahora mismo.</p>';
      return;
    }
    contenedor.innerHTML = eventosCargados.map(function (ev, idx) {
      const horaTxt = ev.hora_inicio ? " · " + ev.hora_inicio.slice(0, 5) + "h" : "";
      const precioTxt = ev.precio || "Consultar";
      const tituloLimpio = ev.titulo.replace(/'/g, "");
      return (
        '<div id="card-' + ev.id + '" class="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">' +
          '<div>' +
            '<span class="text-xs font-bold text-indigo-600 uppercase">' + ev.fecha_inicio + horaTxt + '</span>' +
            '<h3 class="text-lg font-bold text-slate-900 mt-1">' + ev.titulo + '</h3>' +
            '<p class="text-sm text-slate-600">' + ev.recinto + ' · <span class="text-emerald-700 font-medium">' + precioTxt + '</span></p>' +
          '</div>' +
          '<div class="flex gap-2 shrink-0">' +
            '<button onclick="abrirModalEditar(' + idx + ')" class="px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm shadow-sm">' +
              'Editar' +
            '</button>' +
            '<button onclick="borrarEvento(\'' + ev.id + '\', \'' + tituloLimpio + '\')" class="px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm shadow-sm">' +
              'Borrar' +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }).join("");
  } catch (e) {
    contenedor.innerHTML = '<p class="text-red-600 text-center">Error al conectar con el servidor.</p>';
  }
}

function abrirModalEditar(idx) {
  const ev = eventosCargados[idx];
  document.getElementById("edit-id").value = ev.id;
  document.getElementById("edit-titulo").value = ev.titulo || "";
  document.getElementById("edit-categoria").value = ev.categoria || "Otros";
  document.getElementById("edit-precio").value = ev.precio || "";
  document.getElementById("edit-fecha-inicio").value = ev.fecha_inicio || "";
  document.getElementById("edit-fecha-fin").value = ev.fecha_fin || "";
  document.getElementById("edit-hora").value = ev.hora_inicio ? ev.hora_inicio.slice(0, 5) : "";
  document.getElementById("edit-recinto").value = ev.recinto || "";
  document.getElementById("edit-direccion").value = ev.direccion || "";
  document.getElementById("edit-descripcion").value = ev.descripcion_corta || "";

  document.getElementById("modal-editar").classList.remove("hidden");
  document.getElementById("modal-editar").classList.add("flex");
}

function cerrarModalEditar() {
  document.getElementById("modal-editar").classList.add("hidden");
  document.getElementById("modal-editar").classList.remove("flex");
}

async function guardarEdicion() {
  const id = document.getElementById("edit-id").value;
  const fechaFin = document.getElementById("edit-fecha-fin").value;
  const hora = document.getElementById("edit-hora").value;

  const payload = {
    titulo: document.getElementById("edit-titulo").value.trim(),
    categoria: document.getElementById("edit-categoria").value,
    precio: document.getElementById("edit-precio").value.trim() || "Consultar",
    fecha_inicio: document.getElementById("edit-fecha-inicio").value,
    fecha_fin: fechaFin ? fechaFin : null,
    hora_inicio: hora ? hora + ":00" : null,
    recinto: document.getElementById("edit-recinto").value.trim(),
    direccion: document.getElementById("edit-direccion").value.trim() || null,
    descripcion_corta: document.getElementById("edit-descripcion").value.trim()
  };

  try {
    const res = await fetch(API_URL + "/eventos/" + id, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-admin-token": adminToken
      },
      body: JSON.stringify(payload)
    });

    if (res.status === 401) {
      alert("La clave de administradora no es correcta.");
      cerrarModalEditar();
      cerrarSesion();
      return;
    }

    if (res.ok) {
      cerrarModalEditar();
      cargarEventosAdmin();
    } else {
      alert("Error al guardar los cambios. Revisa que la fecha y el título estén completos.");
    }
  } catch (e) {
    alert("Error de conexión al guardar.");
  }
}

async function borrarEvento(id, titulo) {
  if (!confirm('¿Seguro que quieres quitar "' + titulo + '" de la agenda?')) return;
  try {
    const res = await fetch(API_URL + "/eventos/" + id, {
      method: "DELETE",
      headers: { "x-admin-token": adminToken }
    });
    if (res.status === 401) {
      alert("La clave de administradora no es correcta.");
      cerrarSesion();
      return;
    }
    if (res.ok) {
      document.getElementById("card-" + id).remove();
    }
  } catch (e) {
    alert("No se pudo borrar el evento. Inténtalo de nuevo.");
  }
}

iniciar();
