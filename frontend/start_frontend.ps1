# 前端启动脚本
Write-Host "=" * 60 -ForegroundColor Cyan
Write-Host "Lucky DoneHub - 前端服务启动" -ForegroundColor Yellow
Write-Host "=" * 60 -ForegroundColor Cyan

# 切换到前端目录
Set-Location -Path "C:\Users\shzbabao\Desktop\lucky-donehub\frontend"
Write-Host "`n[1/2] 当前目录: $(Get-Location)" -ForegroundColor Green

# 检查依赖
Write-Host "`n[2/2] 启动前端服务..." -ForegroundColor Green
Write-Host "=" * 60 -ForegroundColor Cyan
Write-Host "🌐 前端地址: http://localhost:3000" -ForegroundColor Yellow
Write-Host "🎰 彩票入口: http://localhost:3000/lucky-code/bet" -ForegroundColor Yellow
Write-Host ""
Write-Host "✨ 在 Dashboard 找到金色的【🎰 幸运密码】按钮！" -ForegroundColor Green
Write-Host ""
Write-Host "按 Ctrl+C 停止服务" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan
Write-Host ""

npm run dev
