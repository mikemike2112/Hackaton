# Avvia l'ambiente DEV condiviso (Docker Desktop richiesto).
Set-Location (Split-Path $PSScriptRoot)
if (-not (Test-Path .env)) {
  Copy-Item .env.example .env
  Write-Warning ".env creato da .env.example: inserisci le chiavi Supabase (te le passa il coordinatore) e rilancia."
}
docker compose up --build
