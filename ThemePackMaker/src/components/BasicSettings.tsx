import type { ThemeData } from '../types'
import './BasicSettings.css'

interface Props {
  data: ThemeData
  onChange: (data: ThemeData) => void
}

export default function BasicSettings({ data, onChange }: Props) {
  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    onChange({ ...data, name: e.target.value })
  }

  function handleColorChange(e: React.ChangeEvent<HTMLInputElement>) {
    onChange({ ...data, textColor: e.target.value })
  }

  function handleWallpaperChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    if (file) {
      const validTypes = ['image/png', 'image/jpeg', 'image/jpg']
      if (!validTypes.includes(file.type)) {
        alert('仅支持 PNG/JPG 格式的图片')
        return
      }
    }
    onChange({ ...data, wallpaper: file })
  }

  const wallpaperPreview = data.wallpaper ? URL.createObjectURL(data.wallpaper) : null

  return (
    <div className="card">
      <h2 className="card-title">基础设置</h2>

      <div className="form-group">
        <label className="form-label">主题名称 <span className="required">*</span></label>
        <input
          type="text"
          className="form-input"
          placeholder="请输入主题名称"
          value={data.name}
          onChange={handleNameChange}
        />
      </div>

      <div className="form-group">
        <label className="form-label">文字颜色 <span className="required">*</span></label>
        <div className="color-picker-row">
          <input
            type="color"
            className="color-picker"
            value={data.textColor}
            onChange={handleColorChange}
          />
          <span className="color-value">{data.textColor}</span>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">人格图 <span className="required">*</span></label>
        <div className="upload-area">
          <input
            type="file"
            id="wallpaper-input"
            accept=".png,.jpg,.jpeg"
            className="file-input-hidden"
            onChange={handleWallpaperChange}
          />
          <label htmlFor="wallpaper-input" className="upload-label">
            {wallpaperPreview ? (
              <div className="wallpaper-preview">
                <img src={wallpaperPreview} alt="人格图预览" />
                <span className="change-hint">点击更换</span>
              </div>
            ) : (
              <div className="upload-placeholder">
                <span className="upload-icon">+</span>
                <span>点击上传人格图 (PNG/JPG)</span>
              </div>
            )}
          </label>
          {data.wallpaper && (
            <div className="file-info">
              <span className="file-name">{data.wallpaper.name}</span>
              <button
                type="button"
                className="remove-btn"
                onClick={() => onChange({ ...data, wallpaper: null })}
              >
                移除
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
