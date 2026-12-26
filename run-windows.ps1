$NshExe = Join-Path $env:LOCALAPPDATA "nsh\bin\nsh\bin\nsh.exe"
if (-not (Test-Path $NshExe)) {
    Write-Error "未找到 nsh：$NshExe`n请先运行 scripts\setup-nsh.ps1"
    exit 1
}
# rustup 的 cargo/rustc 需优先于 PATH 中旧版 Rust（nsh 0.11 需要 rustc >= 1.97）
$CargoBin = Join-Path $env:USERPROFILE ".cargo\bin"
if (Test-Path $CargoBin) { $env:Path = "$CargoBin;$env:Path" }
Set-Location $PSScriptRoot
& $NshExe run --target windows @args