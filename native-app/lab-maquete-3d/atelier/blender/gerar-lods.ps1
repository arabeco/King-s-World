param(
    [Parameter(Mandatory)][string] $Blender,
    [Parameter(Mandatory)][string] $GltfModules,
    [string] $Output,
    [ValidateSet("CasaAzul", "Residencial", "Estalagem", "CasaAzulCidade", "EstalagemCidade")][string] $Familia = "CasaAzul"
)

$ErrorActionPreference = 'Stop'
$atelier = Split-Path $PSScriptRoot -Parent
$lab = Split-Path $atelier -Parent
$entry = if ($Familia -like 'Estalagem*') { 'estalagem.py' } else { 'casa_azul.py' }
$profileArgs = @()
if ($Familia -eq 'Residencial') { $profileArgs = @('--residencial') }
if ($Familia -like '*Cidade') { $profileArgs = @('--cidade') }
if (-not $Output) {
    $filename = @{
        CasaAzul = 'casa-azul-jogo.glb'
        Residencial = 'casa-azul-residencial.glb'
        Estalagem = 'estalagem-autoral.glb'
        CasaAzulCidade = 'casa-azul-cidade.glb'
        EstalagemCidade = 'estalagem-cidade.glb'
    }[$Familia]
    $Output = Join-Path $lab "architecture/cidade/$filename"
}
$build = Join-Path ([IO.Path]::GetTempPath()) ('casa-azul-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $build | Out-Null
foreach ($level in 'proximo', 'medio', 'distante') {
    & $Blender -b --factory-startup --python-exit-code 1 --python (Join-Path $PSScriptRoot $entry) -- --perfil $level --glb (Join-Path $build "$level.glb") @profileArgs
    if ($LASTEXITCODE -ne 0) { throw "O Blender falhou ao gerar $level." }
}
$merge = Join-Path (Split-Path $lab -Parent) 'lab-remanso-asset/tools/unir_lods.mjs'
& node $merge $GltfModules (Join-Path $build 'proximo.glb') (Join-Path $build 'distante.glb') $Output (Join-Path $build 'medio.glb')
if ($LASTEXITCODE -ne 0) { throw "Os LODs não foram empacotados em $Output." }
