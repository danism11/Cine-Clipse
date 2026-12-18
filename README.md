# 🎬 Cine-Clipse

**Una experiencia de cine online con una sala 3D interactiva.**

[**🌐 Probar la demo online**](https://cine-clipse.vercel.app/)

Cine-Clipse es un proyecto web de cine en el que puedes explorar la cartelera, descubrir películas, consultar sus detalles y reseñas, elegir horarios y asientos, y visualizar una sala de cine inmersiva en 3D. Su diseño se adapta tanto al ordenador como al móvil.

> **Proyecto de demostración:** el proceso de pago es simulado; no se realizan cobros reales.

## 📸 Capturas de pantalla

### Página principal

Una portada cinematográfica con película destacada, acceso a las reservas y navegación por la cartelera.

![Página principal de Cine-Clipse en escritorio](docs/images/portada-escritorio.webp)

### Sala de cine inmersiva en 3D

Explora la sala desde distintas perspectivas y visualiza la experiencia desde un asiento.

![Vista de la sala de cine 3D](docs/images/sala-3d.webp)

### Fichas y reseñas de películas

Consulta la sinopsis, la información de cada película y el apartado de valoraciones y comentarios.

![Ficha de película con sinopsis y reseñas](docs/images/detalle-pelicula.webp)

### Selección de horarios y butacas

Elige una sesión y selecciona tus asientos mediante un plano visual de la sala.

![Pantalla de reserva y selección de butacas](docs/images/seleccion-butacas.webp)

### Diseño adaptable a móviles

La portada y la cartelera se adaptan también a pantallas pequeñas.

<p align="center">
  <img src="docs/images/portada-movil.webp" alt="Cine-Clipse en un teléfono móvil" width="300">
</p>

## ✨ Funcionalidades

- **Cartelera y fichas de películas:** información, sinopsis, tráileres y valoraciones.
- **Sala de cine 3D:** experiencia inmersiva con diferentes perspectivas y visualización del asiento.
- **Reserva de entradas:** elección de sesión y selección visual de butacas disponibles.
- **Reseñas:** comentarios y calificaciones de películas.
- **Diseño adaptable:** experiencia para escritorio y dispositivos móviles.
- **Zona de administración:** gestión de contenido y horarios.

## 🛠️ Tecnologías

Next.js · React · Three.js · MySQL / MariaDB / PostgreSQL

## 📦 Instalación local

Las instrucciones siguientes son para quienes quieran descargar el código y ejecutarlo en su ordenador. **Para visitar la demo online no necesitas instalar nada.**

Necesitas Node.js con npm y una base vacía en MySQL, MariaDB o PostgreSQL.

1. Importa únicamente el archivo SQL de tu motor en una base vacía. Incluye las tablas y el catálogo.
2. Copia [.env.example](.env.example) a `.env.local`. Completa la conexión y usa un `NEXTAUTH_SECRET` aleatorio y privado. Conserva los nombres `MYSQL_*` para los tres motores.
3. Ejecuta `npm run dev` y abre [localhost:3000](http://localhost:3000). En una copia nueva se instalan las dependencias automáticamente.

| Motor | Archivo completo | Configuración local habitual |
| --- | --- | --- |
| MySQL | [mysql.sql](database/mysql.sql) | `MYSQL_PORT=3306` |
| MariaDB | [mariadb.sql](database/mariadb.sql) | `MYSQL_PORT=3306` |
| PostgreSQL | [postgresql.sql](database/postgresql.sql) | `DB_ENGINE=postgresql` y `MYSQL_PORT=5432` |

## Administrador local opcional

Ejecuta `npm run admin:local` en una terminal tras importar el SQL y completar `.env.local`. Introduce un correo nuevo y una contraseña propia de al menos 12 caracteres. Inicia sesión con ellos en [/login](http://localhost:3000/login). El comando solo crea cuentas nuevas en desarrollo local y no cambia los permisos de usuarios existentes.

El catálogo no incluye cuentas ni reservas. Solo se ofrecen sesiones futuras. La última del catálogo es del 19 de diciembre de 2026. Puedes añadir horarios desde administración.

Usa `localhost` o `127.0.0.1` para desarrollo en tu equipo. Ambos conectan a `127.0.0.1` sin cifrar. Usa credenciales exclusivas para esa base. Los servidores remotos y producción requieren TLS y un nombre DNS verificable. No subas `.env.local` a Git.

Si ya tenías dependencias instaladas de una versión anterior, actualízalas con `npm ci`. Para comprobar la conexión local puedes ejecutar `npm run db:check -- --dev`.

### Despliegue remoto con CA privada (no necesario para desarrollo local)

Si ejecutas el proyecto en tu ordenador con `npm run dev` y una base de datos MySQL o MariaDB (por ejemplo, XAMPP) en `localhost` o `127.0.0.1`, **no necesitas ningún certificado ni configurar `MYSQL_SSL_CA`**.

En Vercel, configura `MYSQL_SSL_CA` en las variables de **Production** del servidor. Pega el certificado público de la CA en formato PEM completo, con saltos de línea reales o escritos como `\n`. Nunca incluyas una clave privada ni uses el prefijo `NEXT_PUBLIC_`. Usa en `MYSQL_HOST` el nombre DNS cubierto por el certificado del servidor.

La variable es opcional. Si está vacía, se usa la CA del perfil local cuando existe y, en su ausencia, la confianza de Node.js. Si contiene una CA inválida, la conexión se bloquea. PostgreSQL y el desarrollo en localhost conservan su configuración.
