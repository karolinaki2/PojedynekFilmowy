# 🎬 Pojedynek Filmowy

**Pojedynek Filmowy** to wieloplatformowa gra towarzyska dla dwóch graczy, w której uczestnicy rywalizują ze sobą w minigrach, aby wyłonić zwycięski film. Aplikacja zlicza punkty, zapisuje historię rozegranych pojedynków oraz prowadzi globalny ranking graczy (*leaderboard*).

---

## ✨ Główne funkcje
- **Dwuosobowe pojedynki** – dwóch graczy wybiera swoje filmy i rywalizuje o punkty w poszczególnych minigrach.
- **Historia gier** – każdy zakończony pojedynek jest walidowany i zapisywany na serwerze wraz z datą rozegrania.
- **Ranking graczy (Leaderboard)** – automatyczne zliczanie liczby zwycięstw, rozegranych gier oraz sumy punktów wszystkich uczestników.
- **Wieloplatformowość** – gra działa w przeglądarce internetowej oraz na urządzeniach mobilnych (Android / iOS) przez aplikację Expo Go.

---

## 🛠️ Technologie
- **Frontend:** React Native, Expo, Expo Router, TypeScript
- **Backend:** Python 3, FastAPI, Uvicorn, Pydantic
- **Zapis danych:** lokalny plik JSON (`backend/duels.json`) – bez konieczności instalowania zewnętrznej bazy danych

---

## 📁 Struktura projektu
```text
PojedynekFilmowy/
├── backend/                # Serwer REST API (FastAPI)
│   ├── server.py           # Główna logika API i zapis wyników
│   ├── requirements.txt    # Zależności Pythona
│   └── duels.json          # Plik z historią pojedynków (tworzony automatycznie)
├── frontend/               # Aplikacja kliencka (Expo / React Native)
│   ├── app/                # Ekrany i nawigacja
│   ├── src/                # Komponenty i logika gry
│   ├── assets/             # Grafiki i zasoby
│   └── package.json        # Zależności Node.js
├── memory/                 # Dokumentacja i założenia projektu (PRD)
└── README.md               # Opis projektu
```

---

## 🚀 Jak uruchomić projekt lokalnie

### Wymagania wstępne
- **Python 3** (wraz z `pip`)
- **Node.js** (wersja LTS wraz z `npm` i `npx`)

Projekt składa się z backendu i frontendu, dlatego należy uruchomić obie części jednocześnie w **dwóch osobnych terminalach**.

### 1. Uruchomienie backendu (Terminal 1)
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn server:app --reload
```
Serwer uruchomi się domyślnie pod adresem `http://127.0.0.1:8000`.

### 2. Uruchomienie frontendu (Terminal 2)
```bash
cd frontend
npm install
npx expo start
```
Po pojawieniu się menu w terminalu:
- wciśnij **`w`**, aby otworzyć grę w przeglądarce internetowej, lub
- zeskanuj kod QR aplikacją **Expo Go** na telefonie.

> **Wskazówka dla systemu Windows:** Jeśli PowerShell zablokuje uruchamianie skryptów `npm`/`npx`, użyj wersji z dopiskiem `.cmd`:
> ```powershell
> npm.cmd install
> npx.cmd expo start
> ```

---

## 📡 Najważniejsze endpointy API
| Metoda | Ścieżka | Opis |
| :--- | :--- | :--- |
| `GET` | `/health` | Sprawdzenie statusu działania serwera |
| `POST` | `/api/duels` | Zapisanie wyniku nowego pojedynku |
| `GET` | `/api/duels` | Pobranie listy ostatnich pojedynków |
| `GET` | `/api/leaderboard` | Pobranie aktualnego rankingu graczy |