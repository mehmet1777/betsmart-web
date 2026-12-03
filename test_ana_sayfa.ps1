Write-Host "Waiting 90 seconds for Vercel deployment..." -ForegroundColor Cyan
Start-Sleep -Seconds 90

Write-Host ""
Write-Host "Testing Matches API..." -ForegroundColor Yellow
$response = Invoke-WebRequest -Uri "https://betsmart-web-snowy.vercel.app/api/matches" -Headers @{"Cache-Control"="no-cache"} -UseBasicParsing
$json = $response.Content | ConvertFrom-Json

Write-Host ""
Write-Host "API Response:" -ForegroundColor Green
Write-Host "  Success: $($json.success)"
Write-Host "  Count: $($json.count)"
Write-Host "  Matches: $($json.matches.Count)"

if ($json.count -gt 0) {
    Write-Host ""
    Write-Host "SUCCESS! Maclar geldi!" -ForegroundColor Green
    Write-Host "Ilk 3 mac:" -ForegroundColor Cyan
    for ($i = 0; $i -lt [Math]::Min(3, $json.matches.Count); $i++) {
        $m = $json.matches[$i]
        Write-Host "  $($i+1). $($m.home.name) vs $($m.away.name) - $($m.time)"
    }
} else {
    Write-Host ""
    Write-Host "HALA 0 MAC!" -ForegroundColor Red
    if ($json.message) {
        Write-Host "Message: $($json.message)" -ForegroundColor Yellow
    }
    if ($json.error) {
        Write-Host "Error: $($json.error)" -ForegroundColor Red
    }
}
