from pydantic import BaseModel, ConfigDict
from sqlalchemy import Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class Book(Base):
    __tablename__ = "books"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(500), index=True)
    price: Mapped[float] = mapped_column(Float, index=True)
    currency: Mapped[str] = mapped_column(String(10), default="lei")
    source_url: Mapped[str] = mapped_column(String(1000))
    image_url: Mapped[str] = mapped_column(String(1000), default="")
    publisher: Mapped[str] = mapped_column(String(255), default="")
    category: Mapped[str] = mapped_column(String(255), default="")
    source_code: Mapped[str] = mapped_column(String(120), unique=True, index=True)


class BookBase(BaseModel):
    title: str
    price: float
    currency: str = "lei"
    source_url: str
    image_url: str = ""
    publisher: str = ""
    category: str = ""
    source_code: str


class BookCreate(BookBase):
    pass


class BookUpdate(BaseModel):
    title: str | None = None
    price: float | None = None
    currency: str | None = None
    source_url: str | None = None
    image_url: str | None = None
    publisher: str | None = None
    category: str | None = None


class BookRead(BookBase):
    id: int

    model_config = ConfigDict(from_attributes=True)
