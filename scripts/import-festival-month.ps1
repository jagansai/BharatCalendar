param(
    [Parameter(Mandatory)]
    [string]$MonthFile,
    [Parameter(Mandatory)]
    [ValidateRange(1, 9999)]
    [int]$Year,
    [Parameter(Mandatory)]
    [ValidateRange(1, 12)]
    [int]$Month
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'validate-festival-english.ps1')
$yearFile = Join-Path $PSScriptRoot ".." "assets" "te_festivals$Year.json"
$monthEntries = Get-Content -LiteralPath $MonthFile -Raw -Encoding UTF8 | ConvertFrom-Json -NoEnumerate
if ($monthEntries -isnot [array]) {
    throw "Expected a JSON array in $MonthFile"
}

$daysInMonth = [DateTime]::DaysInMonth($Year, $Month)
if ($monthEntries.Count -ne $daysInMonth) {
    throw "Expected $daysInMonth entries for $Year-$('{0:D2}' -f $Month), found $($monthEntries.Count)"
}

$dates = [System.Collections.Generic.HashSet[string]]::new()
foreach ($entry in $monthEntries) {
    if ($null -eq $entry -or $entry.date -isnot [string] -or
        $entry.Thidi -isnot [string] -or [string]::IsNullOrWhiteSpace($entry.Thidi) -or
        $entry.year -isnot [string] -or [string]::IsNullOrWhiteSpace($entry.year) -or
        $entry.festivals -isnot [array]) {
        throw "Each entry must contain date, Thidi, year and a festivals array."
    }
    foreach ($festival in $entry.festivals) {
        if ($festival -isnot [string] -or [string]::IsNullOrWhiteSpace($festival)) {
            throw "Each festival must be a non-empty string."
        }
    }
    Assert-FestivalEnglish -Entry $entry -Source $MonthFile
    $match = [regex]::Match($entry.date, '\((\d{4}-\d{2}-\d{2})\)')
    $date = [DateTime]::MinValue
    if (-not $match.Success -or -not [DateTime]::TryParseExact(
        $match.Groups[1].Value, 'yyyy-MM-dd', [System.Globalization.CultureInfo]::InvariantCulture,
        [System.Globalization.DateTimeStyles]::None, [ref]$date
    ) -or $date.Year -ne $Year -or $date.Month -ne $Month) {
        throw "Invalid or out-of-month date: $($entry.date)"
    }
    if (-not $dates.Add($match.Groups[1].Value)) {
        throw "Duplicate date in month file: $($match.Groups[1].Value)"
    }
}

$existing = @()
if (Test-Path -LiteralPath $yearFile) {
    $existing = Get-Content -LiteralPath $yearFile -Raw -Encoding UTF8 | ConvertFrom-Json -NoEnumerate
    if ($existing -isnot [array]) {
        throw "Expected a JSON array in $yearFile"
    }
}
foreach ($entry in $existing) {
    $match = [regex]::Match([string]$entry.date, '\((\d{4}-\d{2}-\d{2})\)')
    if (-not $match.Success) {
        throw "Existing entry has no ISO date: $($entry.date)"
    }
    if ($dates.Contains($match.Groups[1].Value)) {
        throw "Date already exists in $yearFile : $($match.Groups[1].Value). Review the overlap manually."
    }
}

$combined = @($existing) + @($monthEntries) | Sort-Object {
    [regex]::Match($_.date, '\((\d{4}-\d{2}-\d{2})\)').Groups[1].Value
}
$json = ConvertTo-Json -InputObject @($combined) -Depth 10
[System.IO.File]::WriteAllText($yearFile, $json, [System.Text.UTF8Encoding]::new($false))
Write-Host "Added $($monthEntries.Count) entries to $yearFile. Run merge-festivals.ps1 to update festivals.json."
