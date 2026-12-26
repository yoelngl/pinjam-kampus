import json
from pathlib import Path

from auth import hash_password
from config import DEMO_PASSWORD

AKTIF = ("diajukan", "dipinjam")  # status peminjaman yang masih memakai stok


def _muat():  # baca data awal dari JSON lalu simpan sebagai dict {id: data}
    data = json.loads((Path(__file__).parent / "data" / "seed.json").read_text())
    for user in data["users"]:
        user["password"] = hash_password(DEMO_PASSWORD)
    return {nama: {baris["id"]: baris for baris in isi} for nama, isi in data.items()}


db = _muat()  # semua data hidup di memori, tanpa database


def id_baru(nama):
    return max(db[nama], default=0) + 1


def dipakai(item_id, kecuali=None):  # jumlah unit yang sedang diajukan atau dipinjam
    return sum(
        loan["qty"]
        for loan in db["loans"].values()
        if loan["item_id"] == item_id and loan["status"] in AKTIF and loan["id"] != kecuali
    )
