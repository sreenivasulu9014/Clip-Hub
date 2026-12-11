from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base
from backend.config import DATABASE_URL

engine = create_async_engine(DATABASE_URL, echo=False)
async_session = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
Base = declarative_base()

async def get_db():
    async with async_session() as session:
        yield session

async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        columns = await conn.exec_driver_sql("PRAGMA table_info(clips)")
        if not any(column[1] == "layout_json" for column in columns):
            await conn.exec_driver_sql("ALTER TABLE clips ADD COLUMN layout_json TEXT")
        if not any(column[1] == "post_details_json" for column in columns):
            await conn.exec_driver_sql("ALTER TABLE clips ADD COLUMN post_details_json TEXT")
