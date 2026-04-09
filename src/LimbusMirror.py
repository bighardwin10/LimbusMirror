from PySide6.QtWidgets import QApplication, QMainWindow, QDialog, QLabel, QMessageBox, QWidget, QComboBox, QMenu
from PySide6.QtCore import Qt, QFile, QIODevice, QTimer, QPoint
from PySide6.QtGui import QGuiApplication, QPixmap, QIcon, QTextDocument, QTextOption, QFontDatabase, QFont, QAction
import resources
import os
import ctypes
from configparser import ConfigParser
import py7zr
import json
import datetime
from pygame import mixer
import time
from pathlib import Path
import shutil

ini = '''
[theme]
theme_name=LordofHongYuan_Honglu
'''

GWL_EXSTYLE = -20
WS_EX_NOACTIVATE = 0x08000000

def set_window_no_activate(hwnd: int):
    """设置窗口扩展样式，禁止激活"""
    user32 = ctypes.windll.user32
    current_style = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
    user32.SetWindowLongW(hwnd, GWL_EXSTYLE, current_style | WS_EX_NOACTIVATE)


class CenterResizingLabel(QLabel):
    """自动调整大小并保持中心点不变的标签，支持任意字符换行（包括连续数字/字母）"""
    def __init__(self, text="", parent=None, max_width=None):
        super().__init__(text, parent)
        self.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.setWordWrap(True)                # 启用 QLabel 本身的换行（虽然后面用 QTextDocument 控制，但保留无害）
        self.setContentsMargins(0, 0, 0, 0)   # 去除默认内边距
        self._max_width = max_width           # 最大宽度（像素）

    def setText(self, text):
        # 1. 保存旧中心点
        old_center = self.geometry().center() if self.parent() else None

        # 2. 调用父类方法更新内部文本（便于其他属性如 plainText 同步）
        super().setText(text)

        # 3. 确定最大宽度
        max_width = self._max_width
        if max_width is None and self.parent():
            parent_widget = self.parent()
            if isinstance(parent_widget, QWidget):
                max_width = int(parent_widget.width() * 0.8)
        if max_width is None:
            max_width = 300   # 兜底值

        # 4. 使用 QTextDocument 精确计算所需尺寸（支持任意字符换行）
        doc = QTextDocument()
        doc.setDefaultFont(self.font())
        doc.setPlainText(text)   # 纯文本模式，避免 HTML 注入，且换行行为一致

        # 设置换行模式：在单词边界或任意字符处换行（解决连续数字/字母不换行的问题）
        option = QTextOption()
        option.setWrapMode(QTextOption.WrapMode.WrapAtWordBoundaryOrAnywhere)
        doc.setDefaultTextOption(option)

        doc.setTextWidth(max_width)           # 限制最大宽度，文档会自动换行

        # 获取文档实际需要的尺寸
        doc_size = doc.size()
        final_width = int(doc_size.width())
        final_height = int(doc_size.height())

        # 可选：增加内边距，避免文字贴边
        padding = 10
        final_width += padding * 2
        final_height += padding * 2

        # 5. 调整控件大小并保持中心点不变
        if old_center is not None:
            new_rect = self.geometry()
            new_rect.setWidth(final_width)
            new_rect.setHeight(final_height)
            new_rect.moveCenter(old_center)
            self.setGeometry(new_rect)
        else:
            self.resize(final_width, final_height)

    def setMaxWidth(self, width):
        """动态修改最大宽度"""
        self._max_width = width
        self.setText(self.text())



class LimbusMirror(QMainWindow):
    def __init__(self, parent):
        # 开始初始化
        mixer.init()
        super().__init__(
            flags=Qt.WindowType.FramelessWindowHint | Qt.WindowType.WindowStaysOnTopHint | Qt.WindowType.X11BypassWindowManagerHint | Qt.WindowType.Tool
        )
        self.setAttribute(Qt.WidgetAttribute.WA_ShowWithoutActivating)
        self.setFocusPolicy(Qt.FocusPolicy.NoFocus)
        self.setWindowTitle("山茶花、眼镜和送达的信")
        self.setWindowIcon(QIcon(":res/icon"))
        self.pet_width = 560  # 桌宠宽度
        self.pet_height = 269  # 桌宠高度
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)
        # 开始确认桌宠出现位置
        self.main_screen = QGuiApplication.primaryScreen()
        self.screen_geometry = self.main_screen.geometry()
        self.screen_width = self.screen_geometry.width()
        self.screen_height = self.screen_geometry.height()
        self.start_x = self.screen_width - 50 - self.pet_width
        self.start_y = self.screen_height - self.pet_height - 50
        # 设置
        self.setGeometry(self.start_x, self.start_y, self.pet_width, self.pet_height)
        self.img = QLabel(self)
        self.setCentralWidget(self.img)
        self.idimg = QLabel(self)
        self.idimg.setGeometry(120,23,430,222)
        # 加载配置
        self.loadConfig()
        # 解压主题
        self.extractTheme()
        # 显示图片
        self.loadImg()
        # 判断时间与问候
        hour = datetime.datetime.now().hour
        if hour in range(5,14):
            # 5-13点
            self.time = 0
        elif hour in range(14,22):
            # 14-21点
            self.time = 1
        else:
            # 22-4点
            self.time = 2
        self.dlgue = CenterResizingLabel(parent=self,max_width=300)
        self.dlgue.setGeometry(145,170,345,52)
        try:
            with open(f"{os.environ.get("TEMP")}\\.limbusmirror\\themes\\{self.theme_name}\\info.json","r",encoding="utf-8") as f:
                self.data = json.load(f)
            self.dlg_color = self.data["texts"]["color"]
            self.dlgue.setStyleSheet(f"color: {self.dlg_color}")
        except Exception as e:
            QMessageBox.critical(None,"致命错误！","主题不合法！",QMessageBox.StandardButton.Yes)
            print(str(e))
            QApplication.exit()
        self.fdb = QFontDatabase()
        self.fdb.addApplicationFont(":res/font")
        self.dlgue.setFont(QFont("更纱黑体 UI SC"))
        self.select = 0
        # 开始判断问候逻辑
        if self.time == 0:
            # 早晨
            mixer.Sound(os.path.join(str(os.environ.get("TEMP")),f".limbusmirror\\themes\\{self.theme_name}\\audios\\{self.data["texts"]["morning"][0]["audio"]}")).play()
            self.dlgue.setText(self.data["texts"]["morning"][0]["context"])
        elif self.time == 1:
            # 中午
            mixer.Sound(os.path.join(str(os.environ.get("TEMP")),f".limbusmirror\\themes\\{self.theme_name}\\audios\\{self.data["texts"]["noon"][0]["audio"]}")).play()
            self.dlgue.setText(self.data["texts"]["noon"][0]["context"])
        else:
            # 晚上
            mixer.Sound(os.path.join(str(os.environ.get("TEMP")),f".limbusmirror\\themes\\{self.theme_name}\\audios\\{self.data["texts"]["night"][0]["audio"]}")).play()
            self.dlgue.setText(self.data["texts"]["night"][0]["context"])
        # 闲置定时
        self.neglect = QTimer()
        self.neglect.timeout.connect(self.NeglectTimeout)
        self.neglect.start(300000)
        self.tsdia = ThemeSelectDialog(self)
        self.tsdia.ts.activated.connect(self.updateTheme)
        self.setContextMenuPolicy(Qt.ContextMenuPolicy.CustomContextMenu)
        self.customContextMenuRequested.connect(self.showContextMenu)
        hwnd = int(self.winId())
        set_window_no_activate(hwnd)
    
    def loadImg(self):
        pxmap = QPixmap(":res/panel")
        self.img.setPixmap(pxmap)
        try:
            with open(os.path.join(str(os.environ.get("TEMP")),f".limbusmirror\\themes\\{self.theme_name}\\info.json"),"r",encoding="utf-8") as f:
                data = json.load(f)
            pxmap = QPixmap(os.path.join(str(os.environ.get("TEMP")),f".limbusmirror\\themes\\{self.theme_name}\\{data["image"]}")).scaled(401,222,Qt.AspectRatioMode.KeepAspectRatio)
            self.idimg.setPixmap(pxmap)
        except Exception as e:
            QMessageBox.critical(None,"致命错误！","主题不合法！",QMessageBox.StandardButton.Yes)
            print(str(e))
            QApplication.exit()

    def mousePressEvent(self, event):
        """鼠标按下时记录拖动起点"""
        self.neglect.stop()
        self.neglect.start(300000)
        if event.button() == Qt.MouseButton.RightButton:  # 左键按下
            self.dragPos = event.globalPos()  # 记录全局坐标
            self.is_dragging = False  # 初始标记为未拖动（避免误判为点击）
            event.accept()
        else:
            self.select += 1
            if self.select >= len(self.data["texts"]["click"]):
                self.select = 0
            mixer.stop()
            mixer.Sound(os.path.join(str(os.environ.get("TEMP")),f".limbusmirror\\themes\\{self.theme_name}\\audios\\{self.data["texts"]["click"][self.select]["audio"]}")).play()
            self.dlgue.setText(self.data["texts"]["click"][self.select]["context"])
    
    def mouseMoveEvent(self, event):
        self.neglect.stop()
        self.neglect.start(300000)
        """鼠标移动时拖动窗口"""
        if event.buttons() == Qt.MouseButton.RightButton:  # 左键按住并移动
            self.is_dragging = True  # 标记为拖动状态
            # 计算新位置：当前位置 + 鼠标移动距离
            self.move(self.pos() + event.globalPos() - self.dragPos)
            self.dragPos = event.globalPos()  # 更新拖动起点
            event.accept()
    
    def loadConfig(self):
        self.theme_name = "LordofHongYuan_Honglu"
        self.config = ConfigParser()
        if os.path.exists(f"{os.environ.get("LOCALAPPDATA")}\\.limbusmirror") and os.path.exists(f"{os.environ.get("LOCALAPPDATA")}\\.limbusmirror\\LordofHongYuan_Honglu.7z"):
            self.config.read(f"{os.environ.get("LOCALAPPDATA")}\\.limbusmirror\\config.ini")
        else:
            try:
                os.makedirs(f"{os.environ.get("LOCALAPPDATA")}\\.limbusmirror")
            except FileExistsError:
                pass
            with open(f"{os.environ.get("LOCALAPPDATA")}\\.limbusmirror\\config.ini","w") as f:
                f.write(ini)
            self.config.read(f"{os.environ.get("LOCALAPPDATA")}\\.limbusmirror\\config.ini")
            self.theme_name = self.config.get("theme","theme_name")
            temp_zip = QFile(":template/lohy_hl")
            temp_zip.open(QIODevice.OpenModeFlag.ReadOnly)
            dest_zip = QFile(f"{os.environ.get("LOCALAPPDATA")}\\.limbusmirror\\LordofHongYuan_Honglu.7z")
            dest_zip.open(QIODevice.OpenModeFlag.WriteOnly)
            dest_zip.write(temp_zip.readAll())
            temp_zip.close()
            dest_zip.close()
        self.theme_name = self.config.get("theme","theme_name")
    
    def extractTheme(self):
        if not os.path.exists(f"{os.environ.get("TEMP")}\\.limbusmirror"):
            os.makedirs(f"{os.environ.get("TEMP")}\\.limbusmirror")
        theme_archive = py7zr.SevenZipFile(f"{os.environ.get("LOCALAPPDATA")}\\.limbusmirror\\{self.theme_name}.7z")
        theme_archive.extractall(f"{os.environ.get("TEMP")}\\.limbusmirror\\themes\\{self.theme_name}")
        theme_archive.close()
    
    def NeglectTimeout(self):
        mixer.stop()
        mixer.Sound(os.path.join(str(os.environ.get("TEMP")),f".limbusmirror\\themes\\{self.theme_name}\\audios\\{self.data["texts"]["neglect"][0]["audio"]}")).play()
        self.dlgue.setText(self.data["texts"]["neglect"][0]["context"])
    
    def updateTheme(self,item):
        thname = self.tsdia.ts.itemText(item).split("—")[1]
        self.config.set("theme","theme_name",thname)
        with open(f"{os.environ.get("LOCALAPPDATA")}\\.limbusmirror\\config.ini") as f:
            self.config.write(f)
    
    def showContextMenu(self, event : QPoint):
        contextMenu = QMenu(self)
        settingAct = QAction('主题设置',self)
        quitAct = QAction('退出',self)
        contextMenu.addActions([settingAct,quitAct])
        settingAct.triggered.connect(self.tsdia.show)
        quitAct.triggered.connect(QApplication.quit)
        contextMenu.exec_(self.mapToGlobal(event.__pos__()))

def getAllThemeName() -> list:
        folder_path = Path(os.path.join(str(os.environ.get("LOCALAPPDATA","")),".limbusmirror"))
        extensions = {".7z"}
        files = [f for f in folder_path.iterdir() 
        if f.is_file() and f.suffix.lower() in extensions]
        files_name = []
        files_name.extend([str(f.name) for f in files])
        result = []
        for f in files_name:
            with py7zr.SevenZipFile(os.path.join(os.path.join(str(os.environ.get("LOCALAPPDATA","")),".limbusmirror"),f)) as archive:
                archive.extract(os.path.join(str(os.environ.get("TEMP")),".limbusmirror\\themes"),["info.json"])
                theme_name = f.split(".")[0]
                with open(os.path.join(str(os.environ.get("TEMP")),".limbusmirror\\themes\\info.json"),encoding="utf-8") as f:
                    data = json.load(f)
                result.append([theme_name,data["name"]])
                os.remove(os.path.join(str(os.environ.get("TEMP")),".limbusmirror\\themes\\info.json"))
        return result

class ThemeSelectDialog(QDialog):
    def __init__(self,parent: QWidget | None) -> None:
        super().__init__(parent)
        self.setGeometry(100,100,250,155)
        self.tslabel = QLabel("主题",self)
        self.tslabel.setGeometry(15,20,80,15)
        self.ts = QComboBox(self)
        self.ts.setGeometry(15,35,200,20)
        self.setWindowTitle("主题选择")
        self.setItems()
        self.target_dir = os.path.join(os.environ.get("LOCALAPPDATA", ""), ".limbusmirror")
        self.setAcceptDrops(True)
        self.suglabel = QLabel("将主题压缩包拖放至此以安装",self)
        self.suglabel.setGeometry(40,95,200,20)
    
    def setItems(self):
        files = getAllThemeName()
        self.ts.clear()
        for f in files:
            self.ts.addItem(f"{f[1]}—{f[0]}")
    
    def dragEnterEvent(self, event):
        if event.mimeData().hasUrls():
            event.accept()
        else:
            event.ignore()

    def dragMoveEvent(self, event):
        if event.mimeData().hasUrls():
            event.accept()
        else:
            event.ignore()

    def dropEvent(self, event):
        urls = event.mimeData().urls()
        if not urls:
            return
        for url in urls:
            src_path = url.toLocalFile()
            if not src_path:
                continue
            if not os.path.isfile(src_path):
                continue

            # 构造目标路径（仅文件名，不保留子目录结构）
            filename = os.path.basename(src_path)
            dst_path = os.path.join(self.target_dir, filename)

            try:
                # 如果目标文件已存在，可以选择覆盖或跳过（这里选择覆盖）
                shutil.copy2(src_path, dst_path)
                self.setItems()
                QMessageBox.information(self,"导入成功！","导入成功！")
            except Exception as e:
                pass