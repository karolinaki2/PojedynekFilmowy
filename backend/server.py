from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, BeforeValidator, ConfigDict
from typing import List, Optional, Annotated
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()


@app.get("/health", include_in_schema=False)
@app.head("/health", include_in_schema=False)
async def health():
    return {"status": "ok"}


api_router = APIRouter(prefix="/api")

PyObjectId = Annotated[str, BeforeValidator(str)]


class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    id: Optional[PyObjectId] = Field(default=None, alias="_id")

    @classmethod
    def from_mongo(cls, doc: dict):
        return cls.model_validate(doc)

    def to_mongo(self) -> dict:
        data = self.model_dump(by_alias=True, exclude={"id"})
        return data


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


class Duel(BaseDocument):
    players: List[PlayerResult]
    games: List[GameScore]
    winner_index: int
    winner_movie_title: str
    winner_movie_id: str
    created_at: str


def serialize(d: Duel) -> dict:
    return d.model_dump(by_alias=False)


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
    duel = Duel(**payload.model_dump(), created_at=datetime.now(timezone.utc).isoformat())
    res = await db.duels.insert_one(duel.to_mongo())
    duel.id = str(res.inserted_id)
    return serialize(duel)


@api_router.get("/duels")
async def list_duels():
    docs = await db.duels.find().sort("created_at", -1).to_list(100)
    return [serialize(Duel.from_mongo(d)) for d in docs]


@api_router.get("/leaderboard")
async def leaderboard():
    docs = await db.duels.find().to_list(None)
    table: dict = {}
    for d in docs:
        duel = Duel.from_mongo(d)
        for i, p in enumerate(duel.players):
            key = p.name.strip().lower()
            row = table.setdefault(key, {"name": p.name.strip(), "wins": 0, "games": 0, "points": 0})
            row["games"] += 1
            row["points"] += p.score
            if i == duel.winner_index:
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


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
