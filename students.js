const express = require("express"),
  { randomUUID } = require("node:crypto");
module.exports = function students({ teacher, db, insert, grading, port }) {
  const app = express(),
    sessions = new Map();
  const accounts = {
    sofia: ["Sofía Martínez", "3° A"],
    diego: ["Diego Hernández", "3° B"],
  };
  db.exec(`CREATE TABLE IF NOT EXISTS assignments(id INTEGER PRIMARY KEY,title TEXT,subject TEXT,prompt TEXT,rubricId INTEGER REFERENCES rubrics);
CREATE TABLE IF NOT EXISTS deliveries(submission INTEGER PRIMARY KEY REFERENCES submissions,assignment INTEGER REFERENCES assignments);
INSERT OR IGNORE INTO assignments VALUES(1,'Suma con procedimiento','Matemáticas','Resuelve 2 + 3. Explica cómo llegaste al resultado. Resultado correcto: 6 puntos. Procedimiento: 4 puntos.',NULL);`);
  const assignments = () =>
    db
      .prepare(
        "SELECT a.*,r.label FROM assignments a LEFT JOIN rubrics r ON a.rubricId=r.id ORDER BY a.id DESC",
      )
      .all();
  teacher.get("/assignments", (q, r) => r.json(assignments()));
  teacher.post("/assignments", (q, r) => {
    const { title, subject, prompt, rubricId } = q.body;
    if (
      [title, subject, prompt].some(
        (x, i) =>
          typeof x !== "string" || !x.trim() || x.length > [150, 80, 2000][i],
      ) ||
      (rubricId &&
        !db.prepare("SELECT id FROM rubrics WHERE id=?").get(rubricId))
    )
      return r.status(400).json("Revisa los datos de la tarea.");
    db.prepare(
      "INSERT INTO assignments(title,subject,prompt,rubricId) VALUES(?,?,?,?)",
    ).run(title.trim(), subject.trim(), prompt.trim(), rubricId || null);
    r.json(true);
  });
  app.use((q, r, next) => {
    r.set("Cache-Control", "no-store");
    if (
      !["localhost:" + port, "127.0.0.1:" + port].includes(q.headers.host) ||
      (q.method !== "GET" &&
        (!q.is("application/json") ||
          q.headers.origin !== "http://" + q.headers.host))
    )
      return r.sendStatus(403);
    next();
  });
  app.use(
    express.static(__dirname + "/student"),
    express.json({ limit: "12mb" }),
  );
  for (let [url, path] of Object.entries({
    "/style.css": "public/style.css",
    "/icons.js": "node_modules/lucide/dist/umd/lucide.min.js",
    "/font":
      "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  }))
    app.get(url, (q, r) => r.sendFile(__dirname + "/" + path));
  app.post("/login", (q, r) => {
    const user = String(q.body.user).trim().toLowerCase();
    if (!Object.hasOwn(accounts, user) || q.body.password !== "aula123")
      return r.status(401).json("Usuario o contraseña incorrectos.");
    let [name, grp] = accounts[user];
    let token = randomUUID();
    sessions.set(token, { name, grp, expires: Date.now() + 8 * 3600000 });
    r.json(token);
  });
  app.use((q, r, next) => {
    let token = q.get("Authorization")?.slice(7),
      account = sessions.get(token);
    if (!account || account.expires < Date.now()) {
      sessions.delete(token);
      return r.status(401).json("Inicia sesión de nuevo.");
    }
    q.account = account;
    q.token = token;
    next();
  });
  app.post("/logout", (q, r) => {
    sessions.delete(q.token);
    r.json(true);
  });
  app.get("/me", (q, r) => {
    const { name, grp } = q.account;
    const rows = db
      .prepare(
        `SELECT s.id,t.title,t.subject,s.created,s.score,s.feedback,s.body,m.filename,d.assignment FROM students a JOIN submissions s ON s.student=a.id JOIN tasks t ON s.task=t.id LEFT JOIN materials m ON m.submission=s.id LEFT JOIN deliveries d ON d.submission=s.id WHERE a.name=? AND a.grp=? ORDER BY s.created DESC`,
      )
      .all(name, grp);
    r.json({ name, grp, rows, assignments: assignments() });
  });
  app.post("/submit", (q, r) => {
    let { assignment, body, file } = q.body;
    const task = db
      .prepare("SELECT * FROM assignments WHERE id=?")
      .get(assignment);
    if (
      !task ||
      typeof body !== "string" ||
      body.length > 20000 ||
      (!body.trim() && !file)
    )
      return r.status(400).json("Escribe una respuesta o adjunta un archivo.");
    const data = {
      ...q.account,
      title: task.title,
      subject: task.subject,
      rubric: task.prompt,
      rubricId: task.rubricId,
      body: body.trim(),
      file,
      assignment: task.id,
    };
    grading.prepare(data);
    if (task.rubricId) data.rubric += "\nInstrucciones: " + task.prompt;
    r.json(insert(data, Date.now(), null, task.id));
  });
  app.use((e, q, r, next) =>
    r
      .status(e.status || 500)
      .json(
        e.status === 400 && !e.type
          ? e.message
          : "No se pudo procesar la entrega.",
      ),
  );
  app.listen(port, "127.0.0.1", () =>
    console.log("Alumnos http://127.0.0.1:" + port),
  );
};
