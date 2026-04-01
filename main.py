from typing import Generator

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import SessionLocal, init_db
from db_operations import (
    create_book,
    delete_book,
    get_book,
    list_books,
    scrape_librarius_books,
    update_book,
    upsert_scraped_books,
)
from models import BookCreate, BookRead, BookUpdate

app = FastAPI(title="Librarius Books API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.on_event("startup")
def on_startup() -> None:
    init_db()


init_db()


@app.get("/")
def health() -> dict:
    return {"message": "Librarius Books API is running"}


@app.post("/extract")
def extract_books(db: Session = Depends(get_db)) -> dict:
    scraped_books = scrape_librarius_books()
    processed = upsert_scraped_books(db, scraped_books)
    return {"scraped_count": len(scraped_books), "saved_count": processed}


@app.get("/books", response_model=list[BookRead])
def api_list_books(
    q: str | None = Query(default=None),
    min_price: float | None = Query(default=None),
    max_price: float | None = Query(default=None),
    category: str | None = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
) -> list[BookRead]:
    return list_books(
        db,
        q=q,
        min_price=min_price,
        max_price=max_price,
        category=category,
        skip=skip,
        limit=limit,
    )


@app.get("/books/{book_id}", response_model=BookRead)
def api_get_book(book_id: int, db: Session = Depends(get_db)) -> BookRead:
    book = get_book(db, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book


@app.post("/books", response_model=BookRead, status_code=201)
def api_create_book(payload: BookCreate, db: Session = Depends(get_db)) -> BookRead:
    return create_book(db, payload)


@app.put("/books/{book_id}", response_model=BookRead)
def api_update_book(
    book_id: int,
    payload: BookUpdate,
    db: Session = Depends(get_db),
) -> BookRead:
    book = update_book(db, book_id, payload)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book


@app.delete("/books/{book_id}")
def api_delete_book(book_id: int, db: Session = Depends(get_db)) -> dict:
    deleted = delete_book(db, book_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Book not found")
    return {"status": "deleted", "book_id": book_id}
