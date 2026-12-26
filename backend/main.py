import logging
import socket
from datetime import date, datetime, timedelta, timezone
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, StringConstraints

from auth import baca_token, buat_token, cek_password, hash_password
from config import ALLOWED_ORIGINS
from store import db, dipakai, id_baru

logging.basicConfig(level=logging.INFO)  # log ditulis ke stderr, dikumpulkan oleh platform
log = logging.getLogger("pinjamkampus")

WIB = timezone(timedelta(hours=7))
MAKS_HARI = 14  # lama pinjam paling panjang

app = FastAPI(title="PinjamKampus API")
app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_methods=["*"], allow_headers=["*"])

# Semua endpoint memakai async def tanpa await di dalamnya, jadi satu request selesai dulu
# sebelum request lain berjalan. Pengecekan stok aman dari dua peminjaman bersamaan.

Teks = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Nim = Annotated[str, StringConstraints(pattern=r"^[0-9]{6,15}$")]
Password = Annotated[str, StringConstraints(min_length=8, max_length=72)]
Peran = Literal["mahasiswa", "admin"]


class Login(BaseModel):
    nim: str
    password: str


class Daftar(BaseModel):
    nama: Teks
    nim: Nim
    password: Password


class UserBaru(Daftar):
    role: Peran = "mahasiswa"


class UserUbah(BaseModel):
    nama: Teks
    nim: Nim
    role: Peran


class Item(BaseModel):
    nama: Teks
    kategori: Teks
    lokasi: Teks
    stok: int = Field(ge=1, le=1000)


class LoanBaru(BaseModel):
    item_id: int
    qty: int = Field(ge=1)
    keperluan: Teks
    kembali: date


class LoanUbah(BaseModel):
    qty: int = Field(ge=1)
    keperluan: Teks
    kembali: date


class LoanStatus(BaseModel):
    status: Literal["dipinjam", "ditolak", "dikembalikan"]


def user_login(kredensial: Annotated[HTTPAuthorizationCredentials | None, Depends(HTTPBearer(auto_error=False))]):
    user = db["users"].get(baca_token(kredensial.credentials)) if kredensial else None
    if user is None:
        raise HTTPException(401, "Silakan login dulu")
    return user


UserLogin = Annotated[dict, Depends(user_login)]


def admin_login(user: UserLogin):
    if user["role"] != "admin":
        raise HTTPException(403, "Hanya admin yang boleh melakukan ini")
    return user


Admin = Annotated[dict, Depends(admin_login)]


def ambil(nama, id_, label):
    if id_ not in db[nama]:
        raise HTTPException(404, f"{label} tidak ditemukan")
    return db[nama][id_]


def lihat_user(user):  # hash password tidak pernah ikut dikirim
    return {k: user[k] for k in ("id", "nama", "nim", "role")}


def lihat_item(item):
    return {**item, "tersedia": item["stok"] - dipakai(item["id"])}


def lihat_loan(loan):  # gabungkan loan dengan nama user dan nama barang
    terlambat = loan["status"] == "dipinjam" and loan["kembali"] < hari_ini().isoformat()
    return {
        **loan,
        "peminjam": db["users"][loan["user_id"]]["nama"],
        "barang": db["items"][loan["item_id"]]["nama"],
        "terlambat": terlambat,
    }


def hari_ini():
    return datetime.now(WIB).date()


def cek_nim(nim, kecuali=None):
    if any(u["nim"] == nim and u["id"] != kecuali for u in db["users"].values()):
        raise HTTPException(409, "NIM sudah terdaftar")


def cek_pinjam(item, qty, kembali, kecuali=None):
    if not hari_ini() <= kembali <= hari_ini() + timedelta(days=MAKS_HARI):
        raise HTTPException(422, f"Tanggal kembali harus dari hari ini sampai {MAKS_HARI} hari ke depan")
    sisa = item["stok"] - dipakai(item["id"], kecuali)
    if qty > sisa:
        raise HTTPException(409, f"Stok {item['nama']} tinggal {sisa}")


def tambah_user(data, role):
    cek_nim(data.nim)
    user = {"id": id_baru("users"), "nama": data.nama, "nim": data.nim, "role": role}
    db["users"][user["id"]] = {**user, "password": hash_password(data.password)}
    return user


@app.get("/api/health")
async def health():
    return {"status": "ok", "host": socket.gethostname()}


# ---------- auth ----------
@app.post("/api/auth/register", status_code=201)
async def register(data: Daftar):  # pendaftaran umum selalu menjadi mahasiswa
    user = tambah_user(data, "mahasiswa")
    log.info("user baru id=%s", user["id"])
    return {"token": buat_token(user["id"]), "user": user}


@app.post("/api/auth/login")
async def login(data: Login):
    user = next((u for u in db["users"].values() if u["nim"] == data.nim), None)
    if user is None or not cek_password(data.password, user["password"]):
        raise HTTPException(401, "NIM atau password salah")
    return {"token": buat_token(user["id"]), "user": lihat_user(user)}


@app.get("/api/auth/me")
async def me(user: UserLogin):
    return lihat_user(user)


# ---------- users ----------
@app.get("/api/users")
async def daftar_user(_: Admin):
    return [lihat_user(u) for u in db["users"].values()]


@app.post("/api/users", status_code=201)
async def buat_user(data: UserBaru, _: Admin):
    return tambah_user(data, data.role)


@app.put("/api/users/{user_id}")
async def ubah_user(user_id: int, data: UserUbah, admin: Admin):
    user = ambil("users", user_id, "User")
    if user_id == admin["id"] and data.role != "admin":
        raise HTTPException(409, "Admin tidak bisa menurunkan perannya sendiri")
    cek_nim(data.nim, kecuali=user_id)
    user.update(data.model_dump())
    return lihat_user(user)


@app.delete("/api/users/{user_id}", status_code=204)
async def hapus_user(user_id: int, admin: Admin):
    ambil("users", user_id, "User")
    if user_id == admin["id"]:
        raise HTTPException(409, "Admin tidak bisa menghapus akunnya sendiri")
    if any(loan["user_id"] == user_id for loan in db["loans"].values()):
        raise HTTPException(409, "User masih punya data peminjaman")
    del db["users"][user_id]


# ---------- items ----------
@app.get("/api/items")
async def daftar_item(_: UserLogin, q: str = ""):
    q = q.lower()
    return [lihat_item(i) for i in db["items"].values() if q in f"{i['nama']} {i['kategori']} {i['lokasi']}".lower()]


@app.post("/api/items", status_code=201)
async def buat_item(data: Item, _: Admin):
    item = {"id": id_baru("items"), **data.model_dump()}
    db["items"][item["id"]] = item
    return lihat_item(item)


@app.put("/api/items/{item_id}")
async def ubah_item(item_id: int, data: Item, _: Admin):
    item = ambil("items", item_id, "Barang")
    if data.stok < dipakai(item_id):
        raise HTTPException(409, f"Stok tidak boleh kurang dari {dipakai(item_id)} unit yang sedang dipakai")
    item.update(data.model_dump())
    return lihat_item(item)


@app.delete("/api/items/{item_id}", status_code=204)
async def hapus_item(item_id: int, _: Admin):
    ambil("items", item_id, "Barang")
    if any(loan["item_id"] == item_id for loan in db["loans"].values()):
        raise HTTPException(409, "Barang masih punya data peminjaman")
    del db["items"][item_id]


# ---------- loans ----------
@app.get("/api/loans")
async def daftar_loan(user: UserLogin):  # admin melihat semua, mahasiswa melihat miliknya
    return [
        lihat_loan(loan)
        for loan in sorted(db["loans"].values(), key=lambda x: -x["id"])
        if user["role"] == "admin" or loan["user_id"] == user["id"]
    ]


@app.post("/api/loans", status_code=201)
async def buat_loan(data: LoanBaru, user: UserLogin):  # memakai entitas users, items, dan loans
    item = ambil("items", data.item_id, "Barang")
    cek_pinjam(item, data.qty, data.kembali)
    loan = {
        "id": id_baru("loans"),
        "user_id": user["id"],
        "item_id": data.item_id,
        "qty": data.qty,
        "keperluan": data.keperluan,
        "pinjam": hari_ini().isoformat(),
        "kembali": data.kembali.isoformat(),
        "status": "diajukan",
    }
    db["loans"][loan["id"]] = loan
    log.info("loan id=%s item=%s qty=%s", loan["id"], loan["item_id"], loan["qty"])
    return lihat_loan(loan)


def loan_milik(loan_id, user):  # mahasiswa hanya bisa menyentuh peminjamannya sendiri
    loan = ambil("loans", loan_id, "Peminjaman")
    if user["role"] != "admin" and loan["user_id"] != user["id"]:
        raise HTTPException(404, "Peminjaman tidak ditemukan")
    return loan


@app.put("/api/loans/{loan_id}")
async def ubah_loan(loan_id: int, data: LoanUbah, user: UserLogin):
    loan = loan_milik(loan_id, user)
    if loan["status"] != "diajukan":
        raise HTTPException(409, "Peminjaman yang sudah diproses tidak bisa diubah")
    cek_pinjam(db["items"][loan["item_id"]], data.qty, data.kembali, kecuali=loan_id)
    loan.update(qty=data.qty, keperluan=data.keperluan, kembali=data.kembali.isoformat())
    return lihat_loan(loan)


@app.put("/api/loans/{loan_id}/status")
async def ubah_status(loan_id: int, data: LoanStatus, _: Admin):
    loan = ambil("loans", loan_id, "Peminjaman")
    boleh = {"diajukan": ("dipinjam", "ditolak"), "dipinjam": ("dikembalikan",)}
    if data.status not in boleh.get(loan["status"], ()):
        raise HTTPException(409, f"Status {loan['status']} tidak bisa menjadi {data.status}")
    loan["status"] = data.status
    return lihat_loan(loan)


@app.delete("/api/loans/{loan_id}", status_code=204)
async def hapus_loan(loan_id: int, user: UserLogin):
    loan = loan_milik(loan_id, user)
    if loan["status"] == "dipinjam":
        raise HTTPException(409, "Barang belum dikembalikan")
    if user["role"] != "admin" and loan["status"] != "diajukan":
        raise HTTPException(409, "Riwayat hanya bisa dihapus admin")
    del db["loans"][loan_id]


@app.get("/api/summary")
async def ringkasan(user: UserLogin):
    loans = [x for x in db["loans"].values() if user["role"] == "admin" or x["user_id"] == user["id"]]
    return {
        "barang": len(db["items"]),
        "unit_tersedia": sum(i["stok"] - dipakai(i["id"]) for i in db["items"].values()),
        "diajukan": sum(x["status"] == "diajukan" for x in loans),
        "dipinjam": sum(x["status"] == "dipinjam" for x in loans),
    }
