// Dialogi fabuły z twarzami postaci (prośba Jakuba 9.12): przed zadaniem (zamiast samego napisu),
// po wygranej (przed ekranem wyniku) i w trakcie gry po dotknięciu mety (cel.dialogNaMecie, krok 9b;
// plansza wtedy stoi, pauza.js). Linie z dane/zadania.js: { kto: id z dane/postacie.js, tekst }.
// Dotknięcie dymku albo "Dalej" = następna linia, "Pomiń" = od razu koniec.

const okienkoDialogu = document.getElementById("okienkoDialogu");
let dialog = null; // { linie, i, naKoniec, naWroc }

// opcje: tytul (nad dymkiem), koniec (napis ostatniego przycisku), naKoniec (po ostatniej linii),
// naWroc (gdy podane: przycisk "Wróć" zamyka dialog bez naKoniec)
function pokazDialog(linie, opcje) {
  dialog = { linie, i: 0, ...opcje };
  document.getElementById("tytulDialogu").textContent = opcje.tytul || "";
  document.getElementById("przyciskWrocDialogu").style.display = opcje.naWroc ? "" : "none";
  okienkoDialogu.style.display = "flex";
  pokazLinie();
}

function pokazLinie() {
  const l = dialog.linie[dialog.i];
  const p = POSTACIE[l.kto] || { imie: l.kto, kolor: "#5a7a96", zastepcza: "💬", strona: "prawa" };
  const wiersz = document.getElementById("wierszDialogu");
  wiersz.className = p.strona === "lewa" ? "lewa" : "prawa";
  wiersz.style.setProperty("--kolorPostaci", p.kolor);
  document.getElementById("twarzDialogu").replaceChildren(twarzPostaci(p));
  document.getElementById("imieDialogu").textContent = p.imie;
  document.getElementById("tekstDialogu").textContent = l.tekst;
  const ostatnia = dialog.i === dialog.linie.length - 1;
  document.getElementById("przyciskDalejDialogu").textContent = ostatnia ? dialog.koniec || "Dalej ▶" : "Dalej ▶";
  document.getElementById("przyciskPominDialogu").style.display = ostatnia ? "none" : "";
}

// Grafika twarzy albo emoji w kółku, gdy pliku jeszcze nie ma
function twarzPostaci(p) {
  const zastepcza = () => {
    const s = document.createElement("span");
    s.textContent = p.zastepcza;
    return s;
  };
  if (!p.twarz) return zastepcza();
  const img = document.createElement("img");
  img.src = p.twarz;
  img.alt = p.imie;
  img.onerror = () => img.replaceWith(zastepcza());
  return img;
}

// Czy dialog jest otwarty (w trakcie gry plansza stoi)?
function dialogOtwarty() {
  return !!dialog;
}

// Co klatkę (game.js): cel "meta" z powrotem i dialogiem na mecie: pokaż go raz, gdy gracz dotknie mety
function sprawdzDialogNaMecie(stan) {
  const cel = celPlanszy(stan); // cele.js
  if (!stan.powrot || stan.dialogNaMecie || !cel.dialogNaMecie || stan.koniec) return;
  stan.dialogNaMecie = true;
  puscPad(); // input.js: palec trzymany na joysticku nie biegnie dalej po dialogu
  stan.celowanie = null;
  pokazDialog(cel.dialogNaMecie, { tytul: ZADANIA[stan.zadanie].nazwa });
}

function dalejDialog() {
  if (!dialog) return;
  if (dialog.i < dialog.linie.length - 1) {
    dialog.i++;
    pokazLinie();
  } else zakonczDialog();
}

function zakonczDialog() {
  const d = dialog;
  dialog = null;
  okienkoDialogu.style.display = "none";
  if (d && d.naKoniec) d.naKoniec();
}

document.getElementById("przyciskDalejDialogu").addEventListener("click", dalejDialog);
document.getElementById("wierszDialogu").addEventListener("click", dalejDialog);
document.getElementById("przyciskPominDialogu").addEventListener("click", zakonczDialog);
document.getElementById("przyciskWrocDialogu").addEventListener("click", () => {
  const d = dialog;
  dialog = null;
  okienkoDialogu.style.display = "none";
  if (d && d.naWroc) d.naWroc();
});
