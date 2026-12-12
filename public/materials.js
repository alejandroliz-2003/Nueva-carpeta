const picker =
  '<input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv"><small>PDF, PNG, JPG o WebP hasta 8 MB · TXT, MD o CSV en UTF-8 hasta 50 000 caracteres</small>';
function readFile(file) {
  if (!file || !file.size || file.size > 8388608)
    throw Error("Selecciona un archivo de hasta 8 MB.");
  return new Promise((resolve, reject) => {
    let reader = new FileReader();
    reader.onload = () =>
      resolve({ name: file.name, data: reader.result.split(",")[1] });
    reader.onerror = () => reject(Error("No se pudo leer el archivo."));
    reader.readAsDataURL(file);
  });
}
function download(kind, id, name) {
  return '<a href="/download/' + kind + "/" + id + '">' + esc(name) + "</a>";
}
async function library() {
  let items = await api("/rubrics"),
    form = $("#edit");
  form.innerHTML = `<div class="bar"><h2>Rúbricas</h2><button type="button" aria-label="Cerrar" onclick="this.closest('dialog').close()">×</button></div>
<p>Sube los criterios del profesor. Incluye los puntos máximos de cada criterio. Si no indicas pesos, todos valdrán lo mismo.</p>
<label>Nombre de la rúbrica<input name="label" required maxlength="100" placeholder="Ej. Ensayo · 3° A"></label>
<label>Archivo de criterios ${picker}</label><button class="primary">Guardar rúbrica</button>
<h3>Rúbricas disponibles</h3>${items.map((x) => "<p>#" + x.id + " · " + esc(x.label) + "<br>" + download("rubric", x.id, x.filename) + "</p>").join("") || "<p>Aún no hay rúbricas guardadas.</p>"}`;
  form.querySelector("[type=file]").required = true;
  form.onsubmit = async (e) => {
    e.preventDefault();
    let b = e.submitter;
    b.disabled = true;
    try {
      let file = await readFile(form.querySelector("[type=file]").files[0]);
      await api("/rubrics", { label: form.elements.label.value, file });
      if (b.isConnected) await library();
    } finally {
      b.disabled = false;
    }
  };
  if (!$("dialog").open) $("dialog").showModal();
}
$("#library").onclick = library;
async function setupNew(form) {
  let items = await api("/rubrics");
  let rubric = form.elements.rubric,
    body = form.elements.body;
  rubric.parentElement.insertAdjacentHTML(
    "beforebegin",
    '<label>Rúbrica del profesor<select name="rubricId"><option value="">Escribir criterios manualmente</option>' +
      items
        .map(
          (x) =>
            '<option value="' +
            x.id +
            '">#' +
            x.id +
            " · " +
            esc(x.label) +
            "</option>",
        )
        .join("") +
      "</select></label><small>Sube archivos de criterios desde Rúbricas en el panel.</small>",
  );
  let select = form.elements.rubricId;
  select.onchange = () => {
    rubric.required = !select.value;
    rubric.parentElement.hidden = !!select.value;
  };
  body.parentElement.insertAdjacentHTML(
    "beforebegin",
    "<label>Archivo del alumno (opcional)" + picker + "</label>",
  );
  let file = form.querySelector("[type=file]");
  file.onchange = () => {
    body.required = !file.files.length;
  };
}
async function grade(id, b) {
  let output = $("#output"),
    form = $("#edit");
  b.disabled = true;
  output.textContent = "Leyendo la entrega y comparando los criterios…";
  try {
    let result = await api("/grade/" + id, {});
    if (!b.isConnected) return;
    if (result.score === null) {
      output.textContent = "Revisión manual necesaria. " + result.comentario;
      return;
    }
    let notes =
      result.criterios
        .map(
          (c) =>
            c.nombre + " · " + c.puntos + "/" + c.maximo + "\n" + c.evidencia,
        )
        .join("\n\n") +
      "\n\n" +
      result.comentario;
    output.textContent =
      "Propuesta de IA · " + result.score + "/10\n\n" + notes;
    let use = document.createElement("button");
    use.type = "button";
    use.textContent = "Usar propuesta y editar";
    use.onclick = () => {
      form.elements.score.value = result.score;
      form.elements.feedback.value = notes;
      form.elements.feedback.focus();
      use.remove();
    };
    output.append(use);
  } catch (e) {
    output.textContent = e.message;
  } finally {
    b.disabled = false;
  }
}
