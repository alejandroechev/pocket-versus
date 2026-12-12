# Versus

[Descargar Versus para Android](https://github.com/alejandroechev/pocket-versus/releases/latest/download/Versus.apk). Tres juegos sin conexión contra la máquina. Cada juego conserva su propia partida.

- **Cribbage:** partidas a 121, cuna alterna, corte, cuenta hasta 31 y puntuación automática de las manos. El rival elige descartes con una estimación de valor esperado y busca puntos durante el juego.
- **Go 9×9:** juegas con negras. Capturas por libertades, sin suicidio ni repetición de posición, dos pases para terminar, puntuación por área y komi de 6,5. Captura las piedras muertas antes de pasar. El rival local prioriza capturas, rescates y amenazas; no es un motor de torneo.
- **Las cuatro balizas:** campaña original de construcción de mazos. Gana combates por daño o carga, anticipa el próximo ataque y mejora el mazo entre encuentros. No es una adaptación oficial de ningún videojuego.

Interfaz en español, JavaScript sin dependencias de ejecución, Rust y Tauri v2. `npm test` comprueba reglas y partidas completas. Para vista previa: `python3 -m http.server 8000 --directory web`. Para desarrollo Android: instala los [requisitos de Tauri](https://v2.tauri.app/start/prerequisites/), ejecuta `npm ci`, `npm run tauri -- android init` y `npm run tauri -- android dev`.

Las etiquetas de versión activan la compilación, firma y publicación de un APK universal y su suma SHA-256. Conserva la clave de firma fuera del repositorio para poder actualizar la instalación.
