# Jaque al Rey

Juego de ajedrez en 3D para chicos y grandes. `public/` es la página y `servidor/` la función y la base de las partidas en línea (Supabase).

- `public/engine.js`: reglas y rivales de 250 a 2000. El servidor usa el mismo archivo para validar cada jugada.
- `public/sf/`: Stockfish 19 (GPL-3.0), con su licencia y créditos.
- Para probar: servir `public/` con cualquier servidor de archivos.
- Las pruebas del servidor buscan `red.js` en `../../juego/`.
