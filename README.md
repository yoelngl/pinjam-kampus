# PinjamKampus

Aplikasi peminjaman alat kampus untuk tugas Komputasi Awan dan Terdistribusi (CAK3EAB3), kelas IF-48-PJJ-03.

Aplikasi: https://pinjamkampus-if48pjj.vercel.app, API: https://pinjam-kampus-api.vercel.app/api/health

- `frontend/`: React, TypeScript, Vite
- `backend/`: FastAPI. Data disimpan sebagai dict di memori dan diisi dari `data/seed.json`, jadi perubahan hilang saat server dimulai ulang.
- `deploy/`: konfigurasi nginx dan systemd untuk EC2
- `tugas/`: script AWS untuk tugas 11, 14, dan 15, serta rekaman load balancer (`tugas/tugas15/alb.gif`)

## Menjalankan di komputer sendiri

Back-end (Python 3.12 ke atas):

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env      # lalu ganti isinya
.venv/bin/uvicorn main:app --reload --port 8000
```

Front-end (Node 22 ke atas):

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Akun awal memakai NIM di `backend/data/seed.json` dengan password `DEMO_PASSWORD`. Admin memakai NIM `100000001`.

Menjalankan tes: `cd backend && .venv/bin/pytest`

## Konfigurasi

| Variabel | Dipakai di | Isi |
| --- | --- | --- |
| `SECRET_KEY` | back-end | kunci penanda tangan token login |
| `DEMO_PASSWORD` | back-end | password awal akun di seed.json |
| `ALLOWED_ORIGINS` | back-end | alamat front-end yang diizinkan, pisahkan dengan koma |
| `VITE_API_URL` | front-end (saat build) | alamat back-end tanpa garis miring di akhir |
