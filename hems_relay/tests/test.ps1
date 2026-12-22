$ErrorActionPreference = 'Stop'
$appDir = Split-Path -Parent $PSScriptRoot
$image = 'local/hems-relay:test'
docker build -t $image $appDir
if ($LASTEXITCODE) { throw 'Build failed' }

$mount = "type=bind,source=$PSScriptRoot,target=/app/tests,readonly"
docker run --rm --network none --mount $mount $image sh -ec 'for file in tests/*.test.mjs; do node "$file"; done'
if ($LASTEXITCODE) { throw 'Unit tests failed' }

# Only the isolated loopback test needs NET_ADMIN.
$setup = @"
ip addr add 192.168.240.2/24 dev lo
ip addr add 192.168.240.3/32 dev lo
ip route replace local 192.168.240.3/32 dev lo src 192.168.240.2 table local
ip route add 224.0.0.0/4 dev lo
ip addr add 192.168.240.4/32 dev lo
ip route replace local 192.168.240.4/32 dev lo src 192.168.240.2 table local
node tests/test.mjs
"@
docker run --rm --network none --cap-add NET_ADMIN --mount $mount -e TEST_IP=192.168.240.2 $image sh -ec ($setup.Replace("`r", ""))
if ($LASTEXITCODE) { throw 'Discovery integration test failed' }
