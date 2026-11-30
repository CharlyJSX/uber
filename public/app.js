const map = L.map("map", { zoomControl: false }).setView([19.4326, -99.1332], 12);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);
L.control.zoom({ position: "bottomright" }).addTo(map);

const state = {
  activeMode: "origin",
  origin: null,
  destination: null,
  markers: { origin: null, destination: null },
  routeLayer: null,
  routeRequest: 0,
};

const inputs = {
  origin: document.querySelector("#origin-input"),
  destination: document.querySelector("#destination-input"),
};
const notice = document.querySelector("#notice");
const resultsContainer = document.querySelector("#search-results");
const rideCard = document.querySelector("#ride-card");

function setNotice(message = "") {
  notice.textContent = message;
}

function setActiveMode(mode) {
  state.activeMode = mode;
  document.querySelectorAll(".mode-button").forEach((button) => {
    const isActive = button.dataset.mode === mode;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function updateMarker(mode, point) {
  const color = mode === "origin" ? "#147d55" : "#e79055";
  const marker = L.circleMarker([point.lat, point.lon], {
    radius: 8,
    color: "#fff",
    weight: 3,
    fillColor: color,
    fillOpacity: 1,
  });

  if (state.markers[mode]) map.removeLayer(state.markers[mode]);
  state.markers[mode] = marker.addTo(map).bindPopup(
    mode === "origin" ? "Punto de recogida" : "Destino",
  );
}

function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(seconds) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes ? `${hours} h ${remainingMinutes} min` : `${hours} h`;
}

async function updateRoute() {
  if (!state.origin || !state.destination) return;

  const requestId = ++state.routeRequest;
  setNotice("Calculando una ruta estimada…");
  rideCard.hidden = true;

  try {
    const params = new URLSearchParams({
      start: `${state.origin.lon},${state.origin.lat}`,
      end: `${state.destination.lon},${state.destination.lat}`,
    });
    const response = await fetch(`/api/route?${params}`);
    const data = await response.json();

    if (requestId !== state.routeRequest) return;
    if (!response.ok) throw new Error(data.error || "No se pudo calcular la ruta.");

    if (state.routeLayer) map.removeLayer(state.routeLayer);
    state.routeLayer = L.geoJSON(data.geometry, {
      style: { color: "#147d55", weight: 5, opacity: 0.82 },
    }).addTo(map);
    map.fitBounds(state.routeLayer.getBounds(), { padding: [55, 55], maxZoom: 15 });

    document.querySelector("#distance-value").textContent = formatDistance(data.distance);
    document.querySelector("#duration-value").textContent = formatDuration(data.duration);
    rideCard.hidden = false;
    setNotice("");
  } catch (error) {
    if (requestId === state.routeRequest) setNotice(error.message);
  }
}

function selectPoint(mode, point) {
  state[mode] = point;
  inputs[mode].value = point.name || `${point.lat.toFixed(5)}, ${point.lon.toFixed(5)}`;
  updateMarker(mode, point);
  setActiveMode(mode === "origin" ? "destination" : "origin");
  resultsContainer.replaceChildren();
  setNotice("");
  updateRoute();
}

async function searchAddress(mode) {
  const query = inputs[mode].value.trim();
  resultsContainer.replaceChildren();
  if (query.length < 3) {
    setNotice("Escribe al menos 3 caracteres para buscar.");
    return;
  }

  setNotice("Buscando direcciones…");
  try {
    const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
    const results = await response.json();
    if (!response.ok) throw new Error(results.error || "No se pudo buscar la dirección.");

    if (results.length === 0) {
      setNotice("No encontramos direcciones. Prueba con otra búsqueda.");
      return;
    }

    setNotice("Elige una dirección:");
    results.forEach((result) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "result-button";
      button.textContent = result.name;
      button.addEventListener("click", () => {
        selectPoint(mode, result);
        map.setView([result.lat, result.lon], 15);
      });
      resultsContainer.append(button);
    });
  } catch (error) {
    setNotice(error.message);
  }
}

document.querySelectorAll(".mode-button").forEach((button) => {
  button.addEventListener("click", () => setActiveMode(button.dataset.mode));
});

document.querySelectorAll(".search-button").forEach((button) => {
  const mode = button.dataset.search;
  button.addEventListener("click", () => searchAddress(mode));
});

Object.entries(inputs).forEach(([mode, input]) => {
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      searchAddress(mode);
    }
  });
});

map.on("click", (event) => {
  const mode = state.activeMode;
  selectPoint(mode, {
    lat: event.latlng.lat,
    lon: event.latlng.lng,
    name: `${event.latlng.lat.toFixed(5)}, ${event.latlng.lng.toFixed(5)}`,
  });
});

document.querySelector("#locate-button").addEventListener("click", () => {
  if (!navigator.geolocation) {
    setNotice("Tu navegador no permite obtener la ubicación.");
    return;
  }

  setNotice("Buscando tu ubicación…");
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      const point = {
        lat: coords.latitude,
        lon: coords.longitude,
        name: "Mi ubicación",
      };
      selectPoint("origin", point);
      map.setView([point.lat, point.lon], 15);
    },
    () => setNotice("No pudimos obtener tu ubicación. Revisa los permisos del navegador."),
    { enableHighAccuracy: true, timeout: 10000 },
  );
});

document.querySelector("#request-button").addEventListener("click", () => {
  setNotice("Esta demo no envía vehículos ni procesa pagos.");
});
