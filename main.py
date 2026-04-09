from src.LimbusMirror import LimbusMirror
from PySide6.QtWidgets import QApplication
import sys

if __name__ == "__main__":
    app = QApplication(sys.argv)
    window = LimbusMirror(None)
    window.show()
    sys.exit(app.exec())
