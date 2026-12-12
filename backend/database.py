import os
import ssl

from sqlalchemy import URL, inspect
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base
from backend.config import HOSTED_STUDIO, STORAGE_DIR

def create_studio_engine():
    if not HOSTED_STUDIO:
        return create_async_engine(f"sqlite+aiosqlite:///{STORAGE_DIR / 'viralclip.db'}")

    fields = ("TIDB_HOST", "TIDB_USER", "TIDB_PASSWORD", "TIDB_DATABASE")
    missing = [field for field in fields if not os.getenv(field)]
    if missing:
        raise RuntimeError("Configure the TiDB connection: " + ", ".join(missing))

    url = URL.create(
        "mysql+aiomysql",
        username=os.environ["TIDB_USER"],
        password=os.environ["TIDB_PASSWORD"],
        host=os.environ["TIDB_HOST"],
        port=int(os.getenv("TIDB_PORT", "4000")),
        database=os.environ["TIDB_DATABASE"],
        query={"charset": "utf8mb4"},
    )
    tls = ssl.create_default_context(cafile=os.getenv("TIDB_CA_FILE") or None)
    return create_async_engine(
        url, connect_args={"ssl": tls, "connect_timeout": 10},
        pool_pre_ping=True, pool_recycle=300, pool_size=3, max_overflow=2,
        hide_parameters=True,
    )

engine = create_studio_engine()
async_session = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
Base = declarative_base()

async def get_db():
    async with async_session() as session:
        yield session

async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        columns = await conn.run_sync(lambda sync_conn: {
            column["name"] for column in inspect(sync_conn).get_columns("clips")
        })
        for name in ("layout_json", "post_details_json"):
            if name not in columns:
                await conn.exec_driver_sql(f"ALTER TABLE clips ADD COLUMN {name} TEXT")
