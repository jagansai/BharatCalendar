$ErrorActionPreference = 'Stop'
$fixture = Join-Path ([System.IO.Path]::GetTempPath()) "festival-merge-test-$([Guid]::NewGuid())"
$scripts = Join-Path $fixture 'scripts'
$assets = Join-Path $fixture 'assets'
New-Item -ItemType Directory -Path $scripts, $assets | Out-Null

try {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot '..' 'scripts' 'merge-festivals.ps1') -Destination $scripts
    $merge = Join-Path $scripts 'merge-festivals.ps1'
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

    $one = @{ date = '25 December (2026-12-25)'; Thidi = 'Telugu tithi 1'; year = 'Telugu year'; festivals = @() }
    $two = @{ date = '1 January (2027-01-01)'; Thidi = 'Telugu tithi 2'; year = 'Telugu year'; festivals = @('Telugu festival') }
    $first = @{ date = '25 December (2026-12-25)'; Thidi = 'English tithi 1'; year = 'English year'; festivals = @() }
    $second = @{ date = '1 January (2027-01-01)'; Thidi = 'English tithi 2'; year = 'English year'; festivals = @('English festival') }
    Write-JsonFile $te2026 @($one)
    Write-JsonFile $te2027 @($two)
    Write-JsonFile $english @($first, $second)

    $result = Invoke-Merge
    if ($result.ExitCode -ne 0) { throw $result.Output }
    $merged = Get-Content -LiteralPath $output -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($merged.Count -ne 2 -or $merged[0].en.Thidi -ne 'English tithi 1' -or
        $merged[1].en.festivals[0] -ne 'English festival' -or $merged[1].festivals[0] -ne 'Telugu festival') {
        throw 'Full bilingual merge produced incorrect data'
    }

    $result = Invoke-Merge 'te_festivals2027'
    if ($result.ExitCode -ne 0) { throw $result.Output }
    $selected = Get-Content -LiteralPath $output -Raw -Encoding UTF8 | ConvertFrom-Json -NoEnumerate
    if ($selected.Count -ne 1 -or $selected[0].en.Thidi -ne 'English tithi 2') {
        throw 'Year-filtered merge did not retain the matching translation'
    }
    $before = (Get-FileHash -LiteralPath $output).Hash

    Write-JsonFile $english @($first, $first)
    $result = Invoke-Merge
    if ($result.ExitCode -eq 0 -or $result.Output -notmatch 'Duplicate English date') {
        throw 'Duplicate English dates were not rejected'
    }
    if ((Get-FileHash -LiteralPath $output).Hash -ne $before) { throw 'Failed merge changed the output' }

    $orphan = @{ date = '2 January (2027-01-02)'; Thidi = 'English'; year = 'English year'; festivals = @() }
    Write-JsonFile $english @($orphan)
    $result = Invoke-Merge
    if ($result.ExitCode -eq 0 -or $result.Output -notmatch 'has no Telugu record') {
        throw 'An unmatched English date was not rejected'
    }
    if ((Get-FileHash -LiteralPath $output).Hash -ne $before) { throw 'Failed merge changed the output' }
    Write-Host 'Bilingual merge tests passed.'
} finally {
    Remove-Item -LiteralPath $fixture -Recurse -Force
}
