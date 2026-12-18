# Ferma tutto e cancella i volumi (ricrea i node_modules). Da lanciare dopo modifiche a package.json.
Set-Location (Split-Path $PSScriptRoot)
docker compose down -v
