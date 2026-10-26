param([string]$NpmCli)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$version = (Get-Content (Join-Path $projectRoot 'package.json') -Raw | ConvertFrom-Json).version
$stage = Join-Path $projectRoot ('dist/build-' + [guid]::NewGuid().ToString('N'))
$appFolder = Join-Path $stage 'BayTap'
New-Item -ItemType Directory -Path $appFolder -Force | Out-Null
$files = @('server.js', 'software-launcher.js', 'bridge.js', 'shortcuts.js', 'keyboard.ps1', 'input.cs', 'start.cmd', 'create-shortcut.ps1', 'Create BayTap Shortcut.cmd', 'package.json', 'package-lock.json', 'README.md', 'CHANGELOG.md')
foreach ($file in $files) { Copy-Item -LiteralPath (Join-Path $projectRoot $file) -Destination $appFolder }
foreach ($folder in @('public', 'docs')) { Copy-Item -LiteralPath (Join-Path $projectRoot $folder) -Destination $appFolder -Recurse }
$runtime = Join-Path $appFolder 'runtime'
New-Item -ItemType Directory -Path $runtime | Out-Null
$nodePath = (Get-Command node -ErrorAction Stop).Source
if ((& $nodePath -p 'process.arch') -ne 'x64') { throw 'Use the Windows x64 Node runtime to build this package.' }
Copy-Item -LiteralPath $nodePath -Destination (Join-Path $runtime 'node.exe')
$nodeVersion = & $nodePath -p 'process.versions.node'
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/nodejs/node/v$nodeVersion/LICENSE" -OutFile (Join-Path $runtime 'NODE-LICENSE.txt')
Push-Location $appFolder
try {
 if ($NpmCli) { & $nodePath $NpmCli ci --omit=dev --ignore-scripts --no-audit --no-fund }
 else { & npm.cmd ci --omit=dev --ignore-scripts --no-audit --no-fund }
 if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
} finally { Pop-Location }
$archive = Join-Path $projectRoot ('dist/baytap-' + $version + '-windows-x64.zip')
Compress-Archive -LiteralPath $appFolder -DestinationPath $archive -Force
Get-FileHash -LiteralPath $archive -Algorithm SHA256 | Format-List
Write-Output ('Portable app: ' + $archive)
