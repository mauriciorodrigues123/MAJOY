# ============================================================================
# scripts/instalar-android.ps1
# Instala, SEM precisar de administrador, o que é necessário para gerar o APK:
#   - JDK 17 (Microsoft OpenJDK)
#   - Android SDK (command-line tools + platform-tools + platform + build-tools)
# Tudo vai para: %LOCALAPPDATA%\majoy-tools
# Rode com:  powershell -ExecutionPolicy Bypass -File scripts\instalar-android.ps1
# ============================================================================

$ErrorActionPreference = "Stop"
# Desativa a barra de progresso: deixa o download MUITO mais rapido no PowerShell 5.
$ProgressPreference = "SilentlyContinue"

# Funcao de download rapida (usa o WebClient, sem os travamentos do Invoke-WebRequest).
function Baixar-Arquivo {
  param([string]$Url, [string]$Destino)
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $cliente = New-Object System.Net.WebClient
  try {
    $cliente.DownloadFile($Url, $Destino)
  } finally {
    $cliente.Dispose()
  }
}

$base = Join-Path $env:LOCALAPPDATA "majoy-tools"
New-Item -ItemType Directory -Force -Path $base | Out-Null
Write-Host "Pasta das ferramentas: $base"

# --------------------------------------------------------------------- JDK 17
$jdkRaiz = Join-Path $base "jdk17"
$javaExe = Get-ChildItem -Path $jdkRaiz -Recurse -Filter "java.exe" -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -match "\\bin\\java\.exe$" } | Select-Object -First 1

if (-not $javaExe) {
  Write-Host "Baixando o JDK 17..."
  $jdkZip = Join-Path $base "jdk17.zip"
  Baixar-Arquivo -Url "https://aka.ms/download-jdk/microsoft-jdk-17-windows-x64.zip" -Destino $jdkZip
  Write-Host "Extraindo o JDK..."
  Expand-Archive -Path $jdkZip -DestinationPath $jdkRaiz -Force
  Remove-Item $jdkZip -Force
  $javaExe = Get-ChildItem -Path $jdkRaiz -Recurse -Filter "java.exe" -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -match "\\bin\\java\.exe$" } | Select-Object -First 1
}
$javaHome = Split-Path (Split-Path $javaExe.FullName -Parent) -Parent
Write-Host "JAVA_HOME = $javaHome"

# ---------------------------------------------------- Android command-line tools
$sdkDir = Join-Path $base "android-sdk"
$cmdlineLatest = Join-Path $sdkDir "cmdline-tools\latest"

if (-not (Test-Path (Join-Path $cmdlineLatest "bin\sdkmanager.bat"))) {
  # Tenta uma lista de builds conhecidos das command-line tools, do mais novo ao mais antigo.
  # Assim não dependemos da página (que é renderizada via JavaScript) para descobrir a URL.
  $builds = @("14742923", "13114758", "12266719", "11076708")
  $toolsZip = Join-Path $base "cmdline-tools.zip"
  $baixou = $false
  foreach ($build in $builds) {
    $url = "https://dl.google.com/android/repository/commandlinetools-win-${build}_latest.zip"
    Write-Host "Tentando baixar as command-line tools: $url"
    try {
      Baixar-Arquivo -Url $url -Destino $toolsZip
      $baixou = $true
      Write-Host "Download concluido."
      break
    } catch {
      Write-Host "Build $build indisponivel, tentando outro..."
    }
  }
  if (-not $baixou) { throw "Nao foi possivel baixar as command-line tools do Android." }
  $tmp = Join-Path $base "cmdline-tmp"
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
  Expand-Archive -Path $toolsZip -DestinationPath $tmp -Force
  New-Item -ItemType Directory -Force -Path $cmdlineLatest | Out-Null
  Move-Item (Join-Path $tmp "cmdline-tools\*") $cmdlineLatest -Force
  Remove-Item $tmp -Recurse -Force
  Remove-Item $toolsZip -Force
}
Write-Host "ANDROID_HOME = $sdkDir"

# --------------------------------------------------------- Variáveis da sessão
$env:JAVA_HOME = $javaHome
$env:ANDROID_HOME = $sdkDir
$env:ANDROID_SDK_ROOT = $sdkDir
$env:PATH = "$javaHome\bin;" + (Join-Path $sdkDir "platform-tools") + ";" +
  (Join-Path $cmdlineLatest "bin") + ";" + $env:PATH

$sdkmanager = Join-Path $cmdlineLatest "bin\sdkmanager.bat"

# ------------------------------------------------------- Aceitar as licenças
Write-Host "Aceitando as licenças do SDK..."
1..50 | ForEach-Object { "y" } | & $sdkmanager --sdk_root=$sdkDir --licenses | Out-Null

# ------------------------------------------------------- Instalar os pacotes
Write-Host "Instalando pacotes do SDK (pode demorar)..."
& $sdkmanager --sdk_root=$sdkDir "platform-tools" "platforms;android-37.0" "build-tools;37.0.0"

Write-Host ""
Write-Host "=============================================="
Write-Host "CONCLUIDO!"
Write-Host "JAVA_HOME     = $javaHome"
Write-Host "ANDROID_HOME  = $sdkDir"P
Write-Host "=============================================="
