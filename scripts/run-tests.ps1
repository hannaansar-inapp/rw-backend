$env:DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:5434/cap3_verify"

# Run tests with Jest JSON output to IRIS report directory
$destDir = $env:IRIS_TEST_REPORT_DIR
if ($destDir -and $destDir.Trim() -ne "") {
    $destPath = Join-Path $destDir "report.json"
    npx jest --ci --json --outputFile=$destPath
} else {
    # Fallback: output to local file
    npx jest --ci --json --outputFile=report.json
}
$exitCode = $LASTEXITCODE

# Clean up local report if created
if (Test-Path "report.json") {
    Remove-Item "report.json" -Force
}

exit $exitCode
