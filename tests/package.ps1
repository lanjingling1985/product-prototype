$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot)
$version=(Get-Content -LiteralPath 'product-prototype/version.json' -Raw | ConvertFrom-Json).version
$dest="../product-prototype-V$version-review.zip"
if(Test-Path -LiteralPath $dest){throw 'Review archive already exists'}
node product-prototype/scripts/workspace.cjs integrity
if($LASTEXITCODE -ne 0){throw 'Skill integrity failed'}
$skillFiles=@(Get-ChildItem -LiteralPath product-prototype -File -Recurse)
function Test-PrototypePackage([string]$zip,[array]$expected){
  $archive=[System.IO.Compression.ZipFile]::OpenRead((Resolve-Path $zip))
  try{
    foreach($file in $expected){
      $relative=[System.IO.Path]::GetRelativePath($PWD.Path,$file.FullName).Replace('\','/')
      $entry=$archive.GetEntry($relative)
      if(!$entry){throw "Missing $relative"}
      $stream=$entry.Open()
      try{
        if([Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($stream)) -ne (Get-FileHash -LiteralPath $file.FullName).Hash){throw $relative}
      }finally{$stream.Dispose()}
    }
    Write-Output "$zip verified $($expected.Count)"
  }finally{$archive.Dispose()}
}
Compress-Archive -LiteralPath 'product-prototype' -DestinationPath 'product-prototype.zip' -Force
Test-PrototypePackage 'product-prototype.zip' $skillFiles
$extras=@('install.ps1','install.sh','README.md','CHANGELOG.md','确认说明.md')
Compress-Archive -LiteralPath (@('product-prototype')+$extras) -DestinationPath 'desktop.zip' -Force
Test-PrototypePackage 'desktop.zip' ($skillFiles+@(Get-Item -LiteralPath $extras))
$items=@('desktop.zip','product-prototype.zip','install.ps1','install.sh')
Get-FileHash -Algorithm SHA256 -LiteralPath $items | ForEach-Object { $_.Hash.ToLower()+'  '+(Split-Path $_.Path -Leaf) } | Set-Content -Encoding ascii -LiteralPath checksums.txt
$files=@(Get-ChildItem -File -Recurse)
Compress-Archive -Path '.\*' -DestinationPath $dest
Test-PrototypePackage $dest $files
Get-FileHash -LiteralPath $dest | Format-List
