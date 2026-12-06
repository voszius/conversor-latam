(function () {
  const { parseMoney, formatCOP, $, on, load, save } = Kit;
  const KEY = "conversor-latam-v1";
  const CUR = ["COP","USD","EUR","MXN","ARS","BRL","PEN","CLP","UYU","BOB","GBP","CAD"];
  const NAMES = {COP:"Peso colombiano",USD:"Dólar",EUR:"Euro",MXN:"Peso mexicano",ARS:"Peso argentino",BRL:"Real",PEN:"Sol",CLP:"Peso chileno",UYU:"Peso uruguayo",BOB:"Boliviano",GBP:"Libra",CAD:"Dólar canadiense"};
  $("#from").value = "USD";
  $("#to").value = "COP";
  let rates = load(KEY, null); // {base, map, at}

  function rate(from, to) {
    const man = parseMoney($("#manual").value);
    if (Number.isFinite(man) && man > 0) return man;
    if (!rates || !rates.map) return NaN;
    const m = rates.map;
    if (!m[from] || !m[to]) return NaN;
    return m[to] / m[from];
  }

  function fmt(n, code) {
    if (!Number.isFinite(n)) return "—";
    const zero = ["COP","CLP","JPY","KRW"].includes(code);
    try {
      return new Intl.NumberFormat("es-CO", { style: "currency", currency: code, maximumFractionDigits: zero ? 0 : 2 }).format(n);
    } catch {
      return (zero ? formatCOP(n) : n.toFixed(2)) + " " + code;
    }
  }

  function render() {
    const amt = parseMoney($("#amount").value);
    const from = $("#from").value, to = $("#to").value;
    const r = rate(from, to);
    if (!Number.isFinite(amt) || !Number.isFinite(r)) {
      $("#hero").textContent = "—";
      $("#hero-sub").textContent = Number.isFinite(amt) ? "Aún no hay una tasa. Actualiza o escríbela a mano." : "Escribe una cantidad.";
      $("#kv").innerHTML = "";
      return;
    }
    const out = amt * r;
    $("#hero").textContent = fmt(out, to);
    $("#hero-sub").textContent = fmt(amt, from) + " = " + fmt(out, to);
    const inv = r ? 1 / r : NaN;
    $("#kv").innerHTML = [
      `<div><span>1 ${from}</span><b>${fmt(r, to)}</b></div>`,
      `<div><span>1 ${to}</span><b>${fmt(inv, from)}</b></div>`,
      rates && rates.at ? `<div><span>Tasas consultadas</span><b>${rates.at}</b></div>` : "",
    ].join("");
  }

  async function refresh() {
    $("#status").textContent = "Buscando la tasa del día…";
    try {
      const res = await fetch("https://open.er-api.com/v6/latest/USD");
      const data = await res.json();
      if (!data || data.result !== "success" || !data.rates) throw new Error("bad");
      rates = { base: "USD", map: data.rates, at: data.time_last_update_utc || new Date().toISOString() };
      save(KEY, rates);
      $("#status").textContent = "Tasas del día listas. También puedes escribir una tasa a mano (por ejemplo tu TRM).";
    } catch (e) {
      $("#status").textContent = rates
        ? "No se pudo actualizar. Usamos la última tasa guardada en tu celular, o escribe una a mano."
        : "No hay internet. Escribe la tasa a mano (por ejemplo la TRM) y el conversor funciona igual.";
    }
    render();
  }

  const chips = [["USD","COP"],["COP","USD"],["EUR","COP"],["USD","MXN"],["USD","ARS"],["USD","BRL"],["USD","PEN"],["USD","CLP"]];
  $("#chips").innerHTML = chips.map(([a,b]) => `<button type="button" class="btn small" data-a="${a}" data-b="${b}">${a} → ${b}</button>`).join("");
  on($("#chips"), "click", (e) => {
    const t = e.target.closest("button"); if (!t) return;
    $("#from").value = t.dataset.a; $("#to").value = t.dataset.b; render();
  });
  on($("#btn-swap"), "click", () => { const a = $("#from").value; $("#from").value = $("#to").value; $("#to").value = a; render(); });
  on($("#btn-refresh"), "click", refresh);
  document.addEventListener("input", render);
  document.addEventListener("change", render);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
  if (rates) $("#status").textContent = "Usando la última tasa guardada. Puedes actualizar o escribir una a mano.";
  render();
  refresh();
})();
