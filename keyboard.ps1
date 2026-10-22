$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Add-Type -Path (Join-Path $PSScriptRoot 'input.cs')
[Console]::WriteLine('{"ready":true}')
try {
 while ($null -ne ($line = [Console]::ReadLine())) {
  try {
   $command = ConvertFrom-Json $line
   $result = @{ ok = $true }
   switch ($command.op) {
    'status' { $result.state = [GolfInput]::Status() }
    'tap' { [GolfInput]::Tap([int[]]$command.keys) }
    'hold' { [GolfInput]::Hold($command.id, [int[]]$command.keys, [bool]$command.mouse) }
    'renew' { [GolfInput]::Renew($command.id) }
    'release' { [GolfInput]::Release($command.id) }
    'pointer' { [GolfInput]::Pointer($command.kind, [int]$command.dx, [int]$command.dy, [int]$command.delta) }
    'text' { [GolfInput]::Text($command.text) }
    default { throw 'Unknown input command' }
   }
   [Console]::WriteLine((ConvertTo-Json -Compress $result))
  } catch {
   [GolfInput]::Release($null)
   [Console]::WriteLine((ConvertTo-Json -Compress @{ ok = $false; error = $_.Exception.GetBaseException().Message }))
  }
 }
} finally { [GolfInput]::Release($null) }
