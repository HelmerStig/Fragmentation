param(
	[ValidateSet("all", "characters", "animations", "stages")]
	[string]$Category = "all",
	[string]$BlenderPath = "blender",
	[switch]$Force
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$SrcRoot = Join-Path $RepoRoot "assets_src"
$DstRoot = Join-Path $RepoRoot "game\assets"
$PyScript = Join-Path $PSScriptRoot "export-blend-to-glb.py"

if (-not (Get-Command $BlenderPath -ErrorAction SilentlyContinue)) {
	Write-Error "Blender non trovato ('$BlenderPath'). Aggiungilo al PATH o passa -BlenderPath 'C:\Program Files\Blender Foundation\Blender 4.x\blender.exe'."
	exit 1
}

$Categories = if ($Category -eq "all") { @("characters", "animations", "stages") } else { @($Category) }
$exported = 0
$skipped = 0

foreach ($cat in $Categories) {
	$srcDir = Join-Path $SrcRoot $cat
	$dstDir = Join-Path $DstRoot $cat
	if (-not (Test-Path $srcDir)) { continue }
	New-Item -ItemType Directory -Force -Path $dstDir | Out-Null

	$blends = Get-ChildItem -Path $srcDir -Filter "*.blend" -File
	foreach ($b in $blends) {
		$outGlb = Join-Path $dstDir ([System.IO.Path]::ChangeExtension($b.Name, ".glb"))
		if (-not $Force -and (Test-Path $outGlb) -and (Get-Item $outGlb).LastWriteTimeUtc -ge $b.LastWriteTimeUtc) {
			$skipped++
			continue
		}
		Write-Host "==> [$cat] $($b.Name) -> $outGlb" -ForegroundColor Cyan
		& $BlenderPath --background $b.FullName --python $PyScript -- $outGlb
		if ($LASTEXITCODE -ne 0) {
			Write-Error "Export fallito per $($b.FullName) (exit $LASTEXITCODE)"
			exit $LASTEXITCODE
		}
		$exported++
	}
}

Write-Host "Pipeline Blender -> Godot completata! Esportati: $exported | Invariati: $skipped" -ForegroundColor Green
