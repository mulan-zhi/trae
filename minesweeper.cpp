#include <iostream>
#include <vector>
#include <cstdlib>
#include <ctime>
#include <conio.h>
#include <windows.h>
#include <iomanip>

using namespace std;

// 游戏配置常量
const int BEGINNER_ROWS = 9;
const int BEGINNER_COLS = 9;
const int BEGINNER_MINES = 10;

const int INTERMEDIATE_ROWS = 16;
const int INTERMEDIATE_COLS = 16;
const int INTERMEDIATE_MINES = 40;

const int EXPERT_ROWS = 16;
const int EXPERT_COLS = 30;
const int EXPERT_MINES = 99;

// 格子状态枚举
enum CellState {
    HIDDEN,
    REVEALED,
    FLAGGED
};

// 游戏状态枚举
enum GameStatus {
    PLAYING,
    WIN,
    LOSE
};

// 游戏难度枚举
enum Difficulty {
    BEGINNER,
    INTERMEDIATE,
    EXPERT
};

// 格子结构体
struct Cell {
    bool isMine;
    bool isRevealed;
    bool isFlagged;
    int adjacentMines;
    CellState state;
};

// 游戏类
class Minesweeper {
private:
    vector<vector<Cell>> board;
    int rows;
    int cols;
    int totalMines;
    int revealedCells;
    int flaggedCells;
    bool firstClick;
    GameStatus gameStatus;
    Difficulty difficulty;
    clock_t startTime;
    clock_t endTime;

public:
    // 构造函数
    Minesweeper(Difficulty diff = BEGINNER) : difficulty(diff), firstClick(true), gameStatus(PLAYING) {
        setDifficulty(diff);
        initializeBoard();
    }

    // 设置难度
    void setDifficulty(Difficulty diff) {
        difficulty = diff;
        switch (diff) {
            case BEGINNER:
                rows = BEGINNER_ROWS;
                cols = BEGINNER_COLS;
                totalMines = BEGINNER_MINES;
                break;
            case INTERMEDIATE:
                rows = INTERMEDIATE_ROWS;
                cols = INTERMEDIATE_COLS;
                totalMines = INTERMEDIATE_MINES;
                break;
            case EXPERT:
                rows = EXPERT_ROWS;
                cols = EXPERT_COLS;
                totalMines = EXPERT_MINES;
                break;
        }
        revealedCells = 0;
        flaggedCells = 0;
        firstClick = true;
        gameStatus = PLAYING;
        initializeBoard();
    }

    // 初始化游戏板
    void initializeBoard() {
        board.resize(rows, vector<Cell>(cols));
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                board[i][j].isMine = false;
                board[i][j].isRevealed = false;
                board[i][j].isFlagged = false;
                board[i][j].adjacentMines = 0;
                board[i][j].state = HIDDEN;
            }
        }
    }

    // 放置地雷（确保第一次点击的位置及其周围没有地雷）
    void placeMines(int firstRow, int firstCol) {
        int minesPlaced = 0;
        srand(time(nullptr));

        // 计算安全区域（第一次点击的周围8个格子）
        vector<pair<int, int>> safeZone;
        for (int i = max(0, firstRow - 1); i <= min(rows - 1, firstRow + 1); i++) {
            for (int j = max(0, firstCol - 1); j <= min(cols - 1, firstCol + 1); j++) {
                safeZone.push_back({i, j});
            }
        }

        // 随机放置地雷
        while (minesPlaced < totalMines) {
            int r = rand() % rows;
            int c = rand() % cols;

            // 检查是否在安全区域内或已经是地雷
            bool isSafeZone = false;
            for (auto& pos : safeZone) {
                if (pos.first == r && pos.second == c) {
                    isSafeZone = true;
                    break;
                }
            }

            if (!board[r][c].isMine && !isSafeZone) {
                board[r][c].isMine = true;
                minesPlaced++;
            }
        }

        // 计算每个格子周围的地雷数
        calculateAdjacentMines();

        // 记录开始时间
        startTime = clock();
    }

    // 计算每个格子周围的地雷数
    void calculateAdjacentMines() {
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                if (!board[i][j].isMine) {
                    int count = 0;
                    for (int x = max(0, i - 1); x <= min(rows - 1, i + 1); x++) {
                        for (int y = max(0, j - 1); y <= min(cols - 1, j + 1); y++) {
                            if (board[x][y].isMine) {
                                count++;
                            }
                        }
                    }
                    board[i][j].adjacentMines = count;
                }
            }
        }
    }

    // 揭示格子
    void revealCell(int row, int col) {
        // 如果是第一次点击，放置地雷
        if (firstClick) {
            firstClick = false;
            placeMines(row, col);
        }

        // 检查边界条件
        if (row < 0 || row >= rows || col < 0 || col >= cols) {
            return;
        }

        Cell& cell = board[row][col];

        // 如果格子已经被揭示或标记，则不处理
        if (cell.isRevealed || cell.isFlagged) {
            return;
        }

        // 揭示格子
        cell.isRevealed = true;
        cell.state = REVEALED;
        revealedCells++;

        // 如果是地雷，游戏结束
        if (cell.isMine) {
            gameStatus = LOSE;
            endTime = clock();
            revealAllMines();
            return;
        }

        // 检查是否获胜
        if (checkWinCondition()) {
            gameStatus = WIN;
            endTime = clock();
            revealAllMines();
            return;
        }

        // 如果是空白格子（周围没有地雷），自动揭示周围的格子
        if (cell.adjacentMines == 0) {
            for (int i = max(0, row - 1); i <= min(rows - 1, row + 1); i++) {
                for (int j = max(0, col - 1); j <= min(cols - 1, col + 1); j++) {
                    if (i != row || j != col) {
                        revealCell(i, j);
                    }
                }
            }
        }
    }

    // 标记地雷
    void toggleFlag(int row, int col) {
        if (row < 0 || row >= rows || col < 0 || col >= cols) {
            return;
        }

        Cell& cell = board[row][col];

        // 如果格子已经被揭示，则不处理
        if (cell.isRevealed) {
            return;
        }

        // 第一次右键点击也需要初始化地雷
        if (firstClick) {
            firstClick = false;
            placeMines(row, col);
        }

        // 切换标记状态
        cell.isFlagged = !cell.isFlagged;
        cell.state = cell.isFlagged ? FLAGGED : HIDDEN;
        flaggedCells += cell.isFlagged ? 1 : -1;

        // 检查是否获胜
        if (checkWinCondition()) {
            gameStatus = WIN;
            endTime = clock();
            revealAllMines();
        }
    }

    // 揭示所有地雷
    void revealAllMines() {
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                if (board[i][j].isMine) {
                    board[i][j].isRevealed = true;
                    board[i][j].state = REVEALED;
                }
            }
        }
    }

    // 检查获胜条件
    bool checkWinCondition() {
        // 获胜条件：所有非地雷格子都被揭示
        int totalCells = rows * cols;
        int nonMineCells = totalCells - totalMines;
        return revealedCells == nonMineCells;
    }

    // 显示游戏板
    void displayBoard() {
        system("cls"); // 清屏

        cout << "======== 扫雷游戏 ========\n";
        cout << "难度: ";
        switch (difficulty) {
            case BEGINNER: cout << "初级 (9x9, 10个地雷)";
                break;
            case INTERMEDIATE: cout << "中级 (16x16, 40个地雷)";
                break;
            case EXPERT: cout << "高级 (16x30, 99个地雷)";
                break;
        }
        cout << "\n";

        // 显示剩余地雷数
        int minesLeft = totalMines - flaggedCells;
        cout << "剩余地雷: " << minesLeft << "  |  ";

        // 显示用时
        if (!firstClick) {
            clock_t currentTime = gameStatus == PLAYING ? clock() : endTime;
            int seconds = (currentTime - startTime) / CLOCKS_PER_SEC;
            cout << "用时: " << seconds << "秒";
        } else {
            cout << "用时: 0秒";
        }
        cout << "\n\n";

        // 显示列号
        cout << "    ";
        for (int j = 0; j < cols; j++) {
            cout << setw(2) << j + 1 << " ";
        }
        cout << "\n   ";
        for (int j = 0; j < cols; j++) {
            cout << "---";
        }
        cout << "\n";

        // 显示游戏板
        for (int i = 0; i < rows; i++) {
            cout << setw(2) << i + 1 << " |";
            for (int j = 0; j < cols; j++) {
                const Cell& cell = board[i][j];
                if (cell.isFlagged) {
                    cout << " F ";
                } else if (!cell.isRevealed) {
                    cout << " # ";
                } else if (cell.isMine) {
                    cout << " * ";
                } else if (cell.adjacentMines == 0) {
                    cout << "   ";
                } else {
                    // 使用不同颜色显示数字
                    setColor(cell.adjacentMines);
                    cout << " " << cell.adjacentMines << " ";
                    setColor(7); // 重置为默认颜色
                }
            }
            cout << "|\n";
        }

        cout << "   ";
        for (int j = 0; j < cols; j++) {
            cout << "---";
        }
        cout << "\n\n";

        // 显示操作说明
        cout << "操作说明：\n";
        cout << "1. 输入 'r' + 行号 + 列号 揭示格子 (例如: r2 3)\n";
        cout << "2. 输入 'f' + 行号 + 列号 标记地雷 (例如: f5 7)\n";
        cout << "3. 输入 'd' 选择难度\n";
        cout << "4. 输入 'q' 退出游戏\n\n";

        // 显示游戏状态
        if (gameStatus == WIN) {
            setColor(10); // 绿色
            cout << "恭喜你赢了！用时: " << (endTime - startTime) / CLOCKS_PER_SEC << "秒\n";
            setColor(7); // 重置为默认颜色
        } else if (gameStatus == LOSE) {
            setColor(12); // 红色
            cout << "游戏结束！你踩中了地雷！\n";
            setColor(7); // 重置为默认颜色
        }
    }

    // 设置控制台文本颜色
    void setColor(int color) {
        HANDLE hConsole = GetStdHandle(STD_OUTPUT_HANDLE);
        SetConsoleTextAttribute(hConsole, color);
    }

    // 运行游戏
    void run() {
        string command;
        int row, col;

        while (true) {
            displayBoard();

            if (gameStatus != PLAYING) {
                cout << "是否再玩一次？(y/n): ";
                char choice;
                cin >> choice;
                if (choice == 'y' || choice == 'Y') {
                    setDifficulty(difficulty);
                    continue;
                } else {
                    break;
                }
            }

            cout << "请输入命令: ";
            cin >> command;

            if (command == "q" || command == "Q") {
                break;
            } else if (command == "d" || command == "D") {
                cout << "选择难度: 1. 初级  2. 中级  3. 高级: ";
                int diffChoice;
                cin >> diffChoice;
                switch (diffChoice) {
                    case 1:
                        setDifficulty(BEGINNER);
                        break;
                    case 2:
                        setDifficulty(INTERMEDIATE);
                        break;
                    case 3:
                        setDifficulty(EXPERT);
                        break;
                    default:
                        cout << "无效的选择！\n";
                        system("pause");
                }
            } else if (command == "r" || command == "R") {
                cin >> row >> col;
                row--; col--; // 转换为0-based索引
                if (row >= 0 && row < rows && col >= 0 && col < cols) {
                    revealCell(row, col);
                } else {
                    cout << "无效的坐标！\n";
                    system("pause");
                }
            } else if (command == "f" || command == "F") {
                cin >> row >> col;
                row--; col--; // 转换为0-based索引
                if (row >= 0 && row < rows && col >= 0 && col < cols) {
                    toggleFlag(row, col);
                } else {
                    cout << "无效的坐标！\n";
                    system("pause");
                }
            } else {
                cout << "无效的命令！\n";
                system("pause");
            }
        }
    }
};

int main() {
    // 设置控制台编码为UTF-8
    SetConsoleOutputCP(65001);
    SetConsoleCP(65001);

    cout << "欢迎来到扫雷游戏！\n";
    cout << "选择难度: 1. 初级  2. 中级  3. 高级: ";
    int choice;
    cin >> choice;

    Difficulty difficulty = BEGINNER;
    switch (choice) {
        case 1:
            difficulty = BEGINNER;
            break;
        case 2:
            difficulty = INTERMEDIATE;
            break;
        case 3:
            difficulty = EXPERT;
            break;
        default:
            cout << "无效的选择，默认使用初级难度。\n";
            difficulty = BEGINNER;
    }

    Minesweeper game(difficulty);
    game.run();

    cout << "感谢游玩扫雷游戏！\n";
    return 0;
}