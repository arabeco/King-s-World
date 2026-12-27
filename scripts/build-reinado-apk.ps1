$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location $projectRoot
$signingDirectory = Join-Path $projectRoot ('.android-qa/signing-' + [guid]::NewGuid().ToString('N'))
$storePasswordFile = Join-Path $signingDirectory 'store.pass'
$keyPasswordFile = Join-Path $signingDirectory 'key.pass'
try {
    $signingValues = @{}
    Get-Content -LiteralPath 'android/keystore.properties' | ForEach-Object {
        if ($_ -match '^([^#=]+)=(.*)$') { $signingValues[$matches[1].Trim()] = $matches[2].Trim() }
    }
    New-Item -ItemType Directory -Path $signingDirectory | Out-Null
    [IO.File]::WriteAllText($storePasswordFile, $signingValues['storePassword'], [Text.UTF8Encoding]::new($false))
    [IO.File]::WriteAllText($keyPasswordFile, $signingValues['keyPassword'], [Text.UTF8Encoding]::new($false))
    $uploadKeyPath = Join-Path (Resolve-Path 'android').Path $signingValues['storeFile']
    $bundleClasspath = (Get-Content -LiteralPath 'reports/kw-fluxo-cozy/bundletool-classpath.txt' -Raw).Trim()
    $aaptBinary = Join-Path $env:LOCALAPPDATA "Android/Sdk/build-tools/36.1.0/aapt2.exe"
    & java -cp $bundleClasspath com.android.tools.build.bundletool.BundleToolMain build-apks --bundle=.android-qa/KingsWorld-1.1.17-code35.aab --output=.android-qa/KingsWorld-1.1.17-code35.apks --mode=universal --overwrite "--aapt2=$aaptBinary" "--ks=$uploadKeyPath" "--ks-key-alias=$($signingValues['keyAlias'])" "--ks-pass=file:$storePasswordFile" "--key-pass=file:$keyPasswordFile"
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao derivar APK do AAB.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [IO.Compression.ZipFile]::OpenRead((Join-Path $projectRoot '.android-qa/KingsWorld-1.1.17-code35.apks'))
    try {
        [IO.Compression.ZipFileExtensions]::ExtractToFile($archive.GetEntry('universal.apk'), (Join-Path $projectRoot '.android-qa/KingsWorld-1.1.17-code35-universal.apk'), $true)
    } finally { $archive.Dispose() }
    Write-Output 'PASS APK universal derivado do AAB assinado.'
} finally {
    foreach ($passwordPath in @($storePasswordFile, $keyPasswordFile)) {
        if (Test-Path -LiteralPath $passwordPath) { Remove-Item -LiteralPath $passwordPath -Force }
    }
    if (Test-Path -LiteralPath $signingDirectory) { Remove-Item -LiteralPath $signingDirectory }
    Pop-Location
}
