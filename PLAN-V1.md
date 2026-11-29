# Plan v1.0.0 (rama `claude/v1-diseno`)

Objetivo: lanzar en ~1 semana. Todo se prueba primero en la vista previa de esta rama.

## 1. Cuentas vinculadas (guardar progreso y entrar desde varios dispositivos)
Hoy el progreso vive en `localStorage` del dispositivo; Vercel no trae proveedor de inicio de sesión, así que se arma con funciones en `api/`:
- **Inicio de sesión:** Google (OAuth, el más rápido para el jugador) + enlace mágico por correo como alternativa. Sin contraseñas propias.
- **Sesión:** cookie firmada (JWT con secreto en variable de entorno); se valida en cada función de `api/`.
- **Almacenamiento:** pasar de Blob a una base de datos del Marketplace de Vercel (Neon Postgres u Upstash Redis, ambas con plan gratis). Blob queda para archivos.
- **Vincular sin perder progreso:** el jugador toca «Vincular cuenta» → se inicia sesión → el servidor **fusiona** el progreso local con el de la cuenta (nivel más alto, mejores marcas, más estrellas, unión de cosméticos comprados, monedas = máximo). Nunca se borra lo local sin que la fusión salga bien.
- **Seguir jugando sin cuenta:** la cuenta es opcional; sin ella funciona igual que hoy.
- Pendiente: política de privacidad corta (correo, apodo, progreso) y borrar cuenta.

## 2. Mini red social (en etapas)
1. **Perfil público:** apodo, personaje con sus cosméticos, estrellas, último nivel jugado.
2. **Rankings:** mejores de la semana y de todos los tiempos (con muñequito de cada uno).
3. **Marca por nivel:** en cada nivel, la mejor marca global; poder superar a cualquiera sin agregarlo.
4. **Seguir jugadores:** lista de seguidos y su avance.
5. **Moderación:** lista de palabras prohibidas para apodos y buzón (es/en), reportar perfil, panel en modo desarrollador. Chat grupal queda **fuera** de la v1.
- Costo: cada ranking se calcula en la base de datos con índices y caché corta (60 s) para no pagar por cada visita.

## 3. Mapas y niveles
Niveles agrupados en **mapas** (no solo fácil/medio/difícil): muy fácil → normal → intermedio → difícil → **extremo** (tope inicial). Se añaden mapas durante el lanzamiento. Distribución detallada por decidir.

## 4. Rendimiento y calidad
- Ya hecho: calidad gráfica en Ajustes (Automática, Baja, Media, Alta, Máxima); arreglo del parpadeo de líneas del mapa 3D (capas del camino con desplazamiento de profundidad, plano cercano más lejos y suelo separado de la rejilla).
- Por hacer: medir con Chromium (CPU limitada, tamaños de teléfono, tablet y PC) y tabla de resultados; ajustar texturas y resolución por perfil; probar en la tablet del dueño.
- Servidor: medir uso en Vercel y base de datos; si hay muchos jugadores, evaluar Vercel Pro u otra plataforma.

## 5. Interfaz pendiente en el mapa
- «Continuar» arriba en el celular.
- Mapa que se arrastra agarrando un punto (con inercia).
- Tutorial/historia con manos 3D (después de lo anterior).

## 6. Lanzamiento
Cuentas en redes, videos con el otro entorno (y voces con Sol), pósters, imágenes y carruseles; ventana de «novedades de la versión». App instalable de tienda (iOS/Android) queda para una versión posterior (~v3).

## Orden propuesto
1. Calidad + arreglo del mapa (hecho) → probar en la tablet.
2. «Continuar» arriba y arrastre del mapa.
3. Cuentas (inicio de sesión + fusión de progreso).
4. Perfil, rankings y marcas por nivel + moderación.
5. Contenido de mapas y niveles; tutorial.
6. Publicidad y lanzamiento.
