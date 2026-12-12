const $ = (s) => document.querySelector(s);
const group = $("#group"),
  subject = $("#subject"),
  run = $("#run");
const action = ["clase", "reporte"].includes(location.hash.slice(1))
  ? location.hash.slice(1)
  : "evaluar";
const tab = $('nav a[href="#' + action + '"]');
tab.setAttribute("aria-current", "page");
$("h1").textContent = tab.textContent;
window.onhashchange = () => location.reload();
$("#print").onclick = () => window.print();
let rows, online, pending;
async function api(url, data) {
  const res = await fetch(
    url,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Reinicia Aula con npm start para activar las acciones.");
  const value = await res.json();
  if (!res.ok) throw Error(value);
  return value;
}
function fill(select, items) {
  select.replaceChildren(
    ...Array.from(new Set(items), (x) => new Option(x, x)),
  );
}
function report() {
  $("main").replaceChildren();
  $("#print").hidden = true;
  $("#status").textContent = "";
  const selected = rows.filter(
    (x) => x.grp === group.value && x.subject === subject.value,
  );
  pending = selected.filter((x) => x.score === null).reverse();
  const done = selected.filter((x) => x.score !== null);
  const avg = done.length
    ? (done.reduce((n, x) => n + x.score, 0) / done.length).toFixed(1)
    : "—";
  $("#summary").textContent =
    group.value +
    " · " +
    subject.value +
    " · " +
    pending.length +
    " pendientes · " +
    done.length +
    " revisadas · Promedio " +
    avg +
    "/10";
  const batch = action === "evaluar";
  run.disabled = !online || !(batch ? pending.length : done.length);
  run.textContent = batch
    ? "Proponer notas (" + pending.length + ")"
    : tab.textContent + " con IA";
  $("#info").textContent = !online
    ? "Configura OPENAI_API_KEY en .env y reinicia Aula."
    : run.disabled
      ? batch
        ? "No hay pendientes."
        : "Primero revisa una entrega."
      : (batch
          ? "Se enviarán a OpenAI las respuestas, archivos y rúbricas del grupo y materia elegidos. Una consulta por entrega. Las propuestas no se guardan ni publican."
          : "Se enviarán a OpenAI los títulos, notas y comentarios de hasta 40 entregas revisadas recientes. El promedio incluye todas las revisadas.") +
        " Puede generar cargos.";
}
group.onchange = () => {
  fill(
    subject,
    rows.filter((x) => x.grp === group.value).map((x) => x.subject),
  );
  report();
};
subject.onchange = report;
function add(text) {
  const item = document.createElement("article");
  item.textContent = text;
  $("main").append(item);
  $("#print").hidden = false;
}
run.onclick = async () => {
  group.disabled = subject.disabled = run.disabled = true;
  $("main").replaceChildren();
  $("#print").hidden = true;
  $("#status").textContent = "Analizando…";
  try {
    if (action === "evaluar") {
      let n = 0;
      for (const row of pending) {
        $("#status").textContent = "Revisando " + ++n + " de " + pending.length;
        const title = row.name + " · " + row.title + "\n";
        try {
          const current = await api("/api/" + row.id);
          if (current?.score !== null) {
            add(title + "Omitida. Ya no está pendiente.");
            continue;
          }
          const result = await api("/grade/" + row.id, {});
          const criteria = (result.criterios || []).map(
            (c) =>
              c.nombre + " · " + c.puntos + "/" + c.maximo + "\n" + c.evidencia,
          );
          add(
            title +
              (result.score === null
                ? "Revisión manual"
                : "Propuesta " + result.score + "/10") +
              "\n" +
              [...criteria, result.comentario].join("\n\n"),
          );
        } catch (e) {
          add(title + e.message);
        }
      }
    } else
      add(
        await api("/plan-docente", {
          action,
          group: group.value,
          subject: subject.value,
        }),
      );
    $("#status").textContent =
      "Verifica los resultados antes de utilizarlos. Guarda el PDF antes de cambiar de selección.";
  } catch (e) {
    $("#status").textContent = e.message;
  } finally {
    group.disabled = subject.disabled = run.disabled = false;
  }
};
api("/api")
  .then((data) => {
    ({ rows, online } = data);
    fill(
      group,
      rows.map((x) => x.grp),
    );
    group.onchange();
  })
  .catch((e) => ($("#status").textContent = e.message));
