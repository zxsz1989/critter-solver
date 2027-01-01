$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    if (-not (Test-Path -LiteralPath 'node_modules/socket.io-client/package.json')) {
        Write-Host '首次运行需要 Node.js 22+ 和 Socket.IO 客户端。请先在项目目录运行 npm.cmd ci --ignore-scripts'
        return
    }
    if (-not $env:TT2_APP_TOKEN) {
        $secret = Read-Host '请在本机粘贴 Game Hive 应用令牌（不是玩家令牌）' -AsSecureString
        if (-not $secret.Length) { return }
        $env:TT2_APP_TOKEN = [System.Net.NetworkCredential]::new('', $secret).Password
        $temporary = $true
    }
    node tools/local-api.cjs
} finally {
    if ($temporary) { $env:TT2_APP_TOKEN = $null; $secret.Dispose() }
    Pop-Location
}
