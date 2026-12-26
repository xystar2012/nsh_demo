# 本地 NSH CLI（从 nsh-windows-x86_64.zip 解压到 %LOCALAPPDATA%\nsh）
$NshBin = Join-Path $env:LOCALAPPDATA "nsh\bin\nsh\bin"
if (-not (Test-Path (Join-Path $NshBin "nsh.exe"))) {
    $Zip = "D:\download\nsh-windows-x86_64.zip"
    if (-not (Test-Path $Zip)) {
        throw "未找到 nsh.exe，请将 zip 放到 $Zip 或手动解压到 $env:LOCALAPPDATA\nsh"
    }
    $dest = Join-Path $env:LOCALAPPDATA "nsh"
    New-Item -ItemType Directory -Force -Path $dest | Out-Null
    Expand-Archive -Path $Zip -DestinationPath $dest -Force
}
$CargoBin = Join-Path $env:USERPROFILE ".cargo\bin"
$env:Path = "$CargoBin;$NshBin;$env:Path"
Write-Host "rustc: $( & (Join-Path $CargoBin 'rustc.exe') --version )"
Write-Host "nsh: $( & (Join-Path $NshBin 'nsh.exe') --version )"
Write-Host "在项目根目录运行: nsh run --target windows"