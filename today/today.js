// The two clocks use city time zones, including New York's daylight saving changes.
const clocks = Array.from(
  document.querySelectorAll("time[data-zone]"),
  (time) => ({
    time,
    dial: time.previousElementSibling,
    formatter: new Intl.DateTimeFormat("en-GB", {
      timeZone: time.dataset.zone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }),
  }),
);
let timer;
function updateClocks() {
  clearTimeout(timer);
  if (document.hidden) return;
  const now = new Date();
  for (const { time, dial, formatter } of clocks) {
    const display = formatter.format(now);
    const [h, m] = display.split(":").map(Number);
    time.dateTime = now.toISOString();
    time.textContent = display;
    dial.style.setProperty("--hours", (h % 12) * 30 + m / 2 + "deg");
    dial.style.setProperty("--minutes", m * 6 + "deg");
  }
  timer = setTimeout(updateClocks, 60000 - (Date.now() % 60000) + 50);
}
document.addEventListener("visibilitychange", updateClocks);
window.addEventListener("pageshow", updateClocks);
updateClocks();
