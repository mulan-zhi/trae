@echo off

cls

echo 编译扫雷游戏...
g++ minesweeper.cpp -o minesweeper.exe

if %errorlevel% neq 0 (
    echo 编译失败！请确保已安装g++编译器。
    pause
    exit /b 1
)

echo 编译成功！正在启动游戏...
echo.
echo 请按任意键开始游戏...
pause > nul

start minesweeper.exe

echo 游戏已启动！