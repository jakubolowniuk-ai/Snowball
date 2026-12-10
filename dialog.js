// Dialogi fabuły z twarzami postaci (prośba Jakuba 9.12): przed zadaniem (zamiast samego napisu),
// po wygranej (przed ekranem wyniku) i w trakcie gry (kolejka stan.dialogKolejka: telefon na mecie,
// kartki z treścią; plansza wtedy stoi, pauza.js). Linie z dane/zadania.js: { kto: id z dane/postacie.js, tekst }.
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

// Co klatkę (game.js): rozmowy z kolejki stan.dialogKolejka (telefon na mecie, kartki, cele.js, lupy.js),
// po jednej; plansza w tym czasie stoi
function sprawdzDialogi(stan) {
  if (dialog || stan.koniec || !stan.dialogKolejka || !stan.dialogKolejka.length) return;
  puscPad(); // input.js: palec trzymany na joysticku nie biegnie dalej po dialogu
  stan.celowanie = null;
  pokazDialog(stan.dialogKolejka.shift(), { tytul: stan.zadanie ? ZADANIA[stan.zadanie].nazwa : "" });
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
