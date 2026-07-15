import type { ThemeData } from '../types'
import './ClickItems.css'

interface Props {
  data: ThemeData
  onChange: (data: ThemeData) => void
}

export default function ClickItems({ data, onChange }: Props) {
  function addClickItem() {
    onChange({
      ...data,
      clickItems: [...data.clickItems, { text: '', audio: null }],
    })
  }

  function removeClickItem(index: number) {
    const newItems = data.clickItems.filter((_, i) => i !== index)
    onChange({ ...data, clickItems: newItems })
  }

  function updateClickItem(index: number, text: string, audio: File | null) {
    const newItems = data.clickItems.map((item, i) =>
      i === index ? { text, audio } : item,
    )
    onChange({ ...data, clickItems: newItems })
  }

  return (
    <div className="card">
      <div className="card-header-row">
        <div>
          <h2 className="card-title">点击项</h2>
          <p className="card-desc">用户点击时播放的台词和音效（至少需要1项）</p>
        </div>
        <button type="button" className="add-btn" onClick={addClickItem}>
          + 添加
        </button>
      </div>

      {data.clickItems.length === 0 ? (
        <div className="empty-state">
          <p>暂无点击项，点击上方"添加"按钮创建</p>
        </div>
      ) : (
        <div className="click-items-list">
          {data.clickItems.map((item, index) => (
            <div key={index} className="click-item-wrapper">
              <div className="click-item-header">
                <span className="click-item-number">#{index + 1}</span>
                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => removeClickItem(index)}
                  disabled={data.clickItems.length <= 1}
                >
                  删除
                </button>
              </div>
              <div className="click-item-content">
                <div className="form-group">
                  <label className="form-label">文本内容 <span className="required">*</span></label>
                  <textarea
                    className="form-textarea"
                    rows={2}
                    placeholder={`请输入第${index + 1}个点击台词`}
                    value={item.text}
                    onChange={(e) => updateClickItem(index, e.target.value, item.audio)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">音效文件 (.ogg) <span className="required">*</span></label>
                  <div className="audio-upload">
                    <input
                      type="file"
                      id={`click-audio-${index}`}
                      accept=".ogg"
                      className="file-input-hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null
                        if (file && file.type !== 'audio/ogg') {
                          alert('仅支持 .ogg 格式的音频文件')
                          return
                        }
                        updateClickItem(index, item.text, file)
                      }}
                    />
                    <label htmlFor={`click-audio-${index}`} className="audio-upload-btn">
                      {item.audio ? '更换文件' : '选择 .ogg 文件'}
                    </label>
                    {item.audio && (
                      <div className="file-info">
                        <span className="file-name">{item.audio.name}</span>
                        <button
                          type="button"
                          className="remove-btn"
                          onClick={() => updateClickItem(index, item.text, null)}
                        >
                          移除
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
