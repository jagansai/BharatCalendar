function Assert-FestivalEnglish {
    param([object]$Entry, [string]$Source)

    if ($null -eq $Entry.PSObject.Properties['en']) { return }
    $english = $Entry.en
    if ($null -eq $english -or $english -isnot [PSCustomObject] -or
        $english.Thidi -isnot [string] -or [string]::IsNullOrWhiteSpace($english.Thidi) -or
        $english.year -isnot [string] -or [string]::IsNullOrWhiteSpace($english.year) -or
        $english.festivals -isnot [array]) {
        throw "Invalid English fields in $Source : $($Entry.date)"
    }
    foreach ($festival in $english.festivals) {
        if ($festival -isnot [string] -or [string]::IsNullOrWhiteSpace($festival)) {
            throw "Invalid English festival in $Source : $($Entry.date)"
        }
    }
    if ($Entry.festivals -isnot [array] -or $english.festivals.Count -ne $Entry.festivals.Count) {
        throw "Festival counts do not match in $Source : $($Entry.date)"
    }
}
