import base64
import hashlib
import hmac
import os
import time

from config import SECRET_KEY

MASA_BERLAKU = 8 * 3600  # token berlaku 8 jam


def hash_password(password):
    salt = os.urandom(16)
    return salt + hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 200_000)


def cek_password(password, tersimpan):
    salt, digest = tersimpan[:16], tersimpan[16:]
    return hmac.compare_digest(digest, hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 200_000))


def _tanda_tangan(isi):
    return hmac.new(SECRET_KEY, isi.encode(), hashlib.sha256).hexdigest()


def buat_token(user_id):  # token ditandatangani, jadi server tidak perlu menyimpan sesi
    isi = base64.urlsafe_b64encode(f"{user_id}:{int(time.time()) + MASA_BERLAKU}".encode()).decode()
    return f"{isi}.{_tanda_tangan(isi)}"


def baca_token(token):  # kembalikan id user, atau None kalau token palsu atau kedaluwarsa
    isi, _, tanda = token.partition(".")
    if not hmac.compare_digest(tanda.encode(), _tanda_tangan(isi).encode()):
        return None
    user_id, habis = base64.urlsafe_b64decode(isi).decode().split(":")
    return int(user_id) if int(habis) > time.time() else None
