// 游戏常量
const GRID_SIZE = 20; // 网格大小
const CELL_SIZE = 20; // 每个格子的大小
const INITIAL_SPEED = 150; // 初始速度（毫秒）

// 游戏状态
let snake = [];
let food = {};
let direction = 'right';
let nextDirection = 'right';
let gameSpeed = INITIAL_SPEED;
let score = 0;
let gameInterval = null;
let isGameOver = false;
let isPaused = false;

// DOM元素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const restartBtn = document.getElementById('restartBtn');

// 初始化游戏
function initGame() {
    // 设置蛇的初始位置
    snake = [
        { x: 5, y: 10 },
        { x: 4, y: 10 },
        { x: 3, y: 10 }
    ];
    
    direction = 'right';
    nextDirection = 'right';
    score = 0;
    isGameOver = false;
    isPaused = false;
    gameSpeed = INITIAL_SPEED;
    
    updateScore();
    generateFood();
    draw();
}

// 生成食物
function generateFood() {
    // 确保食物不会出现在蛇身上
    let newFood;
    do {
        newFood = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };
    } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    
    food = newFood;
}

// 更新游戏状态
function update() {
    if (isPaused || isGameOver) return;
    
    // 更新方向
    direction = nextDirection;
    
    // 获取蛇头位置
    const head = { ...snake[0] };
    
    // 根据方向移动蛇头
    switch (direction) {
        case 'up':
            head.y--;
            break;
        case 'down':
            head.y++;
            break;
        case 'left':
            head.x--;
            break;
        case 'right':
            head.x++;
            break;
    }
    
    // 检查是否撞到墙壁
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        gameOver();
        return;
    }
    
    // 检查是否撞到自己
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        gameOver();
        return;
    }
    
    // 将新的头部添加到蛇的身体
    snake.unshift(head);
    
    // 检查是否吃到食物
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        updateScore();
        generateFood();
        
        // 随着分数增加，游戏速度加快
        if (score % 50 === 0 && gameSpeed > 50) {
            gameSpeed -= 10;
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, gameSpeed);
        }
    } else {
        // 如果没有吃到食物，移除尾部
        snake.pop();
    }
    
    // 绘制游戏
    draw();
}

// 绘制游戏
function draw() {
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 绘制蛇
    snake.forEach((segment, index) => {
        ctx.fillStyle = index === 0 ? '#000000' : '#4CAF50'; // 蛇头是黑色，身体是绿色
        ctx.fillRect(
            segment.x * CELL_SIZE,
            segment.y * CELL_SIZE,
            CELL_SIZE - 1,
            CELL_SIZE - 1
        );
    });
    
    // 绘制食物
    ctx.fillStyle = '#FF5722';
    ctx.fillRect(
        food.x * CELL_SIZE,
        food.y * CELL_SIZE,
        CELL_SIZE - 1,
        CELL_SIZE - 1
    );
    
    // 如果游戏暂停，显示暂停信息
    if (isPaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('游戏暂停', canvas.width / 2, canvas.height / 2);
    }
}

// 游戏结束
function gameOver() {
    isGameOver = true;
    clearInterval(gameInterval);
    
    // 创建游戏结束遮罩
    const overlay = document.createElement('div');
    overlay.className = 'game-over-overlay';
    overlay.innerHTML = `
        <div class="game-over-content">
            <h2>游戏结束</h2>
            <p>最终得分: ${score}</p>
            <button id="playAgainBtn">再玩一次</button>
        </div>
    `;
    document.body.appendChild(overlay);
    
    // 添加再玩一次按钮事件
    document.getElementById('playAgainBtn').addEventListener('click', () => {
        document.body.removeChild(overlay);
        initGame();
        startGame();
    });
}

// 更新分数显示
function updateScore() {
    scoreElement.textContent = score;
}

// 开始游戏
function startGame() {
    if (gameInterval) clearInterval(gameInterval);
    gameInterval = setInterval(gameLoop, gameSpeed);
    isPaused = false;
}

// 暂停游戏
function pauseGame() {
    isPaused = !isPaused;
    pauseBtn.textContent = isPaused ? '继续' : '暂停';
    draw();
}

// 游戏主循环
function gameLoop() {
    update();
}

// 监听键盘事件
function setupKeyboardControls() {
    document.addEventListener('keydown', (e) => {
        // 防止方向键滚动页面
        if ([37, 38, 39, 40, 32].includes(e.keyCode)) {
            e.preventDefault();
        }
        
        // 根据按键设置方向
        switch (e.keyCode) {
            case 37: // 左箭头
                if (direction !== 'right') nextDirection = 'left';
                break;
            case 38: // 上箭头
                if (direction !== 'down') nextDirection = 'up';
                break;
            case 39: // 右箭头
                if (direction !== 'left') nextDirection = 'right';
                break;
            case 40: // 下箭头
                if (direction !== 'up') nextDirection = 'down';
                break;
            case 32: // 空格键
                if (!isGameOver) pauseGame();
                break;
        }
    });
}

// 设置触摸控制（移动设备）
function setupTouchControls() {
    let touchStartX = 0;
    let touchStartY = 0;
    
    canvas.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        e.preventDefault();
    });
    
    canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
    });
    
    canvas.addEventListener('touchend', (e) => {
        if (isPaused || isGameOver) return;
        
        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;
        
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;
        
        // 判断滑动方向
        if (Math.abs(diffX) > Math.abs(diffY)) {
            // 水平滑动
            if (diffX > 0 && direction !== 'left') {
                nextDirection = 'right';
            } else if (diffX < 0 && direction !== 'right') {
                nextDirection = 'left';
            }
        } else {
            // 垂直滑动
            if (diffY > 0 && direction !== 'up') {
                nextDirection = 'down';
            } else if (diffY < 0 && direction !== 'down') {
                nextDirection = 'up';
            }
        }
        
        e.preventDefault();
    });
}

// 设置按钮事件
function setupButtons() {
    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', pauseGame);
    restartBtn.addEventListener('click', () => {
        clearInterval(gameInterval);
        initGame();
        startGame();
    });
}

// 初始化游戏
window.addEventListener('load', () => {
    setupKeyboardControls();
    setupTouchControls();
    setupButtons();
    initGame();
});