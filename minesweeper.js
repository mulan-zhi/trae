// 游戏配置
const DIFFICULTY = {
    beginner: { rows: 9, cols: 9, mines: 10 },
    intermediate: { rows: 16, cols: 16, mines: 40 },
    expert: { rows: 16, cols: 30, mines: 99 }
};

// 游戏状态
let gameBoard = [];
let rows = DIFFICULTY.beginner.rows;
let cols = DIFFICULTY.beginner.cols;
let mines = DIFFICULTY.beginner.mines;
let minesLeft = mines;
let revealedCount = 0;
let gameStarted = false;
let gameOver = false;
let win = false;
let timerInterval = null;
let seconds = 0;

// DOM元素
const gameBoardElement = document.getElementById('gameBoard');
const timerElement = document.getElementById('timer');
const minesLeftElement = document.getElementById('minesLeft');
const resetButton = document.getElementById('resetBtn');
const beginnerButton = document.getElementById('beginner');
const intermediateButton = document.getElementById('intermediate');
const expertButton = document.getElementById('expert');
const gameOverModal = document.getElementById('gameOverModal');
const gameOverMessage = document.getElementById('gameOverMessage');
const finalTimeElement = document.getElementById('finalTime');
const playAgainButton = document.getElementById('playAgainBtn');

// 初始化游戏
function initGame() {
    // 重置游戏状态
    gameBoard = [];
    minesLeft = mines;
    revealedCount = 0;
    gameStarted = false;
    gameOver = false;
    win = false;
    seconds = 0;
    
    // 更新显示
    timerElement.textContent = '0';
    minesLeftElement.textContent = minesLeft;
    resetButton.textContent = '😊';
    gameOverModal.style.display = 'none';
    
    // 停止计时器
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    // 创建游戏板
    gameBoardElement.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    gameBoardElement.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    gameBoardElement.innerHTML = '';
    
    // 初始化游戏数据
    for (let i = 0; i < rows; i++) {
        gameBoard[i] = [];
        for (let j = 0; j < cols; j++) {
            gameBoard[i][j] = {
                isMine: false,
                isRevealed: false,
                isFlagged: false,
                mineCount: 0
            };
            
            // 创建单元格元素
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = i;
            cell.dataset.col = j;
            
            // 添加事件监听
            cell.addEventListener('click', () => handleCellClick(i, j));
            cell.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                handleRightClick(i, j);
            });
            
            gameBoardElement.appendChild(cell);
        }
    }
}

// 放置地雷（确保第一次点击不是地雷）
function placeMines(firstRow, firstCol) {
    let minesPlaced = 0;
    const safeZone = [];
    
    // 计算安全区域（第一次点击的周围8个格子）
    for (let i = Math.max(0, firstRow - 1); i <= Math.min(rows - 1, firstRow + 1); i++) {
        for (let j = Math.max(0, firstCol - 1); j <= Math.min(cols - 1, firstCol + 1); j++) {
            safeZone.push(`${i},${j}`);
        }
    }
    
    // 随机放置地雷
    while (minesPlaced < mines) {
        const row = Math.floor(Math.random() * rows);
        const col = Math.floor(Math.random() * cols);
        
        // 确保不在安全区域内放置地雷
        if (!gameBoard[row][col].isMine && !safeZone.includes(`${row},${col}`)) {
            gameBoard[row][col].isMine = true;
            minesPlaced++;
        }
    }
    
    // 计算每个格子周围的地雷数量
    calculateMineCounts();
}

// 计算每个格子周围的地雷数量
function calculateMineCounts() {
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
            if (!gameBoard[i][j].isMine) {
                let count = 0;
                // 检查周围8个格子
                for (let x = Math.max(0, i - 1); x <= Math.min(rows - 1, i + 1); x++) {
                    for (let y = Math.max(0, j - 1); y <= Math.min(cols - 1, j + 1); y++) {
                        if (gameBoard[x][y].isMine) {
                            count++;
                        }
                    }
                }
                gameBoard[i][j].mineCount = count;
            }
        }
    }
}

// 开始游戏计时器
function startTimer() {
    if (!timerInterval) {
        timerInterval = setInterval(() => {
            seconds++;
            timerElement.textContent = seconds;
        }, 1000);
    }
}

// 处理单元格左键点击
function handleCellClick(row, col) {
    // 如果游戏已结束或格子已被标记，则不处理
    if (gameOver || gameBoard[row][col].isFlagged || gameBoard[row][col].isRevealed) {
        return;
    }
    
    // 如果是第一次点击，开始游戏并放置地雷
    if (!gameStarted) {
        gameStarted = true;
        placeMines(row, col);
        startTimer();
        resetButton.textContent = '🙂';
    }
    
    // 揭示格子
    revealCell(row, col);
    
    // 检查游戏是否胜利
    checkWinCondition();
}

// 处理单元格右键点击
function handleRightClick(row, col) {
    // 如果游戏已结束或格子已被揭示，则不处理
    if (gameOver || gameBoard[row][col].isRevealed) {
        return;
    }
    
    // 如果是第一次点击，开始游戏但不揭示
    if (!gameStarted) {
        gameStarted = true;
        placeMines(row, col);
        startTimer();
        resetButton.textContent = '🙂';
    }
    
    // 切换标记状态
    gameBoard[row][col].isFlagged = !gameBoard[row][col].isFlagged;
    
    // 更新地雷计数
    minesLeft += gameBoard[row][col].isFlagged ? -1 : 1;
    minesLeftElement.textContent = minesLeft;
    
    // 更新UI
    updateCellUI(row, col);
    
    // 检查游戏是否胜利
    checkWinCondition();
}

// 揭示单元格
function revealCell(row, col) {
    const cell = gameBoard[row][col];
    
    // 如果格子已被揭示或标记，则不处理
    if (cell.isRevealed || cell.isFlagged) {
        return;
    }
    
    // 揭示格子
    cell.isRevealed = true;
    revealedCount++;
    
    // 更新UI
    updateCellUI(row, col);
    
    // 如果是地雷，游戏结束
    if (cell.isMine) {
        gameOver = true;
        resetButton.textContent = '😵';
        clearInterval(timerInterval);
        revealAllMines();
        showGameOver(false);
        return;
    }
    
    // 如果是空白格子（周围没有地雷），自动揭示周围的格子
    if (cell.mineCount === 0) {
        for (let i = Math.max(0, row - 1); i <= Math.min(rows - 1, row + 1); i++) {
            for (let j = Math.max(0, col - 1); j <= Math.min(cols - 1, col + 1); j++) {
                if (i !== row || j !== col) {
                    revealCell(i, j);
                }
            }
        }
    }
}

// 更新单元格UI
function updateCellUI(row, col) {
    const cell = gameBoard[row][col];
    const cellElement = document.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
    
    // 重置类
    cellElement.className = 'cell';
    
    if (cell.isRevealed) {
        cellElement.classList.add('revealed');
        
        if (cell.isMine) {
            cellElement.classList.add('mine');
            if (gameOver) {
                cellElement.classList.add('exploded');
            }
        } else if (cell.mineCount > 0) {
            cellElement.classList.add(`number-${cell.mineCount}`);
            cellElement.textContent = cell.mineCount;
        }
    } else if (cell.isFlagged) {
        cellElement.classList.add('flagged');
        
        // 如果游戏结束，检查是否是错误标记
        if (gameOver && !cell.isMine) {
            cellElement.classList.add('wrong-flag');
        }
    }
}

// 揭示所有地雷
function revealAllMines() {
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
            if (gameBoard[i][j].isMine) {
                gameBoard[i][j].isRevealed = true;
                updateCellUI(i, j);
            } else if (gameBoard[i][j].isFlagged) {
                // 显示错误标记
                updateCellUI(i, j);
            }
        }
    }
}

// 检查游戏胜利条件
function checkWinCondition() {
    const totalCells = rows * cols;
    const nonMineCells = totalCells - mines;
    
    // 条件1: 所有非地雷格子都被揭示
    if (revealedCount === nonMineCells) {
        win = true;
        gameOver = true;
        resetButton.textContent = '😎';
        clearInterval(timerInterval);
        
        // 自动标记所有剩余地雷
        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                if (gameBoard[i][j].isMine && !gameBoard[i][j].isFlagged) {
                    gameBoard[i][j].isFlagged = true;
                    updateCellUI(i, j);
                }
            }
        }
        
        minesLeft = 0;
        minesLeftElement.textContent = minesLeft;
        showGameOver(true);
    }
    
    // 条件2: 所有地雷都被正确标记
    let correctFlags = 0;
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
            if (gameBoard[i][j].isMine && gameBoard[i][j].isFlagged) {
                correctFlags++;
            }
        }
    }
    
    if (correctFlags === mines && minesLeft === 0) {
        win = true;
        gameOver = true;
        resetButton.textContent = '😎';
        clearInterval(timerInterval);
        showGameOver(true);
    }
}

// 显示游戏结束弹窗
function showGameOver(isWin) {
    gameOverMessage.textContent = isWin ? '恭喜你赢了！' : '游戏结束！';
    gameOverMessage.className = isWin ? 'win' : 'lose';
    finalTimeElement.textContent = seconds;
    gameOverModal.style.display = 'flex';
}

// 设置难度
function setDifficulty(difficulty) {
    rows = DIFFICULTY[difficulty].rows;
    cols = DIFFICULTY[difficulty].cols;
    mines = DIFFICULTY[difficulty].mines;
    
    // 更新按钮状态
    beginnerButton.classList.remove('active');
    intermediateButton.classList.remove('active');
    expertButton.classList.remove('active');
    document.getElementById(difficulty).classList.add('active');
    
    // 重新初始化游戏
    initGame();
}

// 设置事件监听器
function setupEventListeners() {
    // 重置按钮
    resetButton.addEventListener('click', initGame);
    
    // 难度按钮
    beginnerButton.addEventListener('click', () => setDifficulty('beginner'));
    intermediateButton.addEventListener('click', () => setDifficulty('intermediate'));
    expertButton.addEventListener('click', () => setDifficulty('expert'));
    
    // 再玩一次按钮
    playAgainButton.addEventListener('click', () => {
        gameOverModal.style.display = 'none';
        initGame();
    });
    
    // 添加键盘快捷键
    document.addEventListener('keydown', (e) => {
        if (e.key === 'r' || e.key === 'R') {
            initGame();
        }
    });
}

// 初始化游戏
window.addEventListener('load', () => {
    setupEventListeners();
    initGame();
});