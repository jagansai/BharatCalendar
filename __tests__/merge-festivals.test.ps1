$ErrorActionPreference = 'Stop'
$fixture = Join-Path ([System.IO.Path]::GetTempPath()) "festival-merge-test-$([Guid]::NewGuid())"
$scripts = Join-Path $fixture 'scripts'
$assets = Join-Path $fixture 'assets'
New-Item -ItemType Directory -Path $scripts, $assets | Out-Null

try {
    foreach ($name in @('merge-festivals.ps1', 'import-festival-month.ps1', 'validate-festival-english.ps1')) {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot '..' 'scripts' $name) -Destination $scripts
    }
    $merge = Join-Path $scripts 'merge-festivals.ps1'
    $import = Join-Path $scripts 'import-festival-month.ps1'
    $output = Join-Path $assets 'festivals.json'
    $te2026 = Join-Path $assets 'te_festivals2026.json'
    $te2027 = Join-Path $assets 'te_festivals2027.json'
    $english = Join-Path $assets 'en_festivals2027.json'

    function Write-JsonFile([string]$Path, [object[]]$Entries) {
        [System.IO.File]::WriteAllText(
            $Path, (ConvertTo-Json -InputObject $Entries -Depth 10), [System.Text.UTF8Encoding]::new($false)
        )
    }
    function Invoke-Merge([string]$Token = 'te_festivals') {
        $result = & pwsh -NoProfile -File $merge -FestivalsToken $Token 2>&1 | Out-String
        return @{ ExitCode = $LASTEXITCODE; Output = $result }
    }
    function Assert-FailedMerge([string]$Message, [string]$Before) {
        $result = Invoke-Merge
        if ($result.ExitCode -eq 0 -or $result.Output -notmatch $Message) {
            throw "Expected merge failure matching '$Message': $($result.Output)"
        }
        if ((Get-FileHash -LiteralPath $output).Hash -ne $Before) { throw 'Failed merge changed the output' }
    }

    $one = @{ date = '25 December (2026-12-25)'; Thidi = 'Telugu tithi 1'; year = 'Telugu year'; festivals = @() }
    $two = @{
        date = '1 January (2027-01-01)'; Thidi = 'Telugu tithi 2'; year = 'Telugu year'
        festivals = @('Telugu festival')
        en = @{ Thidi = 'English tithi 2'; year = 'English year'; festivals = @('English festival') }
    }
    Write-JsonFile $te2026 @($one)
    Write-JsonFile $te2027 @($two)

    $result = Invoke-Merge
    if ($result.ExitCode -ne 0) { throw $result.Output }
    $merged = @(Get-Content -LiteralPath $output -Raw -Encoding UTF8 | ConvertFrom-Json)
    if ($merged.Count -ne 2 -or $null -ne $merged[0].PSObject.Properties['en'] -or
        $merged[1].en.festivals[0] -ne 'English festival' -or $merged[1].festivals[0] -ne 'Telugu festival') {
        throw 'Full bilingual merge produced incorrect data'
    }

    $result = Invoke-Merge 'te_festivals2027'
    if ($result.ExitCode -ne 0) { throw $result.Output }
    $selected = Get-Content -LiteralPath $output -Raw -Encoding UTF8 | ConvertFrom-Json -NoEnumerate
    if ($selected.Count -ne 1 -or $selected[0].en.Thidi -ne 'English tithi 2') {
        throw 'Year-filtered merge did not retain the embedded translation'
    }
    $before = (Get-FileHash -LiteralPath $output).Hash

    $two.en.festivals = @()
    Write-JsonFile $te2027 @($two)
    Assert-FailedMerge 'Festival counts do not match' $before
    $two.en.festivals = @('English festival')
    $two.en.Thidi = ''
    Write-JsonFile $te2027 @($two)
    Assert-FailedMerge 'Invalid English fields' $before
    $two.en.Thidi = 'English tithi 2'
    Write-JsonFile $te2027 @($two, $two)
    Assert-FailedMerge 'Duplicate Telugu date' $before
    Write-JsonFile $te2027 @($two)
    Write-JsonFile $english @()
    Assert-FailedMerge 'Standalone English festival files' $before
    Remove-Item -LiteralPath $english

    $month = Join-Path $fixture 'month.json'
    $entries = @(1..28 | ForEach-Object {
        @{
            date = "February (2027-02-$('{0:D2}' -f $_))"; Thidi = 'Telugu'; year = 'Year'; festivals = @()
            en = @{ Thidi = 'English'; year = 'Year'; festivals = @() }
        }
    })
    $entries[0].en.festivals = @('Unmatched')
    Write-JsonFile $month $entries
    $result = & pwsh -NoProfile -File $import -MonthFile $month -Year 2027 -Month 2 2>&1 | Out-String
    if ($LASTEXITCODE -eq 0 -or $result -notmatch 'Festival counts do not match') {
        throw "Import did not reject mismatched translations as expected: $result"
    }
    if (@(Get-Content -LiteralPath $te2027 -Raw -Encoding UTF8 | ConvertFrom-Json).Count -ne 1) {
        throw 'Failed import changed the year file'
    }
    $entries[0].en.festivals = @()
    Write-JsonFile $month $entries
    $result = & pwsh -NoProfile -File $import -MonthFile $month -Year 2027 -Month 2 2>&1 | Out-String
    if ($LASTEXITCODE -ne 0) { throw $result }
    $imported = @(Get-Content -LiteralPath $te2027 -Raw -Encoding UTF8 | ConvertFrom-Json)
    if ($imported.Count -ne 29 -or $imported[1].en.Thidi -ne 'English') {
        throw 'Import did not retain embedded translations'
    }
    Write-Host 'Bilingual merge and import tests passed.'
} finally {
    Remove-Item -LiteralPath $fixture -Recurse -Force
}
