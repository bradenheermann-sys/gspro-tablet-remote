$ErrorActionPreference = 'Stop'
$shell = New-Object -ComObject WScript.Shell
$desktop = [Environment]::GetFolderPath('Desktop')
$shortcut = $shell.CreateShortcut((Join-Path $desktop 'BayTap.lnk'))
$shortcut.TargetPath = Join-Path $PSScriptRoot 'start.cmd'
$shortcut.WorkingDirectory = $PSScriptRoot
$shortcut.IconLocation = (Join-Path $PSScriptRoot 'public/assets/baytap.ico') + ',0'
$shortcut.Description = 'BayTap — your bay, one tap away. GSPro tablet remote.'
$shortcut.Save()
Write-Output 'BayTap shortcut created on your desktop.'
