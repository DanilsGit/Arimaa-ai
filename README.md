# Arimaa AI

## Versión web

Con Docker y Docker Compose instalados, ejecuta desde esta carpeta:

```powershell
docker compose up -d --build
```

Abre http://localhost:8000. Para detenerlo, ejecuta `docker compose down`. Las partidas se guardan en memoria y se pierden al reiniciar el servidor. El servidor conserva como máximo 128 partidas y descarta la más antigua al superar ese límite.

La IA y las reglas se ejecutan en el servidor; el navegador muestra el tablero y envía las acciones a la API. El servidor usa un único proceso para conservar el estado en memoria. El cálculo de la IA se serializa, por lo que otras acciones pueden esperar mientras piensa.

Para una galería con varios proyectos se puede usar el `Dockerfile` desde el Compose principal mediante `build: ./ruta/Arimaa-ai`; también es posible incluir este `compose.yaml` con `include`, si la versión de Compose lo admite. Ajusta puertos y proxy inverso según la VM. El Compose de este repositorio sirve para probar el juego por separado.

### Integración en la galería

Cada proyecto puede mantener su propio Compose y el archivo general puede incluirlos, por ejemplo:

```yaml
include:
  - path: ./Arimaa-ai/compose.yaml
  # - path: ./otro-proyecto/compose.yaml
```

La ruta se interpreta desde el archivo general; las rutas de construcción del proyecto incluido se resuelven desde su propio directorio. Los nombres de los servicios incluidos deben ser únicos. Para revisar la configuración combinada antes de iniciarla, ejecuta `docker compose config` desde la carpeta del archivo general. Hay un ejemplo ejecutable en `compose.gallery.example.yaml`.

Arimaa sirve el frontend y la API desde el mismo servicio `arimaa`, en el puerto interno 8000. Por defecto publica `127.0.0.1:8000`; puedes cambiar el puerto con `ARIMAA_PORT` y la dirección con `ARIMAA_BIND_ADDRESS`. Si el proxy inverso corre en otro contenedor del mismo proyecto Compose, puede acceder a `http://arimaa:8000` por la red compartida; si corre en la VM, puede usar `http://127.0.0.1:8000`. Configura el dominio y HTTPS en el proxy. Es más sencillo publicar este proyecto en un subdominio propio; usar un subdirectorio requiere configurar las rutas del proxy y de la aplicación.

## Versión de escritorio

Juego de Arimaa para Windows con un oponente controlado por IA.

## Instalación y ejecución

Desde PowerShell, en la carpeta del proyecto, instala las dependencias con el mismo intérprete de Python que usarás para ejecutar el juego:

```powershell
python -m pip install -r requirements.txt
python core.py
```

Se ha comprobado el arranque con Python 3.14 en Windows. El paquete `pygame-ce` proporciona el módulo `pygame` usado por el código. Ejecuta el juego desde la carpeta del proyecto para que encuentre las imágenes.

En la partida, selecciona una pieza dorada y después una casilla válida. Puedes usar el botón «Pasar Turno» para terminar tu turno y dejar que juegue la IA.
