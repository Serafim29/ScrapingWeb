from __future__ import annotations

import re
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup
from sqlalchemy import Select, select
from sqlalchemy.orm import Session

from models import Book, BookCreate, BookUpdate

LIBRARIUS_BOOKS_URL = "https://librarius.md/ro/books"


def _parse_price(value: str) -> float:
    match = re.search(r"\d+(?:[.,]\d+)?", value)
    if not match:
        return 0.0
    return float(match.group(0).replace(",", "."))


def scrape_librarius_books(max_items: int = 60) -> list[dict]:
    response = requests.get(
        LIBRARIUS_BOOKS_URL,
        timeout=30,
        headers={"User-Agent": "Mozilla/5.0"},
    )
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")
    cards = soup.select(".anyproduct-card")
    scraped_books: list[dict] = []

    for card in cards[:max_items]:
        title_node = card.select_one(".card-title")
        price_node = card.select_one(".card-price")
        anchor_node = card.find("a", href=True)
        image_node = card.find("img")
        button_node = card.select_one("button.add-to-cart-button")

        if not title_node or not price_node or not anchor_node or not button_node:
            continue

        title = title_node.get_text(strip=True)
        price_text = price_node.get_text(" ", strip=True)
        price_value = _parse_price(price_text)
        source_url = urljoin(LIBRARIUS_BOOKS_URL, anchor_node["href"])
        image_url = (
            urljoin(LIBRARIUS_BOOKS_URL, image_node["src"])
            if image_node and image_node.get("src")
            else ""
        )
        source_code = button_node.get("data-cod") or button_node.get("data-id")

        if not source_code:
            continue

        scraped_books.append(
            {
                "title": title,
                "price": price_value,
                "currency": "lei",
                "source_url": source_url,
                "image_url": image_url,
                "publisher": button_node.get("data-brand", ""),
                "category": button_node.get("data-category", ""),
                "source_code": source_code,
            }
        )

    return scraped_books


def upsert_scraped_books(db: Session, books: list[dict]) -> int:
    inserted_or_updated = 0
    for item in books:
        existing = db.scalar(select(Book).where(Book.source_code == item["source_code"]))
        if existing:
            existing.title = item["title"]
            existing.price = item["price"]
            existing.currency = item["currency"]
            existing.source_url = item["source_url"]
            existing.image_url = item["image_url"]
            existing.publisher = item["publisher"]
            existing.category = item["category"]
        else:
            db.add(Book(**item))
        inserted_or_updated += 1

    db.commit()
    return inserted_or_updated


def create_book(db: Session, payload: BookCreate) -> Book:
    book = Book(**payload.model_dump())
    db.add(book)
    db.commit()
    db.refresh(book)
    return book


def list_books(
    db: Session,
    q: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    category: str | None = None,
    skip: int = 0,
    limit: int = 100,
) -> list[Book]:
    stmt: Select[tuple[Book]] = select(Book)

    if q:
        stmt = stmt.where(Book.title.ilike(f"%{q}%"))
    if min_price is not None:
        stmt = stmt.where(Book.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Book.price <= max_price)
    if category:
        stmt = stmt.where(Book.category.ilike(f"%{category}%"))

    stmt = stmt.order_by(Book.id.desc()).offset(skip).limit(limit)
    return list(db.scalars(stmt).all())


def get_book(db: Session, book_id: int) -> Book | None:
    return db.scalar(select(Book).where(Book.id == book_id))


def update_book(db: Session, book_id: int, payload: BookUpdate) -> Book | None:
    book = get_book(db, book_id)
    if not book:
        return None

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(book, key, value)

    db.commit()
    db.refresh(book)
    return book


def delete_book(db: Session, book_id: int) -> bool:
    book = get_book(db, book_id)
    if not book:
        return False
    db.delete(book)
    db.commit()
    return True
