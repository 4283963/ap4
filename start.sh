#!/bin/bash

set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "========================================"
echo "  宣纸捞纸手艺记录系统 - 启动脚本"
echo "========================================"
echo ""

install_dependencies() {
    echo "📦 正在安装所有依赖..."
    echo ""

    echo "--- 安装 paper-ai Python 依赖 ---"
    cd "$PROJECT_DIR/paper-ai"
    if [ ! -d "venv" ]; then
        python3 -m venv venv
    fi
    source venv/bin/activate
    pip install -r requirements.txt
    deactivate
    echo "✓ paper-ai 依赖安装完成"
    echo ""

    echo "--- 安装 paper-dash Web 端依赖 ---"
    cd "$PROJECT_DIR/paper-dash"
    npm install
    echo "✓ paper-dash 依赖安装完成"
    echo ""

    echo "--- 安装 paper-app 移动端依赖 ---"
    cd "$PROJECT_DIR/paper-app"
    npm install
    echo "✓ paper-app 依赖安装完成"
    echo ""

    echo "🎉 所有依赖安装完成！"
}

start_backend() {
    echo "🚀 启动 paper-ai 后端服务..."
    echo "服务地址: http://localhost:8000"
    echo "API 文档: http://localhost:8000/docs"
    echo "默认账号: admin / admin123"
    echo ""
    cd "$PROJECT_DIR/paper-ai"
    if [ -d "venv" ]; then
        source venv/bin/activate
    fi
    python main.py
}

start_dash() {
    echo "🚀 启动 paper-dash Web 管理端..."
    echo "访问地址: http://localhost:3000"
    echo ""
    cd "$PROJECT_DIR/paper-dash"
    npm run dev
}

start_app() {
    echo "🚀 启动 paper-app 移动端..."
    echo "请确保已安装 Expo Go 或配置好模拟器"
    echo ""
    cd "$PROJECT_DIR/paper-app"
    npm start
}

start_all() {
    echo "⚠️  注意：建议分别在不同终端启动各个服务"
    echo "正在尝试启动所有服务..."
    echo ""

    # 启动后端
    echo "启动后端服务 (端口 8000)..."
    cd "$PROJECT_DIR/paper-ai"
    if [ -d "venv" ]; then
        source venv/bin/activate
    fi
    python main.py &
    BACKEND_PID=$!

    sleep 3

    # 启动管理端
    echo "启动管理端 (端口 3000)..."
    cd "$PROJECT_DIR/paper-dash"
    npm run dev &
    DASH_PID=$!

    echo ""
    echo "✅ 服务已启动"
    echo "后端 PID: $BACKEND_PID"
    echo "管理端 PID: $DASH_PID"
    echo ""
    echo "按 Ctrl+C 停止所有服务"

    trap "kill $BACKEND_PID $DASH_PID 2>/dev/null; exit" INT
    wait
}

show_help() {
    echo "用法: ./start.sh [命令]"
    echo ""
    echo "命令:"
    echo "  install   安装所有依赖"
    echo "  backend   启动 paper-ai 后端服务 (端口 8000)"
    echo "  dash      启动 paper-dash Web 管理端 (端口 3000)"
    echo "  app       启动 paper-app 移动端"
    echo "  all       启动所有服务 (不推荐)"
    echo "  help      显示帮助信息"
    echo ""
    echo "示例:"
    echo "  # 第一次使用，先安装依赖"
    echo "  ./start.sh install"
    echo ""
    echo "  # 新开终端 1: 启动后端"
    echo "  ./start.sh backend"
    echo ""
    echo "  # 新开终端 2: 启动管理端"
    echo "  ./start.sh dash"
    echo ""
    echo "  # 新开终端 3: 启动移动端"
    echo "  ./start.sh app"
}

case "${1:-help}" in
    install)
        install_dependencies
        ;;
    backend)
        start_backend
        ;;
    dash)
        start_dash
        ;;
    app)
        start_app
        ;;
    all)
        start_all
        ;;
    help|*)
        show_help
        ;;
esac
