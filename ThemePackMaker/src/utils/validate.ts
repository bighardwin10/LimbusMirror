import type { ThemeData, ValidationError } from '../types'

export function validateTheme(data: ThemeData): ValidationError[] {
  const errors: ValidationError[] = []

  if (!data.name.trim()) {
    errors.push({ field: 'name', message: '请填写主题名称' })
  }

  if (!data.wallpaper) {
    errors.push({ field: 'wallpaper', message: '请上传人格图' })
  }

  if (!data.morning.text.trim()) {
    errors.push({ field: 'morning.text', message: '请填写早晨问候语' })
  }
  if (!data.morning.audio) {
    errors.push({ field: 'morning.audio', message: '请上传早晨音效' })
  }

  if (!data.noon.text.trim()) {
    errors.push({ field: 'noon.text', message: '请填写午间问候语' })
  }
  if (!data.noon.audio) {
    errors.push({ field: 'noon.audio', message: '请上传午间音效' })
  }

  if (!data.night.text.trim()) {
    errors.push({ field: 'night.text', message: '请填写晚间问候语' })
  }
  if (!data.night.audio) {
    errors.push({ field: 'night.audio', message: '请上传晚间音效' })
  }

  if (data.clickItems.length === 0) {
    errors.push({ field: 'clickItems', message: '请至少添加一个点击项' })
  } else {
    data.clickItems.forEach((item, index) => {
      if (!item.text.trim()) {
        errors.push({ field: `clickItems[${index}].text`, message: `请填写第${index + 1}个点击项的台词` })
      }
      if (!item.audio) {
        errors.push({ field: `clickItems[${index}].audio`, message: `请上传第${index + 1}个点击项的音效` })
      }
    })
  }

  if (!data.neglect.text.trim()) {
    errors.push({ field: 'neglect.text', message: '请填写闲置台词' })
  }
  if (!data.neglect.audio) {
    errors.push({ field: 'neglect.audio', message: '请上传闲置音效' })
  }

  return errors
}
