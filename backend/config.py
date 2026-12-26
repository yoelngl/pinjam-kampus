import os

from dotenv import load_dotenv

load_dotenv()  # saat development nilai dibaca dari file .env, di server dari environment asli

SECRET_KEY = os.environ["SECRET_KEY"].encode()  # kunci untuk menandatangani token login
DEMO_PASSWORD = os.environ["DEMO_PASSWORD"]  # password awal untuk akun di data/seed.json
ALLOWED_ORIGINS = os.environ["ALLOWED_ORIGINS"].split(",")  # alamat front-end yang boleh memanggil API
