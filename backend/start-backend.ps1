Push-Location -LiteralPath $PSScriptRoot
try {
    & mvn spring-boot:run
    $code = $LASTEXITCODE
} finally {
    Pop-Location
}
exit $code
