import sys
import ctypes
from ctypes import wintypes
from PySide6.QtWidgets import QApplication, QWidget, QLabel, QVBoxLayout
from PySide6.QtCore import Qt, QPoint
from PySide6.QtGui import QMouseEvent

# Windows API 常量
GWL_EXSTYLE = -20
WS_EX_NOACTIVATE = 0x08000000

def set_window_no_activate(hwnd: int):
    """设置窗口扩展样式，禁止激活"""
    user32 = ctypes.windll.user32
    current_style = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
    user32.SetWindowLongW(hwnd, GWL_EXSTYLE, current_style | WS_EX_NOACTIVATE)

class NonFocusWindow(QWidget):
    def __init__(self):
        super().__init__()
        # 设置窗口标志：无边框 + 工具窗口（通常不在任务栏显示）
        self.setWindowFlags(
            Qt.WindowType.FramelessWindowHint |
            Qt.WindowType.Tool |
            Qt.WindowType.WindowStaysOnTopHint   # 置顶，可根据需要去除
        )
        # 显示时不激活窗口（Qt 级别）
        self.setAttribute(Qt.WidgetAttribute.WA_ShowWithoutActivating)
        # 不接收焦点
        self.setFocusPolicy(Qt.FocusPolicy.NoFocus)
        
        # 允许背景透明（可选，用于桌宠）
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)
        
        # 界面内容
        layout = QVBoxLayout(self)
        label = QLabel("点击我不会激活窗口\n按住左键可以拖动")
        label.setAlignment(Qt.AlignmentFlag.AlignCenter)
        label.setStyleSheet("background-color: lightgreen; border: 1px solid gray; padding: 20px;")
        layout.addWidget(label)
        self.setLayout(layout)
        
        self.drag_position = QPoint()
        
        # 等待窗口创建完成后设置原生样式
        self.show()
        hwnd = int(self.winId())
        set_window_no_activate(hwnd)
        print("已设置 WS_EX_NOACTIVATE，窗口不会激活")

    def mousePressEvent(self, event: QMouseEvent):
        if event.button() == Qt.MouseButton.LeftButton:
            self.drag_position = event.globalPosition().toPoint() - self.frameGeometry().topLeft()
            event.accept()

    def mouseMoveEvent(self, event: QMouseEvent):
        if event.buttons() == Qt.MouseButton.LeftButton and not self.drag_position.isNull():
            self.move(event.globalPosition().toPoint() - self.drag_position)
            event.accept()

    def mouseReleaseEvent(self, event: QMouseEvent):
        if event.button() == Qt.MouseButton.LeftButton:
            self.drag_position = QPoint()
            event.accept()

if __name__ == "__main__":
    app = QApplication(sys.argv)
    window = NonFocusWindow()
    # 再次确认窗口不激活（show 时已经调用 set_window_no_activate）
    sys.exit(app.exec())