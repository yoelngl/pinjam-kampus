import os
from datetime import timedelta

os.environ.update(SECRET_KEY="uji", DEMO_PASSWORD="password-uji", ALLOWED_ORIGINS="http://localhost:5173")

import pytest
from fastapi.testclient import TestClient

import main
import store


@pytest.fixture
def client():
    store.db.update(store._muat())  # setiap tes mulai dari data awal
    return TestClient(main.app)


def masuk(client, nim):
    token = client.post("/api/auth/login", json={"nim": nim, "password": "password-uji"}).json()["token"]
    return {"Authorization": f"Bearer {token}"}


def tanggal(hari):
    return (main.hari_ini() + timedelta(days=hari)).isoformat()


def ajukan(client, header, **ubah):
    data = {"item_id": 5, "qty": 1, "keperluan": "tes", "kembali": tanggal(3), **ubah}
    return client.post("/api/loans", json=data, headers=header)


def test_token_palsu_ditolak(client):
    token = masuk(client, "103042400060")["Authorization"]
    for header in ({}, {"Authorization": token[:-1] + ("0" if token[-1] != "0" else "1")}, {"Authorization": "Bearer abc"}):
        assert client.get("/api/items", headers=header).status_code == 401


def test_register_tidak_bisa_jadi_admin(client):
    data = {"nama": "Baru", "nim": "123456789", "password": "rahasia123", "role": "admin"}
    hasil = client.post("/api/auth/register", json=data)
    assert hasil.status_code == 201 and hasil.json()["user"]["role"] == "mahasiswa"
    assert client.post("/api/auth/register", json=data).status_code == 409


def test_crud_barang_hanya_admin(client):
    data = {"nama": "Mikrofon", "kategori": "Audio", "lokasi": "Aula", "stok": 2}
    assert client.post("/api/items", json=data, headers=masuk(client, "103042400060")).status_code == 403
    admin = masuk(client, "100000001")
    id_ = client.post("/api/items", json=data, headers=admin).json()["id"]
    assert client.put(f"/api/items/{id_}", json={**data, "stok": 5}, headers=admin).json()["tersedia"] == 5
    assert client.delete(f"/api/items/{id_}", headers=admin).status_code == 204
    assert client.delete("/api/items/4", headers=admin).status_code == 409  # masih dipinjam


def test_crud_user(client):
    admin = masuk(client, "100000001")
    data = {"nama": "Sari", "nim": "555666777", "password": "rahasia123", "role": "mahasiswa"}
    user = client.post("/api/users", json=data, headers=admin).json()
    assert "password" not in user
    ubah = {"nama": "Sari D", "nim": "555666777", "role": "admin"}
    assert client.put(f"/api/users/{user['id']}", json=ubah, headers=admin).json()["role"] == "admin"
    assert client.delete(f"/api/users/{user['id']}", headers=admin).status_code == 204
    assert client.delete("/api/users/1", headers=admin).status_code == 409  # diri sendiri
    assert client.delete("/api/users/2", headers=admin).status_code == 409  # punya peminjaman


def test_stok_dan_tanggal(client):
    yoel = masuk(client, "103042400060")
    assert ajukan(client, yoel, qty=4).status_code == 409  # stok cuma 3
    assert ajukan(client, yoel, qty=0).status_code == 422
    assert ajukan(client, yoel, kembali=tanggal(-1)).status_code == 422
    assert ajukan(client, yoel, kembali=tanggal(15)).status_code == 422
    assert ajukan(client, yoel, qty=3).status_code == 201
    assert ajukan(client, yoel).status_code == 409  # stok habis


def test_alur_status(client):
    yoel, cevin, admin = (masuk(client, n) for n in ("103042400060", "103042680001", "100000001"))
    id_ = ajukan(client, yoel, qty=3).json()["id"]
    url = f"/api/loans/{id_}"
    ubah = {"qty": 2, "keperluan": "tes", "kembali": tanggal(2)}
    assert client.put(url, json=ubah, headers=cevin).status_code == 404  # bukan miliknya
    assert client.put(url, json=ubah, headers=yoel).json()["qty"] == 2
    assert client.put(f"{url}/status", json={"status": "dikembalikan"}, headers=admin).status_code == 409
    assert client.put(f"{url}/status", json={"status": "dipinjam"}, headers=yoel).status_code == 403
    assert client.put(f"{url}/status", json={"status": "dipinjam"}, headers=admin).status_code == 200
    assert client.put(url, json=ubah, headers=yoel).status_code == 409
    assert client.delete(url, headers=yoel).status_code == 409
    assert client.put(f"{url}/status", json={"status": "dikembalikan"}, headers=admin).status_code == 200
    tersedia = {i["id"]: i["tersedia"] for i in client.get("/api/items", headers=yoel).json()}
    assert tersedia[5] == 3  # stok kembali penuh
    assert client.delete(url, headers=admin).status_code == 204
