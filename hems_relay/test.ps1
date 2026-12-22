$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
try {
Get-ChildItem -Filter '*.test.mjs' | ForEach-Object {
  node $_.FullName
  if ($LASTEXITCODE) { throw "Unit test failed: $($_.Name)" }
}
docker build -t local/hems-relay:0.1.1 .
if ($LASTEXITCODE) {throw "Build failed"}
docker run --rm --network none --cap-add NET_ADMIN -v "${PWD}/test.mjs:/app/test.mjs:ro" -e TEST_IP=192.168.240.2 local/hems-relay:0.1.1 sh -c 'ip addr add 192.168.240.2/24 dev lo && ip addr add 192.168.240.3/32 dev lo && ip route replace local 192.168.240.3/32 dev lo src 192.168.240.2 table local && ip route add 224.0.0.0/4 dev lo && ip addr add 192.168.240.4/32 dev lo && ip route replace local 192.168.240.4/32 dev lo src 192.168.240.2 table local && node test.mjs'
if ($LASTEXITCODE) {throw "Test failed"}
} finally { Pop-Location }
