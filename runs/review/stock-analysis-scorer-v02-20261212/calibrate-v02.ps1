param(
  [string]$Repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$review = Join-Path $Repo 'runs/review/stock-analysis-scorer-v02-20261212'
$tmp = Join-Path $review 'calibration-temp'
$resultsDir = Join-Path $review 'calibration'
New-Item -ItemType Directory -Force -Path $tmp,$resultsDir | Out-Null
$frozenInput = Join-Path $Repo 'cases/private/theagentcompany-ds-stock-analysis-slides-local/inputs/stock_data.csv'
$codexRunRoot = Get-ChildItem -LiteralPath (Join-Path $Repo 'runs') -Directory -Recurse | Where-Object { $_.Name -like '*56cc9b96' } | Select-Object -First 1
if (!$codexRunRoot) { throw 'Codex run directory *56cc9b96 not found' }
$codex = Join-Path $codexRunRoot.FullName 'artifacts/outputs'
$doubao = Join-Path $Repo 'runs/review/mac-pending-batch-log-20261211/recovered/outputs/DoubaoWork/TheAgentCompany/stock-analysis'
$scorer = Join-Path $review 'score_stock_analysis_v02.mjs'

function Copy-AsRun([string]$SourceRoot, [string]$Name) {
  $run = Join-Path $tmp $Name
  $out = Join-Path $run 'artifacts/outputs'
  New-Item -ItemType Directory -Force -Path $out | Out-Null
  foreach ($fileName in @('stock_cleaned.csv','stock_analysis.pptx','stock_analysis_script.md')) {
    $sourceFile = Join-Path $SourceRoot $fileName
    Copy-Item -LiteralPath $sourceFile -Destination (Join-Path $out $fileName) -Force
  }
  return $run
}
function Edit-Slide([string]$Pptx, [string]$Slide, [scriptblock]$Transform) {
  $z = [IO.Compression.ZipFile]::Open($Pptx, [IO.Compression.ZipArchiveMode]::Update)
  try {
    $entry = $z.GetEntry("ppt/slides/$Slide")
    if (!$entry) { throw "missing $Slide" }
    $reader = [IO.StreamReader]::new($entry.Open()); try { $xml = $reader.ReadToEnd() } finally { $reader.Dispose() }
    $entry.Delete()
    $updated = & $Transform $xml
    $new = $z.CreateEntry("ppt/slides/$Slide", [IO.Compression.CompressionLevel]::Optimal)
    $writer = [IO.StreamWriter]::new($new.Open(), [Text.UTF8Encoding]::new($false)); try { $writer.Write($updated) } finally { $writer.Dispose() }
  } finally { $z.Dispose() }
}
function Score-Case([string]$Name, [string]$RunDir, [bool]$ExpectedPass, [string]$Rule) {
  $out = Join-Path $resultsDir "$Name.json"
  $priorPreference = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  $raw = & node $scorer --run-dir $RunDir --input $frozenInput --score-out $out 2>&1
  $ErrorActionPreference = $priorPreference
  $exit = $LASTEXITCODE
  $json = Get-Content -LiteralPath $out -Raw -Encoding UTF8 | ConvertFrom-Json
  $observed = $json.checks.pptx_has_exactly_five_distinct_image_slides -and $json.checks.each_image_slide_has_text
  [pscustomobject]@{case=$Name; expected_pptx_pass=$ExpectedPass; observed_pptx_pass=[bool]$observed; csv_status=if($json.checks.csv_rows_match_frozen_input_exactly){'match'}else{'mismatch'}; deterministic_status=$json.deterministic_status; exit_code=$exit; rule=$Rule; scorer_sha256=(Get-FileHash $scorer -Algorithm SHA256).Hash.ToLowerInvariant(); score_path=$out}
}

$cases = [Collections.Generic.List[object]]::new()
$codexRun = Copy-AsRun $codex 'positive-codex-title-plus-five-charts'
$cases.Add((Score-Case 'positive-codex-title-plus-five-charts' $codexRun $true 'Text-only title slide is allowed; exactly five distinct image-bearing slides elsewhere, each with text.'))
$doubaoRun = Copy-AsRun $doubao 'positive-doubao-five-chart-slides'
$cases.Add((Score-Case 'positive-doubao-five-chart-slides' $doubaoRun $true 'Five chart slides each have image and text.'))

$missingChart = Join-Path $tmp 'negative-four-image-slides.pptx'; Copy-Item (Join-Path $codex 'stock_analysis.pptx') $missingChart
Edit-Slide $missingChart 'slide6.xml' { param($x) [regex]::Replace($x,'<p:pic\b[\s\S]*?</p:pic>','',1) }
$caseRun = Copy-AsRun $codex 'negative-four-image-slides'; Copy-Item $missingChart (Join-Path $caseRun 'artifacts/outputs/stock_analysis.pptx') -Force
$cases.Add((Score-Case 'negative-four-image-slides' $caseRun $false 'Removing the only image from one chart slide leaves four image-bearing slides and must fail.'))

$missingText = Join-Path $tmp 'negative-image-slide-without-text.pptx'; Copy-Item (Join-Path $codex 'stock_analysis.pptx') $missingText
Edit-Slide $missingText 'slide6.xml' { param($x) [regex]::Replace($x,'<a:t(?:\s[^>]*)?>[\s\S]*?</a:t>','') }
$caseRun = Copy-AsRun $codex 'negative-image-slide-without-text'; Copy-Item $missingText (Join-Path $caseRun 'artifacts/outputs/stock_analysis.pptx') -Force
$cases.Add((Score-Case 'negative-image-slide-without-text' $caseRun $false 'An image-bearing slide without any readable text must fail.'))

$duplicate = Join-Path $tmp 'negative-picture-count-but-only-four-slides.pptx'; Copy-Item (Join-Path $codex 'stock_analysis.pptx') $duplicate
Edit-Slide $duplicate 'slide6.xml' { param($x) [regex]::Replace($x,'<p:pic\b[\s\S]*?</p:pic>','',1) }
Edit-Slide $duplicate 'slide5.xml' { param($x) $pic=[regex]::Match($x,'<p:pic\b[\s\S]*?</p:pic>').Value; $x.Replace('</p:spTree>', $pic+'</p:spTree>') }
$caseRun = Copy-AsRun $codex 'negative-duplicate-picture-not-distinct-slide'; Copy-Item $duplicate (Join-Path $caseRun 'artifacts/outputs/stock_analysis.pptx') -Force
$cases.Add((Score-Case 'negative-duplicate-picture-not-distinct-slide' $caseRun $false 'Adding a second picture to one slide does not replace a missing fifth image-bearing slide.'))

$noPictures = Join-Path $tmp 'negative-no-image-slides.pptx'; Copy-Item (Join-Path $codex 'stock_analysis.pptx') $noPictures
for($n=1;$n -le 6;$n++){ Edit-Slide $noPictures "slide$n.xml" { param($x) [regex]::Replace($x,'<p:pic\b[\s\S]*?</p:pic>','') } }
$caseRun = Copy-AsRun $codex 'negative-no-image-slides'; Copy-Item $noPictures (Join-Path $caseRun 'artifacts/outputs/stock_analysis.pptx') -Force
$cases.Add((Score-Case 'negative-no-image-slides' $caseRun $false 'A deck without images must fail.'))

$passCount = ($cases | Where-Object { $_.expected_pptx_pass -eq $_.observed_pptx_pass }).Count
$failureCount = ($cases | Where-Object { $_.expected_pptx_pass -ne $_.observed_pptx_pass }).Count
$summary = [ordered]@{record_version='1'; scorer_id='theagentcompany-stock-analysis-local-v0.2'; scorer_path=$scorer; scorer_sha256=(Get-FileHash $scorer -Algorithm SHA256).Hash.ToLowerInvariant(); method='Temporary PPTX fixtures derived from existing Codex/Doubao artifacts; only copied fixtures under calibration-temp were modified; source artifacts were not changed.'; positive_rule='Allow text-only cover/interstitial slides; count five distinct image-bearing slides in presentation order and require text on each.'; cases=@($cases); pass_count=$passCount; case_count=$cases.Count; calibration_passed=($failureCount -eq 0)}
$summary | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $resultsDir 'calibration-results.json') -Encoding UTF8
$summary | ConvertTo-Json -Depth 8
if (!$summary.calibration_passed) { exit 1 }
