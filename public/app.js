const $ = (s) => document.querySelector(s),
  icon = (n) => '<i data-lucide="' + n + '"></i>',
  paint = () => lucide.createIcons(),
  esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
let rows = [],
  online = false,
  page = 0,
  tab = 0,
  view = 0,
  historyLog = [];
async function api(url, data, method = "POST") {
  const res = await fetch(
    url,
    data
      ? {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  if (!res.ok)
    throw Error(
      await res.json().catch(() => "Revisa los campos y vuelve a intentar."),
    );
  return res.json();
}
window.onunhandledrejection = (e) => alert(e.reason.message);
const button = (label, fn, cls = "") =>
  `<button class="${cls}" onclick="${fn}">${label}</button>`;
function go(i) {
  view = i;
  tab = page = 0;
  $("#options input").value = "";
  $("select").value = "";
  $("#options").hidden = i === 0;
  render();
}
async function load() {
  const info = await api("/api");
  ({ rows, online } = info);
  $("#publish").hidden = !info.studentPort;
  $("#publish").dataset.port = info.studentPort;
  $("#mode").textContent = online
    ? "OpenAI · Verifica las sugerencias"
    : "Modo local · Consultas básicas";
  let group = $("select").value;
  $("select").replaceChildren(
    new Option("Todos los grupos", ""),
    ...[...new Set(rows.map((x) => x.grp))].map((g) => new Option(g, g)),
  );
  $("select").value = group;
  render();
}
function render() {
  $("nav").innerHTML = ["Panel", "Tareas", "Alumnos"]
    .map((x, i) =>
      button(
        icon(["layout-dashboard", "notebook-text", "users"][i]) + x,
        "go(" + i + ")",
        view === i ? "active" : "",
      ),
    )
    .join("");
  $("h1").textContent = ["Panel de revisión", "Tareas", "Alumnos"][view];
  let done = rows.filter((x) => x.score !== null),
    pending = rows.length - done.length;
  $("#caption").textContent = view
    ? view === 1
      ? "Consulta las entregas de cada tarea."
      : "Consulta el historial de cada alumno."
    : pending
      ? "Tienes " + pending + " entregas pendientes de revisión."
      : "Todas las entregas están al día.";
  $("#stats").innerHTML = ["Entregas", "Pendientes", "Revisadas", "Promedio"]
    .map((label, i) => {
      let count = 0,
        sum = 0;
      let serie = rows
        .slice()
        .reverse()
        .map((x, j) => {
          if (x.score !== null) {
            count++;
            sum += x.score;
          }
          return [j + 1, j + 1 - count, count, count ? sum / count : 0][i];
        });
      let last = serie.at(-1) || 0;
      let points = serie
        .slice(-12)
        .map(
          (v, j, a) =>
            (j * 100) / Math.max(a.length - 1, 1) +
            "," +
            (34 - (30 * v) / Math.max(...a, 1)),
        )
        .join(" ");
      return `<div class="metric c${i}"><div><b>${icon(["files", "clock-3", "circle-check", "star"][i])}</b>${label}</div><strong>${i === 3 ? (done.length ? last.toFixed(1) : "—") : last}${i === 3 ? "<small>/ 10</small>" : ""}</strong><svg viewBox="0 0 100 40"><title>Evolución acumulada por orden de entrega</title><defs><linearGradient id="g${i}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon points="0,40 ${points} 100,40" fill="url(#g${i})"/><polyline points="${points}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg></div>`;
    })
    .join("");
  $(".tools h2").textContent = [
    "Entregas recientes",
    "Por tarea",
    "Por alumno",
  ][view];
  let query = $("#options input").value.toLowerCase(),
    grp = $("select").value;
  let data = rows.filter(
    (x) =>
      (!grp || grp === x.grp) &&
      [x.title, x.name, x.subject].some((v) => v.toLowerCase().includes(query)),
  );
  let sets = [
    data,
    data.filter((x) => x.score === null),
    data.filter((x) => x.score !== null),
  ];
  $("#tabs").innerHTML = ["Todas", "Pendientes", "Revisadas"]
    .map((s, i) =>
      button(
        s + " <em>" + sets[i].length + "</em>",
        "tab=" + i + ";page=0;render()",
        tab === i ? "active" : "",
      ),
    )
    .join("");
  let items = sets[tab];
  if (view)
    items.sort((a, b) =>
      (view === 1 ? a.title : a.name).localeCompare(
        view === 1 ? b.title : b.name,
        "es",
      ),
    );
  let start = page * 6;
  $("#list").innerHTML =
    '<div class="row head"><div>Alumno</div><div>Tarea</div><div>Estado</div></div>' +
    items
      .slice(start, start + 6)
      .map((x) => {
        let initial = x.name
          .split(/\s+/)
          .slice(0, 2)
          .map((v) => v[0])
          .join("");
        return button(
          `<div class="person"><span class="c${(x.student - 1) % 5}">${esc(initial)}</span><div>${esc(x.name)}<small>${esc(x.grp)}</small></div></div><div>${esc(x.title)}<small>${esc(x.subject)}</small></div><div><mark class="${x.score === null ? "c1" : "c2"}">${x.score === null ? "Pendiente" : "Revisada"}</mark></div>${icon("chevron-right")}`,
          "editRow(" + x.id + ")",
          "row",
        );
      })
      .join("") +
    (items.length ? "" : "<p>No hay entregas para esta selección.</p>");
  $("footer").innerHTML =
    `<small>${items.length ? start + 1 : 0}–${Math.min(start + 6, items.length)} de ${items.length} entregas</small><button aria-label="Anterior" onclick="page--;render()" ${page ? "" : "disabled"}>${icon("chevron-left")}</button><button aria-label="Siguiente" onclick="page++;render()" ${start + 6 >= items.length ? "disabled" : ""}>${icon("chevron-right")}</button>`;
  paint();
}
$("#options").oninput = () => {
  page = 0;
  render();
};
$("#search").onclick = () => {
  $("#options").hidden = false;
  $("#options input").focus();
};
$("#filters").onclick = () => {
  if (!$("#options").hidden) {
    $("select").value = "";
    $("#options input").value = "";
    page = 0;
    render();
  }
  $("#options").hidden = !$("#options").hidden;
};
$("#add").onclick = () => editRow();
async function editRow(id) {
  let x = id ? await api("/api/" + id) : {},
    form = $("#edit");
  form.innerHTML =
    '<div class="bar"><h2>' +
    (id ? "Revisar entrega" : "Nueva entrega") +
    '</h2><button type="button" aria-label="Cerrar" onclick="this.closest(\'dialog\').close()">' +
    icon("x") +
    "</button></div>" +
    (id
      ? `
<h3>${esc(x.title)}</h3>${esc(x.name)} · ${esc(x.grp)} · ${esc(x.subject)}
<label>Criterios</label>${x.rubricId ? download("rubric", x.rubricId, x.rubric) : esc(x.rubric)}<label>Respuesta</label><p>${x.filename ? download("submission", id, x.filename) + "<br>" : ""}${esc(x.body)}</p>
<div class="actions"><button type="button" id="grade">Calificar con IA</button><button type="button" id="analyse">${icon("sparkles")}Analizar criterios</button><button type="button" id="draft">Sugerir comentario</button></div><small>${online ? "Estas acciones envían título, criterios, respuesta y archivos adjuntos a OpenAI." : "Activa OPENAI_API_KEY en .env para usar IA."}</small><p id="output"></p>
<label>Comentarios<textarea name="feedback" maxlength="10000">${esc(x.feedback)}</textarea></label><label>Calificación sobre 10<input required type="number" step="0.1" min="0" max="10" name="score" value="${x.score ?? ""}"></label>`
      : [
          "Alumno",
          "Grupo",
          "Tarea",
          "Materia",
          "Criterios de evaluación",
          "Respuesta del alumno",
        ]
          .map((s, i) => {
            let attr =
              ' required name="' +
              ["name", "grp", "title", "subject", "rubric", "body"][i] +
              '" maxlength="' +
              [100, 40, 150, 80, 2000, 20000][i] +
              '"';
            return (
              "<label>" +
              s +
              (i < 4
                ? "<input" + attr + ">"
                : "<textarea" + attr + "></textarea>") +
              "</label>"
            );
          })
          .join("")) +
    '<button class="primary">' +
    (id ? "Guardar revisión" : "Registrar entrega") +
    "</button>";
  if (!id) await setupNew(form);
  if (id)
    for (let b of form.querySelectorAll(".actions button")) {
      b.disabled = !online;
      if (b.id === "grade") {
        b.onclick = () => grade(id, b);
        continue;
      }
      b.onclick = async () => {
        let out = $("#output");
        out.textContent = "Consultando…";
        b.disabled = true;
        try {
          let answer = await api("/chat", {
            id,
            message:
              b.id === "analyse"
                ? "Contrasta cada criterio con evidencia de la respuesta"
                : "Redacta un comentario breve para el estudiante con un acierto y una mejora concreta.",
          });
          out.textContent = answer;
          if (b.id === "draft" && b.isConnected) {
            let use = document.createElement("button");
            use.type = "button";
            use.textContent = "Añadir a comentarios";
            use.onclick = () => {
              form.elements.feedback.value +=
                (form.elements.feedback.value ? "\n" : "") + answer;
              use.remove();
            };
            out.append(use);
          }
        } finally {
          b.disabled = false;
        }
      };
    }
  form.onsubmit = async (e) => {
    e.preventDefault();
    let data = Object.fromEntries(new FormData(form));
    if (id) data.score = Number(data.score);
    if (!id) {
      let file = form.querySelector("[type=file]").files[0];
      if (file) data.file = await readFile(file);
    }
    let created = await api(
      id ? "/api/" + id : "/api",
      data,
      id ? "PUT" : "POST",
    );
    $("dialog").close();
    if (!id) go(0);
    await load();
    if (!id) await editRow(created);
  };
  paint();
  $("dialog").showModal();
}
const prompts = [
  "Resumen del grupo",
  "Pendientes por materia",
  "¿Qué reviso primero?",
];
$("#prompts").innerHTML = prompts
  .map((s, i) =>
    button(
      icon(["chart-no-axes-column", "clipboard-list", "list-ordered"][i]) +
        s +
        icon("arrow-up-right"),
      "ask(prompts[" + i + "])",
    ),
  )
  .join("");
$("#chat").onsubmit = (e) => {
  e.preventDefault();
  ask($("#chat input").value.trim());
};
$("#reset").onclick = () => {
  historyLog = [];
  $("#messages").replaceChildren();
  $("#intro").hidden = false;
};
async function ask(message) {
  if (!message) return;
  let log = historyLog,
    box = $("#messages");
  $("#intro").hidden = true;
  $("#chat input").value = "";
  $("#chat button").disabled = $("#reset").disabled = true;
  function bubble(t, c) {
    let el = document.createElement("div");
    el.className = c;
    el.textContent = t;
    box.append(el);
    box.scrollTop = box.scrollHeight;
    return el;
  }
  bubble(message, "mine");
  let out = bubble("Consultando…", "reply");
  try {
    let answer = await api("/chat", { message, history: log.slice(-4) });
    log.push({ message, answer: answer.slice(0, 2000) });
    out.textContent = answer;
  } catch (e) {
    out.textContent = e.message;
  } finally {
    $("#chat button").disabled = $("#reset").disabled = false;
    box.scrollTop = box.scrollHeight;
  }
}
load();
