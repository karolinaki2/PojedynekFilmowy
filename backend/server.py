from fastapi import FastAPI, APIRouter, HTTPException
from starlette.middleware.cors import CORSMiddleware
import json
import uuid
import logging
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
DATA_FILE = ROOT_DIR / "duels.json"

app = FastAPI()


def load_duels() -> List[dict]:
    if not DATA_FILE.exists():
        return []
    try:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except Exception:
        return []


def save_duels(duels: List[dict]) -> None:
    DATA_FILE.write_text(json.dumps(duels, ensure_ascii=False, indent=2), encoding="utf-8")


@app.get("/health", include_in_schema=False)
@app.head("/health", include_in_schema=False)
async def health():
    return {"status": "ok"}


api_router = APIRouter(prefix="/api")


class PlayerResult(BaseModel):
    name: str
    movie_id: str
    movie_title: str
    score: int


class GameScore(BaseModel):
    game: str
    p1: int
    p2: int


class DuelIn(BaseModel):
    players: List[PlayerResult]
    games: List[GameScore]
    winner_index: int
    winner_movie_title: str
    winner_movie_id: str


class Duel(DuelIn):
    id: Optional[str] = None
    created_at: str


@api_router.get("/")
async def root():
    return {"message": "Pojedynek Filmowy API"}


@api_router.post("/duels")
async def create_duel(payload: DuelIn):
    bad = (
        len(payload.players) != 2
        or payload.winner_index not in (0, 1)
        or any(not p.name.strip() or p.score < 0 for p in payload.players)
    )
    if bad:
        raise HTTPException(status_code=400, detail="Nieprawidłowe dane pojedynku")

    duel = Duel(
        id=str(uuid.uuid4()),
        **payload.model_dump(),
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    duels = load_duels()
    duels.append(duel.model_dump())
    save_duels(duels)
    return duel.model_dump()


@api_router.get("/duels")
async def list_duels():
    duels = load_duels()
    duels.sort(key=lambda d: d.get("created_at", ""), reverse=True)
    return duels[:100]


@api_router.get("/leaderboard")
async def leaderboard():
    duels = load_duels()
    table: dict = {}
    for d in duels:
        for i, p in enumerate(d["players"]):
            key = p["name"].strip().lower()
            row = table.setdefault(key, {"name": p["name"].strip(), "wins": 0, "games": 0, "points": 0})
            row["games"] += 1
            row["points"] += p["score"]
            if i == d["winner_index"]:
                row["wins"] += 1
    rows = sorted(table.values(), key=lambda r: (-r["wins"], -r["points"]))
    return rows


@api_router.get("/download-code")
async def download_code():
    from fastapi.responses import FileResponse
    path = ROOT_DIR / "export" / "PojedynekFilmowy.zip"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Brak pliku")
    return FileResponse(path, filename="PojedynekFilmowy.zip", media_type="application/zip")


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)