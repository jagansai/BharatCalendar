param(
    [ValidatePattern('^te_festivals(\d{4})?$')]
    [string]$FestivalsToken = 'te_festivals'
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot 'validate-festival-english.ps1')

$assetsDir = Join-Path $PSScriptRoot ".." "assets"
$outputFile = Join-Path $assetsDir "festivals.json"

function Get-IsoDate {
    param([object]$Entry, [string]$Source)
    if ($Entry.date -isnot [string]) { throw "Missing date in $Source" }
    $match = [regex]::Match($Entry.date, '\((\d{4}-\d{2}-\d{2})\)')
    $date = [DateTime]::MinValue
    if (-not $match.Success -or -not [DateTime]::TryParseExact(
        $match.Groups[1].Value, 'yyyy-MM-dd', [System.Globalization.CultureInfo]::InvariantCulture,
        [System.Globalization.DateTimeStyles]::None, [ref]$date
    )) { throw "Invalid date in $Source : $($Entry.date)" }
    return $match.Groups[1].Value
}

$files = @(Get-ChildItem -LiteralPath $assetsDir -File | Where-Object {
    $_.Name -match '^te_festivals\d{4}\.json$'
} | Sort-Object Name)
$selectedFiles = @($files | Where-Object { $_.BaseName.StartsWith($FestivalsToken) })
if ($selectedFiles.Count -eq 0) { throw "No Telugu festival files found for $FestivalsToken" }

$englishFiles = @(Get-ChildItem -LiteralPath $assetsDir -File | Where-Object {
    $_.Name -match '^en_festivals\d{4}\.json$'
})
if ($englishFiles.Count -gt 0) {
    throw "Standalone English festival files are no longer supported. Move their translations into the matching Telugu records: $($englishFiles.Name -join ', ')"
}

$allByDate = @{}
$selectedDates = [System.Collections.Generic.HashSet[string]]::new()
foreach ($file in $files) {
    $entries = Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8 | ConvertFrom-Json -NoEnumerate
    if ($entries -isnot [array]) { throw "Expected a JSON array in $($file.FullName)" }
    Write-Host "Loaded $($entries.Count) entries from $($file.Name)"
    foreach ($entry in $entries) {
        $iso = Get-IsoDate $entry $file.Name
        if ($allByDate.ContainsKey($iso)) { throw "Duplicate Telugu date: $iso" }
        Assert-FestivalEnglish -Entry $entry -Source $file.Name
        $allByDate[$iso] = $entry
        if ($file.BaseName.StartsWith($FestivalsToken)) { [void]$selectedDates.Add($iso) }
    }
}

$allFestivals = @($selectedDates | Sort-Object | ForEach-Object { $allByDate[$_] })
$json = ConvertTo-Json -InputObject $allFestivals -Depth 10
[System.IO.File]::WriteAllText($outputFile, $json, [System.Text.UTF8Encoding]::new($false))

Write-Host "Wrote $($allFestivals.Count) records to $outputFile" -ForegroundColor Green
