#Requires -Version 5.1
# Exercise the real validator without touching the user's Kanata directory.
param([Parameter(Mandatory)][string] $Validator)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$manage = Join-Path $root 'scripts\Manage-Layout.ps1'
$temp = Join-Path ([IO.Path]::GetTempPath()) ('Kanata test ' + [guid]::NewGuid().ToString('N'))
$live = Join-Path $temp 'kanata.kbd'
$backup = $live + '.bak'
$options = @{ KanataDir = $temp; Validator = $Validator }

function Assert-LayoutEntry([string] $Path, [string] $Profile) {
    $dir = (Join-Path $root 'layout').Replace('\', '/')
    $lines = [IO.File]::ReadAllLines($Path)
    if ($lines.Count -ne 2 -or
        $lines[0] -cne ('(include "' + $dir + '/common.kbd")') -or
        $lines[1] -cne ('(include "' + $dir + '/' + $Profile + '.kbd")')) {
        throw "Unexpected $Profile entry in $Path"
    }
}

New-Item -ItemType Directory -Path $temp | Out-Null
try {
    & $manage @options -Action Deploy -WhatIf
    if (Test-Path -LiteralPath $live) { throw 'WhatIf wrote a file' }
    & $manage @options -Action Deploy
    Assert-LayoutEntry $live 'basic'
    & $manage @options -Action Deploy -Profile Plus
    Assert-LayoutEntry $live 'plus'
    Assert-LayoutEntry $backup 'basic'
    & $manage @options -Action Deploy -Profile Plus
    Assert-LayoutEntry $backup 'basic'
    & $manage @options -Action Rollback
    Assert-LayoutEntry $live 'basic'
    Assert-LayoutEntry $backup 'plus'

    # The old deploy script wrote one absolute include pointing to a project entry.
    $legacy = (Join-Path $root 'experimental\plus.kbd').Replace('\', '/')
    [IO.File]::WriteAllText($backup, '(include "' + $legacy + '")')
    & $manage @options -Action Rollback
    Assert-LayoutEntry $live 'plus'
    Assert-LayoutEntry $backup 'basic'

    $standalone = '(defsrc a)' + [Environment]::NewLine + '(deflayer base a)'
    [IO.File]::WriteAllText($backup, $standalone)
    & $manage @options -Action Rollback
    if ([IO.File]::ReadAllText($live) -cne $standalone) { throw 'Standalone backup changed' }
    & $manage @options -Action Rollback
    Assert-LayoutEntry $live 'plus'

    Write-Output 'Expect one validation error for an intentionally invalid backup.'
    [IO.File]::WriteAllText($backup, '(invalid-kanata-config)')
    $rejected = $false
    try { & $manage @options -Action Rollback } catch {
        if ($_.Exception.Message -notlike 'Configuration check failed*') { throw }
        $rejected = $true
    }
    if (-not $rejected) { throw 'Invalid backup was accepted' }
    Assert-LayoutEntry $live 'plus'
    Write-Output 'Deployment and rollback checks passed.'
} finally {
    foreach ($path in @($live, $backup)) {
        if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path }
    }
    [IO.Directory]::Delete($temp)
}
