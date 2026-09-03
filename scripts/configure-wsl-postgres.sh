#!/usr/bin/env bash
set -euo pipefail

conf="/etc/postgresql/18/main/postgresql.conf"
hba="/etc/postgresql/18/main/pg_hba.conf"

sed -i "s/^#listen_addresses = 'localhost'.*/listen_addresses = '*'/" "$conf"

entry="host    all             all             172.16.0.0/12           scram-sha-256"
if ! grep -Fxq "$entry" "$hba"; then
  printf '\n%s\n' "$entry" >> "$hba"
fi

pg_ctlcluster 18 main restart
ss -ltnp | grep 5432
