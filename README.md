# NetPlanner

Aplikacja webowa wspomagająca projektowanie sieci komputerowych.
Projekt z przedmiotu **Podstawy Transmisji Danych**, Politechnika Krakowska, rok akademicki 2026/27.

Autor: Adam Oliński

## Funkcje

**Etap 4 (gotowe)**
- edytor topologii: przeciąganie urządzeń z palety, łączenie, przesuwanie, usuwanie,
- 8 typów urządzeń w podziale na warstwy modelu hierarchicznego (brzeg, rdzeń, dystrybucja, dostęp, urządzenia końcowe),
- automatyczne nazwy hostów i przydział portów z kontrolą ich liczby,
- wiele połączeń między tymi samymi urządzeniami (łącza nadmiarowe, LACP) i ręczny wybór portów,
- panel właściwości urządzeń i połączeń (medium, przepustowość),
- zapis i odczyt projektu (JSON), automatyczny zapis w przeglądarce,
- cofanie i ponawianie zmian (Ctrl+Z / Ctrl+Y).

**Etap 5 (w planie):** VLAN-y, automatyczna adresacja IP (VLSM), walidacja projektu, projekt przykładowej sieci.
**Etap 6 (w planie):** eksport dokumentacji (PDF/HTML/PNG), dopracowanie interfejsu.

## Uruchomienie

Potrzebny jest [Node.js](https://nodejs.org) w wersji 20 lub nowszej.

```bash
npm install
```
Pobiera wszystkie biblioteki wymienione w `package.json` do katalogu `node_modules`. Wystarczy raz (i po każdej zmianie zależności).

```bash
npm run dev
```
Uruchamia serwer deweloperski Vite. Aplikacja będzie pod adresem wypisanym w terminalu (zwykle http://localhost:5173). Zmiany w kodzie są widoczne od razu, bez odświeżania.

```bash
npm test
```
Uruchamia testy jednostkowe (Vitest) i wypisuje wynik dla każdego testu.

```bash
npm run build
```
Sprawdza typy (`tsc -b`) i buduje gotową wersję produkcyjną do katalogu `dist/`. Ten katalog można wgrać na dowolny hosting plików statycznych.

Po każdym wypchnięciu zmian na gałąź `main` GitHub Actions automatycznie uruchamia testy i publikuje aplikację na GitHub Pages (`.github/workflows/deploy.yml`).

## Struktura projektu

```
src/
  model/          logika: typy danych, operacje na projekcie, zapis/odczyt JSON, testy
  store/          stan aplikacji i historia zmian (cofnij/ponów)
  components/     interfejs: paleta, płótno, panel właściwości, pasek narzędzi
docs/
  dokumentacja/   dokumentacja projektu w LaTeX-u (main.tex)
  omowienie/      omówienie działania kodu w prostym języku
```

## Dokumentacja

Dokumentacja jest w `docs/dokumentacja/main.tex`. Kompilacja (XeLaTeX):

```bash
latexmk -xelatex main.tex
```
`latexmk` sam uruchamia XeLaTeX tyle razy, ile trzeba (spis treści, odsyłacze). Opcja `-xelatex` wybiera silnik XeLaTeX, który obsługuje polskie znaki i czcionki OpenType.

Można też wgrać cały katalog `docs/dokumentacja` do Overleaf i ustawić kompilator na XeLaTeX.
