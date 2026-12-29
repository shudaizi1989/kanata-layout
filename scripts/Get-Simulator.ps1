#Requires -Version 5.1
# Optional initial setup for a fresh clone. This script never executes downloaded code.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Path $PSScriptRoot -Parent
$cache = Join-Path $root '.local\simulator'
$pins = Get-Content -LiteralPath (Join-Path $root 'tests\simulator.json') -Raw | ConvertFrom-Json
[IO.Directory]::CreateDirectory($cache) | Out-Null
foreach ($name in @('kanata_wasm.mjs', 'kanata_wasm_bg.wasm')) {
    $target = Join-Path $cache $name
    if ((Test-Path -LiteralPath $target -PathType Leaf) -and
        (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -eq $pins.$name) {
        Write-Output "Already verified: $name"
        continue
    }
    $url = 'https://jtroo.github.io/' + $name.Replace('.mjs', '.js')
    $temp = Join-Path $cache ([guid]::NewGuid().ToString('N') + '.tmp')
    try {
        Invoke-WebRequest -Uri $url -OutFile $temp -UseBasicParsing -TimeoutSec 60
        if ((Get-FileHash -LiteralPath $temp -Algorithm SHA256).Hash -ne $pins.$name) {
            throw "Simulator changed upstream. Review $url before updating tests/simulator.json."
        }
        Copy-Item -LiteralPath $temp -Destination $target -Force
        Write-Output "Saved and verified: $name"
    } finally {
        if ([IO.File]::Exists($temp)) { Remove-Item -LiteralPath $temp -Force }
    }
}
