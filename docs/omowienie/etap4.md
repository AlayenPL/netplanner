# Jak działa NetPlanner – omówienie Etapu 4

Ten plik tłumaczy w prostych słowach, jak zbudowana jest aplikacja, żebyś umiał
o niej opowiedzieć i odpowiedzieć na pytania prowadzącego.

## 1. Ogólna idea w jednym zdaniu

Cały projekt sieci to **jeden obiekt z danymi** (lista urządzeń + lista połączeń).
Wszystko, co widać na ekranie, jest **rysowane na podstawie tych danych**.
Każda zmiana (dodanie urządzenia, połączenie, zmiana nazwy) tworzy **nową wersję** tego obiektu.

## 2. Trzy warstwy kodu

| Katalog | Co robi | Porównanie |
|---|---|---|
| `src/model/` | Logika: jakie są urządzenia, jak je łączyć, jak przydzielać porty, jak zapisać plik | „mózg” |
| `src/store/` | Trzyma aktualny projekt i historię zmian | „pamięć” |
| `src/components/` | Rysuje interfejs i przekazuje kliknięcia do „pamięci” | „twarz” |

Zależności idą tylko w dół: interfejs korzysta ze stanu, stan z modelu. Model nie wie nic o interfejsie,
więc da się go testować bez przeglądarki. **To dobra odpowiedź na pytanie „dlaczego tak podzieliłeś kod?”.**

## 3. Model danych (`src/model/types.ts`)

- **Device** – urządzenie: typ (router, przełącznik…), nazwa, model, warstwa, liczba portów, lokalizacja, pozycja na schemacie.
- **Link** – połączenie: *który port którego urządzenia* ↔ *który port którego urządzenia*, plus medium i przepustowość.
- **Project** – metadane + lista urządzeń + lista połączeń + `formatVersion`.

`formatVersion` jest po to, żeby w przyszłości (np. w pracy dyplomowej) zmienić format pliku i nadal umieć wczytać stare projekty.

## 4. Najważniejsze algorytmy (`src/model/project.ts`)

**Nazwy urządzeń** – każdy typ ma prefiks (`SW`, `R`, `AP`…). Funkcja `nextDeviceName` szuka najmniejszego
numeru, który nie jest zajęty. Jeśli są SW-1 i SW-3, nowe urządzenie dostanie SW-2.

**Przydział portów** – `firstFreePort` zbiera numery portów zajętych przez połączenia danego urządzenia
i zwraca najniższy wolny. Gdy wszystkie są zajęte, zwraca `null`, a `connectDevices` odrzuca połączenie z komunikatem.

**Wiele połączeń między tymi samymi urządzeniami** – np. dwa łącza między przełącznikami (zapasowe albo
agregacja LACP). Każde nowe połączenie dostaje kolejne wolne porty. Funkcja `parallelLinks` znajduje wszystkie
połączenia między daną parą urządzeń, a `setLinkPorts` pozwala ręcznie zmienić porty – sprawdza, czy port
istnieje i czy nie jest zajęty. Na schemacie takie połączenia rysowane są jako łuki (krzywe Béziera), żeby się nie nakładały.

**Czyste funkcje** – żadna funkcja nie zmienia istniejącego projektu, tylko zwraca nową kopię.
Dzięki temu cofanie zmian jest proste: historia to po prostu lista poprzednich wersji projektu.

## 5. Zapis i odczyt (`src/model/serialization.ts`)

Projekt zapisuje się do pliku `.json`. Przy wczytywaniu plik jest dokładnie sprawdzany:
czy to w ogóle JSON, czy typy urządzeń są znane, czy połączenia wskazują istniejące urządzenia,
czy numery portów mieszczą się w liczbie portów i czy żaden port nie jest użyty dwa razy.
Uszkodzony plik nie „wywali” aplikacji – użytkownik dostanie opis błędu.

Dodatkowo projekt zapisuje się automatycznie w pamięci przeglądarki (`localStorage`), więc odświeżenie strony nic nie psuje.

## 6. Historia zmian (`src/store/useProjectStore.ts`)

- `past` – lista poprzednich wersji, `future` – wersje do ponowienia.
- Każda zmiana przechodzi przez funkcję `commit`: obecna wersja trafia do `past`, `future` jest czyszczone.
- **Cofnij**: bierzemy ostatnią wersję z `past`, obecną odkładamy do `future`. **Ponów** – odwrotnie.
- Limit 100 kroków.
- Pola tekstowe zapisują zmianę dopiero po wyjściu z pola – wpisanie nazwy to jeden krok, a nie jeden krok na literę.

## 7. Interfejs

- **React Flow** – gotowa biblioteka do rysowania grafów (przeciąganie, zoom, łączenie). Nie wynajdujemy koła na nowo,
  skupiamy się na logice sieciowej.
- **Paleta** – przeciągasz urządzenie na płótno albo klikasz (pojawi się na środku).
- **Kolory** – kolor paska urządzenia = warstwa modelu hierarchicznego (czerwony brzeg, fioletowy rdzeń,
  niebieski dystrybucja, morski dostęp, szary urządzenia końcowe). Licznik w rogu = zajęte porty / wszystkie.
- **Linie** – szara miedź, pomarańczowy światłowód, przerywana niebieska Wi-Fi. Etykieta: porty i przepustowość.

## 8. Testy (`src/model/project.test.ts`)

14 testów automatycznych sprawdza m.in. nazwy urządzeń, przydział portów, odmowę połączenia przy braku portów,
zapis i odczyt pliku oraz odrzucanie uszkodzonych plików. Uruchamia się je poleceniem `npm test`
(a na GitHubie same przy każdej zmianie).

## 9. Możliwe pytania prowadzącego i odpowiedzi

- **Dlaczego aplikacja webowa?** Działa bez instalacji, na każdym systemie; dane nie opuszczają komputera (nie ma serwera).
- **Dlaczego TypeScript, a nie JavaScript?** Typy pilnują poprawności modelu danych już przy kompilacji, np. nie da się pomylić numeru portu z identyfikatorem urządzenia.
- **Skąd aplikacja wie, który port przydzielić?** Zbiera porty zajęte przez połączenia i bierze najniższy wolny.
- **Co się stanie, jeśli wczytam zepsuty plik?** Walidacja go odrzuci i pokaże, co jest nie tak (np. „port 3 urządzenia SW-1 jest już zajęty”).
- **Czy można połączyć dwa urządzenia kilkoma kablami?** Tak – to typowe dla łączy nadmiarowych i agregacji (LACP). Każde połączenie zajmuje osobną parę portów.
- **Jak działa „cofnij”?** Aplikacja pamięta poprzednie wersje całego projektu; cofnięcie przywraca ostatnią z nich.
