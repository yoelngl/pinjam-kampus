#!/bin/bash
# Mencatat kondisi server dan memberi peringatan kalau disk hampir penuh.
# Pemakaian: ./cek-server.sh [batas_persen_disk]

batas=${1:-80} # batas pemakaian disk, default 80%
log="$HOME/cek-server.log" # hasil setiap pengecekan disimpan di sini

disk=$(df --output=pcent / | tail -1 | tr -dc '0-9') # persen disk yang terpakai
ram=$(free | awk '/^Mem:/ {printf "%d", $3 / $2 * 100}') # persen RAM yang terpakai
beban=$(cut -d ' ' -f 1 /proc/loadavg) # rata-rata beban CPU 1 menit

echo "Waktu     : $(date '+%Y-%m-%d %H:%M:%S')"
echo "Hostname  : $(hostname)"
echo "OS        : $(. /etc/os-release && echo "$PRETTY_NAME")"
echo "CPU       : $(nproc) vCPU, beban $beban"
echo "RAM       : $ram% terpakai"
echo "Disk (/)  : $disk% terpakai"

if [ "$disk" -ge "$batas" ]; then
    status="PERINGATAN: disk sudah melewati $batas%"
else
    status="AMAN: disk masih di bawah $batas%"
fi
echo "Status    : $status"
echo "$(date '+%F %T') disk=$disk% ram=$ram% beban=$beban $status" >> "$log"
