#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
user="$(id -un)"
node="$(command -v node)"
test -d "$root/router/node_modules/ws"
cert="$root/router/cert.pem"
read -r -p "Router TLS CA/certificate path [$cert]: " input
cert="${input:-$cert}"
test -r "$cert"
read -r -p "Local router TLS URL [wss://adrian-pi.local:3000]: " url
url="${url:-wss://adrian-pi.local:3000}"
read -r -s -p "Relay token from PC1: " token
echo
[[ "$token" =~ ^[a-f0-9]{64}$ ]] || { echo "Invalid token"; exit 1; }
sudo install -d -m 700 /etc/electric-sea
printf 'RELAY_TOKEN=%s\nRELAY_URL=wss://relay.postoccupancy.com/publish\nROUTER_URL=%s\nROUTER_CA_FILE="%s"\n' "$token" "$url" "$cert" | sudo tee /etc/electric-sea/relay.env >/dev/null
sudo chmod 600 /etc/electric-sea/relay.env
unset token
sudo tee /etc/systemd/system/electric-sea-publisher.service >/dev/null <<EOF
[Unit]
Description=Electric Sea scalar relay publisher
After=network-online.target rf-router.service
Wants=network-online.target

[Service]
User=$user
WorkingDirectory=$root/router
EnvironmentFile=/etc/electric-sea/relay.env
Environment=NODE_PATH=$root/router/node_modules
ExecStart=$node $root/relay/publisher.js
Restart=always
RestartSec=5
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now electric-sea-publisher.service
sudo systemctl restart electric-sea-publisher.service
sudo systemctl status electric-sea-publisher.service --no-pager
