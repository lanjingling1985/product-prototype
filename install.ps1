param(
  [ValidateSet("auto","codex","claude","both")][string]$Platform="auto",
  [string]$Base=$HOME,
  [switch]$Upgrade
)
$ErrorActionPreference='Stop'
$src=Join-Path $PSScriptRoot 'product-prototype'
foreach($item in 'SKILL.md','version.json','scripts/build.cjs','assets/reviewer.html','references/handoff.md'){
  if(!(Test-Path -LiteralPath (Join-Path $src $item))){ throw "Missing $item. Extract the release first." }
}
$version=(Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $src 'version.json') | ConvertFrom-Json).version
$manifest=Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $src 'manifest.json') | ConvertFrom-Json
foreach($entry in $manifest.PSObject.Properties){
  $file=Join-Path $src $entry.Name
  if(!(Test-Path -LiteralPath $file -PathType Leaf) -or ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $entry.Value)){ throw "Package incomplete or changed: $($entry.Name)" }
}
$platforms=@('codex','claude')
if($Platform -eq 'auto'){
  $platforms=@($platforms | Where-Object { (Test-Path -LiteralPath (Join-Path $Base ".$_")) -or (Get-Command $_ -ErrorAction SilentlyContinue) })
  if($platforms.Count -ne 1){ throw 'Choose -Platform codex, claude or both.' }
} elseif($Platform -ne 'both'){ $platforms=@($Platform) }
foreach($p in $platforms){
  $root=Join-Path $Base ".$p"
  $dest=Join-Path $root 'skills/product-prototype'
  $backup=$null
  if(Test-Path -LiteralPath $dest){
    $old=Join-Path $dest 'version.json'
    $from=if(Test-Path -LiteralPath $old){(Get-Content -Raw -LiteralPath $old | ConvertFrom-Json).version}else{'legacy'}
    Write-Output "$p $from -> $version"
    if(!$Upgrade){ throw 'Existing skill. Review local changes and add -Upgrade to back it up before replacement.' }
    $backup=Join-Path $root ('prototype-backups/'+[guid]::NewGuid().ToString())
    New-Item -ItemType Directory -Force -Path (Split-Path $backup) | Out-Null
    Move-Item -LiteralPath $dest -Destination $backup
    Write-Output "Backup $backup"
  }
  New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
  try { Copy-Item -LiteralPath $src -Destination $dest -Recurse }
  catch {
    if($backup){
      if(Test-Path -LiteralPath $dest){ Move-Item -LiteralPath $dest -Destination "$backup.partial" }
      Move-Item -LiteralPath $backup -Destination $dest
    }
    throw
  }
  Write-Output "Installed $version $dest"
}
