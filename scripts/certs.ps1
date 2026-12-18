# Genera certificati HTTPS locali per localhost in ./certs (ignorata da git).
# Requisito: mkcert  ->  winget install FiloSottile.mkcert
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
New-Item -ItemType Directory -Force "$root\certs" | Out-Null
mkcert -install
mkcert -cert-file "$root\certs\localhost.pem" -key-file "$root\certs\localhost-key.pem" localhost 127.0.0.1 ::1
Write-Host "Certificati creati in $root\certs"
