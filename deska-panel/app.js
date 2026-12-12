const el = (selector) => document.querySelector(selector);
let stats;
function show(action) {
  const { total, reviewed, average, low } = stats;
  const pending = total - reviewed;
  const need = low == null ? "" : low + " con menos de 7.";
  el("#preview").textContent = {
    evaluar: pending
      ? "Hay " +
        pending +
        " por revisar. Elige el grupo y confirma el envío en Aula."
      : "No quedan entregas pendientes.",
    reporte: reviewed
      ? reviewed +
        " revisadas de " +
        total +
        ". Promedio de las revisadas: " +
        average +
        "/10. " +
        need
      : "Todavía no hay notas para analizar.",
    clase:
      "Plan inicial · 40 min\n5 min · Recuperar el ejercicio anterior.\n15 min · " +
      (low
        ? "Modelar la corrección de un error frecuente en el pizarrón."
        : "Comparar dos formas de resolver el ejercicio.") +
      "\n15 min · Resolver una variante en parejas.\n5 min · Explicar por escrito cómo comprobar el resultado.",
  }[action];
  el("input").value = "http://127.0.0.1:3100/acciones.html#" + action;
  el("article").hidden = false;
  el("input").select();
  el("article").scrollIntoView({ block: "nearest" });
}
el("input").onclick = (e) => e.target.select();
for (const button of document.querySelectorAll("nav button")) {
  button.onclick = () => show(button.dataset.action);
}
async function refresh() {
  el("article").hidden = true;
  el("nav").hidden = true;
  el("button").disabled = true;
  try {
    const response = await fetch("./resumen.json", { cache: "no-store" });
    if (!response.ok) throw new Error();
    stats = await response.json();
    el("nav").hidden = false;
    const { total, reviewed, average, updated } = stats;
    el("#pending").textContent = total - reviewed;
    el("#reviewed").textContent = reviewed;
    el("#average").textContent = average?.toFixed(1) ?? "—";
    el("section").hidden = false;
    el("progress").max = total || 1;
    el("progress").value = reviewed;
    el("progress").hidden = !total;
    el("#avance").textContent = total
      ? reviewed + " de " + total + " entregas revisadas"
      : "Sin entregas";
    el("#estado").textContent =
      "Resumen del " + new Date(updated).toLocaleString("es-MX");
  } catch {
    el("#estado").textContent =
      "Resumen no disponible. Inicia Aula con npm start y pulsa Actualizar.";
  } finally {
    el("button").disabled = false;
  }
}
el("button").onclick = refresh;
refresh();
