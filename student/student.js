const $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
function exit() {
  sessionStorage.removeItem("token");
  $("#home").hidden = $("#logout").hidden = true;
  $("#login").hidden = false;
  $("#access").reset();
  $("dialog").close();
  $("#history").replaceChildren();
  $("#tasks").replaceChildren();
}
async function api(path, data) {
  let res = await fetch(path, {
    method: data ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + (sessionStorage.token || ""),
    },
    body: JSON.stringify(data),
  });
  if (res.status === 401) exit();
  let result = await res.json();
  if (!res.ok) throw Error(result);
  return result;
}
window.onunhandledrejection = (e) => {
  $("#error").textContent = e.reason.message;
};
$("#access").onsubmit = async (e) => {
  e.preventDefault();
  sessionStorage.token = await api(
    "/login",
    Object.fromEntries(new FormData(e.target)),
  );
  await refresh();
};
$("#logout").onclick = async () => {
  try {
    await api("/logout", {});
  } finally {
    exit();
  }
};
$("#close").onclick = () => $("dialog").close();
$("#refresh").onclick = refresh;
async function refresh() {
  let token = sessionStorage.token;
  if (!token) return;
  let { name, grp, rows, assignments } = await api("/me");
  if (token !== sessionStorage.token) return;
  $("#login").hidden = true;
  $("#home").hidden = $("#logout").hidden = false;
  $("#error").textContent = "";
  $("#home h1").textContent = "Hola, " + name.split(" ")[0];
  $("#group").textContent = name + " · Grupo " + grp;
  $("#tasks").innerHTML = assignments
    .map(
      (t) =>
        `<article><small>${esc(t.subject)}</small><h3>${esc(t.title)}</h3><p>${esc(t.prompt)}</p>${t.label ? "<p>Rúbrica: " + esc(t.label) + "</p>" : ""}<button class="primary">${rows.some((x) => x.assignment === t.id) ? "Enviar otra entrega" : "Entregar tarea"}</button></article>`,
    )
    .join("");
  document
    .querySelectorAll("#tasks button")
    .forEach((b, i) => (b.onclick = () => deliver(assignments[i])));
  $("#history").innerHTML =
    rows
      .map(
        (x) =>
          `<article><div class="bar"><div><small>${esc(x.subject)} · ${new Date(x.created).toLocaleDateString("es-MX")}</small><h3>${esc(x.title)}</h3></div>${x.score === null ? '<b class="pending">En revisión</b>' : "<b>" + x.score + "/10</b>"}</div>${x.feedback ? "<p>" + esc(x.feedback) + "</p>" : ""}<details><summary>Ver mi respuesta</summary><p>${esc(x.body)}${x.filename ? "\nArchivo: " + esc(x.filename) : ""}</p></details></article>`,
      )
      .join("") || "<p>Todavía no hay entregas.</p>";
}
function deliver(task) {
  let form = $("#submission");
  form.reset();
  $("#notice").textContent = "";
  $("#prompt").textContent = task.prompt;
  $("#submission h2").textContent = task.title;
  form.onsubmit = async (e) => {
    e.preventDefault();
    let b = e.submitter;
    b.disabled = true;
    try {
      let data = { assignment: task.id, body: form.elements.body.value },
        file = form.querySelector("[type=file]").files[0];
      if (file) {
        if (!file.size || file.size > 8388608)
          throw Error("Elige un archivo de hasta 8 MB con contenido.");
        let reader = new FileReader();
        data.file = {
          name: file.name,
          data: await new Promise((resolve, reject) => {
            reader.onload = () => resolve(reader.result.split(",")[1]);
            reader.onerror = () => reject(Error("No se pudo leer el archivo."));
            reader.readAsDataURL(file);
          }),
        };
      }
      await api("/submit", data);
      $("dialog").close();
      await refresh();
      $("#group").textContent =
        "Entrega enviada. Tu docente ya puede revisarla.";
    } catch (e) {
      $($("dialog").open ? "#notice" : "#error").textContent = e.message;
    } finally {
      b.disabled = false;
    }
  };
  $("dialog").showModal();
}
lucide.createIcons();
refresh();
window.addEventListener("focus", refresh);
