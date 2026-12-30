#Requires -Version 5.1
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][string] $KanataDir,
    [ValidateSet('Check', 'Deploy', 'Rollback')][string] $Action = 'Check',
    [ValidateSet('Basic', 'Plus')][string] $Profile = 'Basic',
    [string] $Validator
)

$ErrorActionPreference = 'Stop'
$runtime = (Get-Item -LiteralPath $KanataDir -ErrorAction Stop).FullName
if (-not [IO.Directory]::Exists($runtime)) { throw 'KanataDir must point to a directory.' }
$live = Join-Path $runtime 'kanata.kbd'
$previous = Join-Path $runtime 'kanata.kbd.bak'
$root = Split-Path -Path $PSScriptRoot -Parent
$basic = Join-Path $root 'config\kanata.kbd'
$plus = Join-Path $root 'experimental\plus.kbd'
if ($live -ieq $basic) { throw 'Keep the runtime separate from the project config directory.' }
if ($Action -eq 'Rollback') {
    if ($PSBoundParameters.ContainsKey('Profile')) { throw 'Rollback uses the backup, not a profile.' }
    $source = $previous
} elseif ($Profile -eq 'Plus') {
    $source = $plus
} else {
    $source = $basic
}
if (-not [IO.File]::Exists($source)) { throw "Missing source configuration: $source" }
if (-not $Validator) { $Validator = Join-Path $runtime 'kanata.exe' }
$checker = (Get-Item -LiteralPath $Validator -ErrorAction Stop).FullName

function Test-KanataLayoutFile {
    param([Parameter(Mandatory)][string] $Path)
    # A pipeline makes PowerShell wait for both console and GUI builds.
    & $checker --check --no-wait --cfg $Path | Out-Host
    if ($LASTEXITCODE -ne 0) { throw "Configuration check failed for $Path" }
}

function Get-KanataRuntimeEntry {
    param([Parameter(Mandatory)][string] $Path)
    # Mirror the two project includes, never include the entry itself.
    $lines = foreach ($line in [IO.File]::ReadAllLines($Path)) {
        if ($line.Trim() -cnotmatch '^\(include "\.\./layout/([a-zA-Z0-9_-]+\.kbd)"\)$') {
            throw "Unexpected layout entry in $Path - $line"
        }
        $modulePath = Join-Path (Join-Path $root 'layout') $Matches[1]
        if (-not [IO.File]::Exists($modulePath)) { throw "Missing layout module: $modulePath" }
        '(include "' + $modulePath.Replace('\', '/') + '")'
    }
    if (@($lines).Count -ne 2) { throw "Expected two layout modules in $Path" }
    return ($lines -join [Environment]::NewLine) + [Environment]::NewLine
}

if ($Action -ne 'Rollback') {
    $content = Get-KanataRuntimeEntry -Path $source
    Test-KanataLayoutFile -Path $source
}
if ($Action -eq 'Check') {
    Write-Output "Valid: $source"
    return
}
foreach ($entry in @($live, $previous)) {
    if (Test-Path -LiteralPath $entry) {
        $item = Get-Item -LiteralPath $entry -Force
        if ($item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw "Refusing to replace a directory or link: $entry"
        }
    }
}
if ($Action -eq 'Rollback') {
    if (-not [IO.File]::Exists($live)) { throw 'No active file to swap. Restore the backup manually.' }
    # Old releases pointed at a project entry, which now contains includes.
    # Expand that exact legacy reference, leaving standalone backups intact.
    $content = $null
    $saved = [IO.File]::ReadAllText($previous).Trim()
    foreach ($profilePath in @($basic, $plus)) {
        if ($saved -eq ('(include "' + $profilePath.Replace('\', '/') + '")')) {
            $content = Get-KanataRuntimeEntry -Path $profilePath
            break
        }
    }
}
if (-not $PSCmdlet.ShouldProcess($live, "$Action from $source")) { return }

# Kanata accepts a single level of includes. Validate the entry file in its final directory.
$staged = Join-Path $runtime ('kanata-' + [guid]::NewGuid().ToString('N') + '.tmp.kbd')
try {
    if ($null -ne $content) {
        [IO.File]::WriteAllText($staged, $content, [Text.UTF8Encoding]::new($false))
    } else {
        # A previous entry can be a reference or a standalone pre-migration config.
        [IO.File]::Copy($source, $staged, $false)
    }
    Test-KanataLayoutFile -Path $staged
    if ([IO.File]::Exists($live)) {
        if ((Get-FileHash -LiteralPath $staged).Hash -eq (Get-FileHash -LiteralPath $live).Hash) {
            Write-Output 'Entry already up to date. Reload Kanata to apply any layout edits.'
            return
        }
        [IO.File]::Replace($staged, $live, $previous)
    } else {
        [IO.File]::Move($staged, $live)
    }
} finally {
    if ([IO.File]::Exists($staged)) { Remove-Item -LiteralPath $staged -Force }
}
Write-Output "Updated $live. Reload from the Kanata tray menu or restart Kanata."
