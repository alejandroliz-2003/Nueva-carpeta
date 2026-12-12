async function publish() {
  const [rubrics, tasks] = await Promise.all([
      api("/rubrics"),
      api("/assignments"),
    ]),
    form = $("#edit");
  form.innerHTML = `<div class="bar"><h2>Publicar tarea</h2><button type="button" aria-label="Cerrar" onclick="this.closest('dialog').close()">×</button></div>
<p>La tarea aparecerá en las dos cuentas de prueba del <a href="http://localhost:${$("#publish").dataset.port}" target="_blank" rel="noopener">portal de alumnos</a>.</p>
<label>Tarea<input required name="title" maxlength="150"></label>
<label>Materia<input required name="subject" maxlength="80"></label>
<label>Instrucciones y criterios para el alumno<textarea name="prompt" required maxlength="2000"></textarea></label>
<label>Rúbrica para la revisión<select name="rubricId"><option value="">Usar los criterios escritos arriba</option>${rubrics.map((x) => '<option value="' + x.id + '">' + esc(x.label) + "</option>").join("")}</select></label>
<button class="primary">Publicar para todos</button><h3>Publicadas</h3>${tasks.map((t) => "<p>" + esc(t.title) + " · " + esc(t.subject) + "</p>").join("")}`;
  form.onsubmit = async (e) => {
    e.preventDefault();
    let b = e.submitter;
    b.disabled = true;
    try {
      await api("/assignments", Object.fromEntries(new FormData(form)));
      $("dialog").close();
      $("#caption").textContent =
        "Tarea publicada para las dos cuentas de prueba.";
    } finally {
      b.disabled = false;
    }
  };
  $("dialog").showModal();
}
$("#publish").onclick = publish;
window.addEventListener("focus", () => {
  if (!$("dialog").open) load();
});
