# Arimaa AI

Juego de Arimaa para Windows con un oponente controlado por IA.

## Instalación y ejecución

Desde PowerShell, en la carpeta del proyecto, instala las dependencias con el mismo intérprete de Python que usarás para ejecutar el juego:

```powershell
python -m pip install -r requirements.txt
python core.py
```

Se ha comprobado el arranque con Python 3.14 en Windows. El paquete `pygame-ce` proporciona el módulo `pygame` usado por el código. Ejecuta el juego desde la carpeta del proyecto para que encuentre las imágenes.

En la partida, selecciona una pieza dorada y después una casilla válida. Puedes usar el botón «Pasar Turno» para terminar tu turno y dejar que juegue la IA.
