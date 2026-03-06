@echo off
echo 正在建立 Python 虛擬環境 (.venv)...
python -m venv .venv
if %errorlevel% neq 0 (
    echo 建立失敗，請確認 Python 已正確安裝並加入 PATH。
    pause
    exit /b 1
)
echo 虛擬環境建立成功！
echo 啟動虛擬環境中...
call .venv\Scripts\activate.bat
echo 完成！虛擬環境已啟動。
pause
