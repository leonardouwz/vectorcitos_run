---
name: revision-interfaz
description: Revisión obligatoria de interfaz de Vectorcitos Run. Úsala cada vez que se añada o cambie una pantalla, ventana, panel, botón o flujo visible (y antes de cada versión): entrega notas por pantalla y dispositivo, qué mejorar y qué falta.
---

# Revisión de interfaz (paso fijo al añadir algo nuevo)

1. **Registra la pantalla nueva** en `SCREENS` de `scripts/ui-audit.cjs` (una función que la abre). Si no está ahí, no se revisa.
2. **Medición automática** (con `npx vite --port 5198` en marcha). Con 4 núcleos, tres procesos a la vez:
   `node scripts/ui-audit.cjs --only=phone-small,phone,phone-large,phone-land --shots=capturas --json=a.json &`
   `node scripts/ui-audit.cjs --only=tablet-small,tablet,tablet-land --shots=capturas --json=b.json &`
   `node scripts/ui-audit.cjs --only=laptop,pc,pc-large --shots=capturas --json=c.json &`
   Da una nota de 0 a 100 por pantalla y dispositivo (desbordes, botones pequeños o tapados, fuera de pantalla, contraste) y falla si alguna baja de 90.
3. **Mira las capturas** (`capturas/*.png`, con Read) y aplica las skills `design-critique` (usabilidad, jerarquía, consistencia) y `accessibility-review` (WCAG 2.1 AA) sobre las pantallas nuevas o cambiadas.
4. **Entrega un informe corto** con: nota media y peores pantallas, qué se ve mal o confunde (con captura), qué falta (estados vacíos, error, carga, inglés, teclado/hover/foco, horizontal) y qué se corrigió.
5. Corrige, repite el paso 2 hasta que todo pase, y borra `capturas/` y los `.json` antes del commit.

Lo que la medición NO ve: texto suelto sobre el 3D, animaciones, el teclado del sistema en un móvil real y el rendimiento en GPU real. Esos se piden aparte.
