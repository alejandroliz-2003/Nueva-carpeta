# Aula

En modo de demostración, npm start abre el panel docente en http://localhost:3100 y el portal de alumnos en http://localhost:3101. Usa sofia o diego con la contraseña compartida aula123. Las sesiones duran 8 horas y se pierden al reiniciar. Publicar tarea asigna el trabajo a ambas cuentas. Cada nuevo envío crea otra entrega. El portal comparte los registros de Sofía Martínez de 3° A y Diego Hernández de 3° B. Usa solo datos ficticios. DEMO=0 desactiva el portal por defecto. Prueba completa con node test-students.js.
Aplicación local para un docente. Requiere Node 26 y npm. Ejecuta `npm ci` y `npm start`. Abre http://127.0.0.1:3100. Para detener el servidor usa Ctrl+C en la terminal que lo ejecuta.

El primer arranque crea aula.sqlite con ejemplos ficticios. Para iniciar una base vacía copia .env.example a .env, activa DB_FILE=clase.sqlite y DEMO=0 y reinicia. Usa un identificador único como nombre si dos alumnos del mismo grupo se llaman igual. La cuenta de cabecera es ilustrativa.

Para activar OpenAI configura OPENAI_API_KEY en .env y reinicia. El modelo se cambia con OPENAI_MODEL. El chat envía estadísticas globales, la pregunta y los últimos cuatro intercambios. Los filtros solo afectan a la lista. El análisis y los borradores envían título, criterios y respuesta. Evita datos personales en esos textos. Sin clave funcionan las tres consultas rápidas locales.

Sin autenticación ni cifrado de base de datos. No expongas el puerto a internet. Guarda los datos fuera de carpetas sincronizadas mediante DB_FILE con ruta absoluta. El listado carga los metadatos de todas las entregas y pagina en el navegador.

Pruebas con Chromium y SQLite en memoria mediante `npx playwright install chromium` y `npm test`.

## Revisión con archivos

En Rúbricas guarda un documento con criterios y pesos. En Nueva entrega elige la rúbrica y agrega un archivo del alumno, texto o ambos. Usa Calificar con IA y verifica los criterios, las evidencias y los máximos antes de usar la propuesta. El servidor normaliza la suma de puntos sobre 10. Usar propuesta y editar reemplaza el borrador de comentarios y nota. Guardar revisión confirma los cambios.

Cada documento se guarda en SQLite. PDF, JPG, PNG, WebP, TXT, MD o CSV, hasta 8 MB por documento y 50 000 caracteres para texto UTF-8. Las acciones de IA envían los archivos asociados y el texto a OpenAI. Usa material anonimizado.

Prueba local con node test-files.js. Para ejecutar tres consultas facturables con ejemplos ficticios usa node --env-file=.env test-files.js --live.
