// Draws the microphone level on the question. It has no access to the answer.
const view = new Wave(document.getElementById("wave"));
let idle;
document.addEventListener("level", (event) => {
  clearTimeout(idle);
  if (!event.detail) {
    view.set(0);
    idle = setTimeout(() => view.stop(), 600);
    return;
  }
  view.start();
  view.set(event.detail);
});
for (const name of ["pagehide", "beforeunload"])
  addEventListener(name, () => {
    clearTimeout(idle);
    view.stop();
  });
