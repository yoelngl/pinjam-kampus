#!/bin/bash
# User data EC2 front-end: build React lalu disajikan nginx
set -e
API=http://GANTI_DENGAN_PUBLIC_DNS_BACKEND:8000

apt-get update -y
apt-get install -y nginx git curl
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs

git clone --depth 1 https://github.com/yoelngl/pinjam-kampus.git /opt/pinjam-kampus
cd /opt/pinjam-kampus/frontend
npm ci
VITE_API_URL=$API npm run build

mkdir -p /var/www/pinjam-kampus
cp -r dist/. /var/www/pinjam-kampus/
cp ../deploy/nginx-default /etc/nginx/sites-available/default
nginx -t
systemctl enable nginx
systemctl restart nginx
