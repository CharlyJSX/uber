# Ruta Urbana

Demo de una aplicación de solicitud de viajes hecha con Node.js, Express, HTML,
CSS y JavaScript. Permite buscar direcciones, elegir puntos directamente en el
mapa, obtener una ruta estimada en auto y consultar distancia y duración.

<img width="1366" height="673" alt="Captura de pantalla de 2026-11-30 10-11-12" src="https://github.com/user-attachments/assets/e249ce7f-0465-49c3-a4b3-22fb78260f79" />



## Requisitos

- Node.js 18 o posterior.
- Conexión a Internet para cargar el mapa y consultar los servicios gratuitos.

## Ejecutar

```bash
npm install
npm run dev
```

Abre <http://localhost:3000>. Para iniciar sin modo de recarga automática, usa
`npm start`.

## Servicios utilizados

- [Leaflet](https://leafletjs.com/) y mosaicos de [OpenStreetMap](https://www.openstreetmap.org/).
- [Nominatim](https://nominatim.org/) para buscar direcciones. Las consultas se
  limitan a una por segundo para respetar su política de uso.
- [OSRM](https://project-osrm.org/) para calcular rutas en auto.
- Express es la única dependencia de Node.js; los demás recursos son gratuitos
  y se cargan desde sus servicios públicos.

Estos servicios públicos son adecuados para una demo o pruebas personales, no
ofrecen garantía de disponibilidad y tienen políticas y límites de uso. Para
un producto real, revisa sus términos y usa proveedores/infraestructura
adecuados. Esta aplicación no autentica usuarios, despacha conductores ni
procesa pagos.
