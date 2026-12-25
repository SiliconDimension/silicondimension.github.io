// Keep only generated identifiers, never chat text or user input.
const key = "silicon.dispatches.1";
export function entries() {
  try {
    const records = JSON.parse(localStorage.getItem(key));
    return Array.isArray(records)
      ? records
          .filter((e) => typeof e?.text === "string" && Number.isFinite(e.time))
          .slice(0, 12)
      : [];
  } catch {
    return [];
  }
}
export function logEvent(text) {
  try {
    localStorage.setItem(
      key,
      JSON.stringify([{ time: Date.now(), text }, ...entries()].slice(0, 12)),
    );
  } catch {}
}
export function renderEvents(doc) {
  const records = entries();
  if (!records.length) return;
  const box = doc.createElement("section");
  const head = doc.createElement("h2");
  head.textContent = "Your local history";
  box.append(head);
  for (const item of records) {
    const node = doc.createElement("p");
    node.style.cssText = "color:#a8c5db;margin:10px 0;font-size:14px";
    node.textContent = new Date(item.time).toLocaleString() + " · " + item.text;
    box.append(node);
  }
  const clear = doc.createElement("button");
  clear.textContent = "Clear history";
  clear.style.cssText =
    "color:#70eaff;background:none;border:0;cursor:pointer;margin:5px 0 24px";
  clear.onclick = () => {
    localStorage.removeItem(key);
    box.remove();
  };
  box.append(clear);
  doc.querySelector(".now-card").after(box);
}
