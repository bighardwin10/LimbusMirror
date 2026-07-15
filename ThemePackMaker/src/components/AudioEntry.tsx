import type { AudioEntry } from '../types'
import './AudioEntry.css'

interface Props {
  label: string
  icon: string
  entry: AudioEntry
  onChange: (entry: AudioEntry) => void
}

export default function AudioEntryCard({ label, icon, entry, onChange }: Props) {
  function handleTextChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    onChange({ ...entry, text: e.target.value })
  }

  function handleAudioChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    if (file && file.type !== 'audio/ogg') {
      alert('仅支持 .ogg 格式的音频文件')
      return
    }
    onChange({ ...entry, audio: file })
  }

  function removeAudio() {
    onChange({ ...entry, audio: null })
  }

  return (
    <div className="audio-entry">
      <div className="audio-entry-header">
        <span className="entry-icon">{icon}</span>
        <span className="entry-label">{label}</span>
      </div>

      <div className="form-group">
        <label className="form-label">文本内容 <span className="required">*</span></label>
        <textarea
          className="form-textarea"
          rows={3}
          placeholder={`请输入${label}的文本内容`}
          value={entry.text}
          onChange={handleTextChange}
        />
      </div>

      <div className="form-group">
        <label className="form-label">音效文件 (.ogg) <span className="required">*</span></label>
        <div className="audio-upload">
          <input
            type="file"
            id={`audio-${label}`}
            accept=".ogg"
            className="file-input-hidden"
            onChange={handleAudioChange}
          />
          <label htmlFor={`audio-${label}`} className="audio-upload-btn">
            {entry.audio ? '更换文件' : '选择 .ogg 文件'}
          </label>
          {entry.audio && (
            <div className="file-info">
              <span className="file-name">{entry.audio.name}</span>
              <button type="button" className="remove-btn" onClick={removeAudio}>
                移除
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
