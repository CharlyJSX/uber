const express = require("express");
const path = require("node:path");

const app = express();
const port = Number(process.env.PORT) || 3000;
const publicDirectory = path.join(__dirname, "public");

app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));
app.use(express.static(publicDirectory));

function isCoordinatePair(value) {
  if (typeof value !== "string") return false;
  const parts = value.split(",").map(Number);
  return (
    parts.length === 2 &&
    parts.every(Number.isFinite) &&
    Math.abs(parts[0]) <= 180 &&
    Math.abs(parts[1]) <= 90
  );
}

let lastGeocodeRequest = 0;
let geocodeQueue = Promise.resolve();

function requestGeocode(url) {
  const queuedRequest = geocodeQueue.then(async () => {
    const wait = Math.max(0, 1000 - (Date.now() - lastGeocodeRequest));
    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }

    lastGeocodeRequest = Date.now();
    return fetch(url, {
      headers: {
        "User-Agent": "RutaUrbana/1.0 (demo de viajes)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10000),
    });
  });

  geocodeQueue = queuedRequest.then(
    () => undefined,
    () => undefined,
  );
  return queuedRequest;
}

app.get("/api/geocode", async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (query.length < 3 || query.length > 200) {
    return res.status(400).json({
      error: "Escribe una dirección de entre 3 y 200 caracteres.",
    });
  }

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.search = new URLSearchParams({
      q: query,
      format: "jsonv2",
      limit: "5",
      addressdetails: "1",
    }).toString();

    const response = await requestGeocode(url);
    if (!response.ok) {
      return res.status(502).json({ error: "No se pudo buscar la dirección." });
    }

    const results = await response.json();
    return res.json(
      results.map((item) => ({
        name: item.display_name,
        lat: Number(item.lat),
        lon: Number(item.lon),
      })),
    );
  } catch (error) {
    console.error("Geocoding request failed:", error);
    return res.status(502).json({
      error: "El servicio de direcciones no está disponible. Inténtalo de nuevo.",
    });
  }
});

app.get("/api/route", async (req, res) => {
  const { start, end } = req.query;
  if (!isCoordinatePair(start) || !isCoordinatePair(end)) {
    return res.status(400).json({ error: "Las coordenadas no son válidas." });
  }

  try {
    const response = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${start};${end}?overview=full&geometries=geojson`,
      { signal: AbortSignal.timeout(15000) },
    );

    if (!response.ok) {
      return res.status(502).json({ error: "No se pudo calcular la ruta." });
    }

    const data = await response.json();
    const route = data.routes?.[0];
    if (!route || data.code !== "Ok") {
      return res.status(404).json({
        error: "No encontramos una ruta en auto entre esos puntos.",
      });
    }

    return res.json({
      distance: route.distance,
      duration: route.duration,
      geometry: route.geometry,
    });
  } catch (error) {
    console.error("Route request failed:", error);
    return res.status(502).json({
      error: "El servicio de rutas no está disponible. Inténtalo de nuevo.",
    });
  }
});

app.listen(port, () => {
  console.log(`Ruta Urbana disponible en http://localhost:${port}`);
});
