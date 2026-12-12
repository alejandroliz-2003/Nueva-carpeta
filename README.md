# Aula

Aplicación local en español para que un docente organice entregas, revise trabajos con rúbricas y registre calificaciones sobre 10. Incluye un portal de demostración para alumnos y un asistente opcional de OpenAI.

**Puedes probar el flujo completo de entrega y revisión manual sin una clave de API.** El panel docente no requiere inicio de sesión y la base de datos no está cifrada. Usa datos ficticios y mantén ambos servicios en tu equipo.

## Inicio rápido

Necesitas **Node.js 26**, **npm** y un navegador. Si ya tienes el repositorio, ejecuta los dos últimos comandos desde la raíz del proyecto.

```sh
git clone https://github.com/alejandroliz-2003/Nueva-carpeta.git
cd Nueva-carpeta
npm ci
npm start
```

Con la configuración predeterminada, Aula crea `aula.sqlite`, carga entregas de ejemplo si no hay ninguna y habilita dos interfaces.

| Interfaz | Dirección local | Acceso |
| --- | --- | --- |
| Panel docente | [127.0.0.1:3100](http://127.0.0.1:3100) | Directo |
| Portal de alumnos | [127.0.0.1:3101](http://127.0.0.1:3101) | Usuario `sofia` o `diego` y contraseña `aula123` |

Mantén la terminal abierta mientras usas Aula. Para detener ambos servicios, pulsa **Ctrl+C**. Las sesiones de alumnos caducan a las ocho horas o al reiniciar el servidor. Las entregas y revisiones permanecen en SQLite.

## Panel de Deska y acciones docentes

1. Ejecuta `npm start` en el puerto predeterminado 3100. El servidor genera `deska-panel/resumen.json` con estadísticas agregadas y comprueba los cambios cada cinco segundos.
2. En Deska, abre **Paneles → Crear un panel**, carga la carpeta `deska-panel` y selecciona **Agregar al lienzo**. Pulsa **Actualizar** para consultar el último resumen.
3. Elige **Evaluar pendientes**, **Generar reporte** o **Preparar clase**. Copia la dirección que muestra el panel en tu navegador o abre [Acciones docentes](http://127.0.0.1:3100/acciones.html).
4. Selecciona grupo y materia. La evaluación por lote propone notas sin guardarlas. El reporte y la clase usan hasta 40 entregas revisadas recientes. Para guardar una revisión individual, vuelve al panel docente y abre la entrega.

Las acciones de IA requieren `OPENAI_API_KEY` en el servidor local y pueden generar cargos. Usa datos ficticios. El archivo de resumen queda en tu equipo y se excluye de Git. Si compartes la carpeta del panel, omite ese archivo.

## Tu primera revisión

1. Abre el portal de alumnos e inicia sesión como `sofia` (Sofía Martínez, 3° A) o `diego` (Diego Hernández, 3° B).
2. Selecciona **Suma con procedimiento** y envía una respuesta. Cada envío crea una entrega independiente.
3. Abre o recarga el panel docente, localiza la entrega y revisa la respuesta.
4. Escribe los comentarios, asigna una calificación de 0 a 10 y pulsa **Guardar revisión**.
5. Vuelve al portal con la misma cuenta y recarga la página para consultar el resultado.

Para crear otra actividad, usa **Publicar tarea** en el panel docente. La publicación llega a las dos cuentas de demostración. También puedes registrar un trabajo directamente con **Nueva entrega**, incluso con el portal desactivado.

### Rúbricas y archivos

En **Rúbricas**, guarda un documento con los criterios y sus ponderaciones. Puedes asociarlo a una tarea o seleccionarlo al registrar una entrega. La respuesta puede incluir texto, un archivo o ambos.

| Tipo | Extensiones | Límites por archivo |
| --- | --- | --- |
| Documento | `.pdf` | 8 MB |
| Imagen | `.jpg`, `.jpeg`, `.png`, `.webp` | 8 MB |
| Texto UTF-8 | `.txt`, `.md`, `.csv` | 8 MB y 50 000 caracteres |

Para practicar, usa [criterios.pdf](ejemplos/criterios.pdf) como rúbrica y elige una respuesta en [PDF](ejemplos/respuesta.pdf), [PNG](ejemplos/respuesta.png) o [texto](ejemplos/respuesta.txt).

## Configuración

`npm start` carga el archivo opcional `.env` desde la raíz del proyecto. Reinicia el servidor después de editarlo.

| Variable | Valor predeterminado | Función |
| --- | --- | --- |
| `PORT` | `3100` | Puerto del panel docente. |
| `DEMO` | Activado si se omite | `0` evita la carga de entregas ficticias y desactiva el inicio automático del portal. |
| `STUDENT_PORT` | `3101` si `PORT=3100` y la demostración está activa, en otro caso `0` | `0` desactiva el portal. Un puerto explícito distinto del docente lo habilita incluso con `DEMO=0`. |
| `DB_FILE` | `aula.sqlite` | Ruta del archivo SQLite compartido por ambas interfaces. |
| `OPENAI_API_KEY` | Sin clave | Habilita las consultas a OpenAI y la evaluación asistida. |
| `OPENAI_MODEL` | `gpt-4.1-mini` | Modelo utilizado para el chat y las propuestas de evaluación. |

### Empezar con una base vacía

Crea o edita `.env` y elige un nombre de archivo que aún no exista.

```dotenv
DEMO=0
STUDENT_PORT=0
DB_FILE=clase.sqlite
```

Cambiar `DEMO` conserva los registros existentes. Para recuperar la demostración original, elimina estas tres líneas y reinicia el servidor.

### Asistente y evaluación con OpenAI

Sin clave, el asistente local puede resumir el progreso, contar pendientes por materia y señalar la entrega pendiente más antigua. Los cálculos abarcan todas las entregas, aunque hayas filtrado la lista.

Para activar OpenAI, agrega esta línea a `.env`, sustituye el valor por tu clave y reinicia Aula.

```dotenv
OPENAI_API_KEY=tu_clave_aqui
```

Con **Calificar con IA**, el servidor calcula una propuesta sobre 10 a partir de los puntos por criterio. Comprueba las evidencias, los máximos y la puntuación. **Usar propuesta y editar** reemplaza la nota y los comentarios del borrador. **Guardar revisión** confirma los cambios.

> Las consultas a OpenAI pueden generar cargos. El chat general envía estadísticas globales, la pregunta y hasta seis elementos del historial. Las consultas sobre una entrega pueden incluir el título, los criterios, la respuesta y los archivos asociados. Anonimiza el contenido antes de usar estas funciones.

## Datos y seguridad

- Ambos servicios escuchan en `127.0.0.1`. Evita exponerlos a internet. Las dos cuentas de alumnos tienen credenciales fijas de demostración.
- SQLite guarda también los archivos adjuntos. Para evitar la sincronización en la nube, configura `DB_FILE` con una ruta absoluta fuera de carpetas sincronizadas.
- Aula identifica a cada alumno por nombre y grupo. Si dos personas del mismo grupo comparten nombre, usa identificadores distintos para separar sus historiales.
- Git ignora `.env` y los archivos `*.sqlite*`. Si cambias la extensión de la base, comprueba que la nueva ruta quede excluida antes de hacer un commit.

## Pruebas

Las tres suites locales usan Playwright, Chromium y bases SQLite en memoria. Instala Chromium una vez después de ejecutar `npm ci`.

```sh
npx playwright install chromium
npm test
node test-files.js
node test-students.js
```

| Comando | Cobertura | Puertos |
| --- | --- | --- |
| `npm test` | Panel docente en escritorio y móvil | `3109` |
| `node test-files.js` | Rúbricas, archivos y validaciones | `3112` |
| `node test-students.js` | Publicación, acceso de alumnos, envío y revisión | `3120`, `3121` |

La prueba opcional con OpenAI requiere una clave en `.env` y realiza **tres consultas facturables** con ejemplos ficticios.

```sh
node --env-file=.env test-files.js --live
```

## Estructura del proyecto

Aula usa Node.js, Express 5 y SQLite mediante `node:sqlite`. El navegador carga HTML, CSS y JavaScript directamente, sin un paso de compilación.

| Ruta | Responsabilidad |
| --- | --- |
| [server.js](server.js) | Inicio del servidor, persistencia, API docente y chat. |
| [grading.js](grading.js) | Rúbricas, validación de archivos, descargas y evaluación asistida. |
| [students.js](students.js) | Cuentas de demostración, sesiones, tareas y envíos. |
| [public/](public/) | Interfaz docente, gestión de materiales y publicación de tareas. |
| [student/](student/) | Interfaz del alumno. |
| [ejemplos/](ejemplos/) | Documentos ficticios para probar la revisión. |

## Licencia

El proyecto declara la licencia ISC en [package.json](package.json).
