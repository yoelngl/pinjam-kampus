#!/bin/bash
# User data EC2 apache: memasang apache2 dan mengganti halaman utamanya
apt-get update -y
apt-get install -y apache2
cat > /var/www/html/index.html <<'HTML'
<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><title>Kelompok IF-48-PJJ-03</title></head>
<body>
  <h1>Kelompok IF-48-PJJ-03</h1>
  <ul>
    <li>Yoel Gabriel Nainggolan (103042400060)</li>
    <li>Cevin Pratama Sundora (103042680001)</li>
  </ul>
</body>
</html>
HTML
systemctl enable --now apache2
