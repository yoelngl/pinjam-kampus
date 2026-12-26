#!/bin/bash
# User data EC2 back-end: menjalankan FastAPI sebagai service systemd di port 8000
set -e
apt-get update -y
apt-get install -y git python3-venv openssl
git clone --depth 1 https://github.com/yoelngl/pinjam-kampus.git /opt/pinjam-kampus
cd /opt/pinjam-kampus/backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

# Password akun awal dibuat acak dan hanya bisa dibaca root. ALLOWED_ORIGINS diganti setelah front-end punya DNS.
umask 077
cat > /etc/pinjam-kampus.env <<ENV
SECRET_KEY=$(openssl rand -hex 32)
DEMO_PASSWORD=$(openssl rand -hex 8)
ALLOWED_ORIGINS=http://localhost
ENV

cp ../deploy/backend.service /etc/systemd/system/pinjam-kampus.service
systemctl daemon-reload
systemctl enable --now pinjam-kampus
