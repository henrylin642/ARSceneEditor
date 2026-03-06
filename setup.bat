@echo off
echo 正在安裝 Node.js 依賴套件...
cd /d "%~dp0"
npm install
if %errorlevel% neq 0 (
    echo 安裝失敗，請確認 Node.js 已正確安裝並加入 PATH。
    pause
    exit /b 1
)
echo 安裝完成！
echo 啟動開發伺服器中...
npm run dev
pause
