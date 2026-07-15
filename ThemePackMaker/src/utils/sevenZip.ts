import type { ThemeData, InfoJson } from '../types'

declare global {
  interface Window {
    JS7z: (opts?: Record<string, unknown>) => Promise<{
      FS: {
        mkdir: (path: string) => void
        writeFile: (path: string, data: Uint8Array | string) => void
        readFile: (path: string, opts?: { encoding?: string }) => Uint8Array
      }
      callMain: (args: string[]) => void
      onExit: ((code: number) => void) | null
      print: (text: string) => void
      printErr: (text: string) => void
    }>
  }
}

function buildInfoJson(data: ThemeData): InfoJson {
  function addAudioName(prefix: string, index?: number): string {
    return index !== undefined ? `${prefix}${index + 1}.ogg` : `${prefix}.ogg`
  }

  const morningAudio = addAudioName('morning')
  const noonAudio = addAudioName('noon')
  const nightAudio = addAudioName('night')
  const clickAudios = data.clickItems.map((_, i) => addAudioName('click', i))
  const neglectAudio = addAudioName('neglect')

  return {
    name: data.name,
    image: 'image.png',
    texts: {
      color: data.textColor,
      morning: [{ context: data.morning.text, audio: morningAudio }],
      noon: [{ context: data.noon.text, audio: noonAudio }],
      night: [{ context: data.night.text, audio: nightAudio }],
      click: data.clickItems.map((item, i) => ({
        context: item.text,
        audio: clickAudios[i],
      })),
      neglect: [{ context: data.neglect.text, audio: neglectAudio }],
    },
  }
}

async function fileToUint8Array(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer())
}

export async function createThemePack(
  data: ThemeData,
  onProgress?: (msg: string) => void,
): Promise<void> {
  if (typeof window.JS7z === 'undefined') {
    throw new Error('JS7z 未加载，请刷新页面重试')
  }

  if (typeof SharedArrayBuffer === 'undefined') {
    throw new Error(
      'SharedArrayBuffer 不可用。\n\n可能原因：\n1. 页面未使用 HTTPS 访问\n2. 缺少 Cross-Origin-Opener-Policy 和 Cross-Origin-Embedder-Policy 响应头\n3. 浏览器不支持 SharedArrayBuffer',
    )
  }

  onProgress?.('正在初始化打包引擎...')

  let js7z: Awaited<ReturnType<typeof window.JS7z>>
  try {
    js7z = await window.JS7z({
      onAbort: (reason: string) => {
        console.error('[7z] 中止:', reason)
      },
    })
  } catch (e) {
    throw new Error('JS7z 初始化失败，请确认浏览器支持 SharedArrayBuffer（需 HTTPS + COOP/COEP 头）')
  }

  js7z.print = (text: string) => {
    console.log('[7z]', text)
  }
  js7z.printErr = (text: string) => {
    console.error('[7z]', text)
  }

  onProgress?.('正在准备文件...')

  js7z.FS.mkdir('/work')
  js7z.FS.mkdir('/work/audios')

  onProgress?.('正在写入人格图...')
  if (data.wallpaper) {
    const wallData = await fileToUint8Array(data.wallpaper)
    js7z.FS.writeFile('/work/image.png', wallData)
  }

  onProgress?.('正在写入配置...')
  const infoJson = buildInfoJson(data)
  js7z.FS.writeFile('/work/info.json', new TextEncoder().encode(JSON.stringify(infoJson, null, 2)))

  onProgress?.('正在写入音频文件...')

  async function writeAudio(file: File, path: string) {
    if (file) {
      const audioData = await fileToUint8Array(file)
      js7z.FS.writeFile(path, audioData)
    }
  }

  await writeAudio(data.morning.audio!, '/work/audios/morning.ogg')
  await writeAudio(data.noon.audio!, '/work/audios/noon.ogg')
  await writeAudio(data.night.audio!, '/work/audios/night.ogg')
  await writeAudio(data.neglect.audio!, '/work/audios/neglect.ogg')

  for (let i = 0; i < data.clickItems.length; i++) {
    await writeAudio(data.clickItems[i].audio!, `/work/audios/click${i + 1}.ogg`)
  }

  const safeName = data.name.replace(/[<>:"/\\|?*]/g, '_')
  const archivePath = `/out/${safeName}.7z`
  js7z.FS.mkdir('/out')

  onProgress?.('正在压缩为 .7z 格式...')

  return new Promise<void>((resolve, reject) => {
    let resolved = false

    js7z.onExit = (exitCode: number) => {
      if (resolved) return
      resolved = true

      if (exitCode !== 0) {
        reject(new Error(`7z 压缩失败，退出码: ${exitCode}`))
        return
      }

      try {
        onProgress?.('正在生成下载...')
        const archiveData = js7z.FS.readFile(archivePath, { encoding: 'binary' })
        const blob = new Blob([new Uint8Array(archiveData)], { type: 'application/x-7z-compressed' })
        const url = URL.createObjectURL(blob)

        const a = document.createElement('a')
        a.href = url
        a.download = `${safeName}.7z`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)

        setTimeout(() => URL.revokeObjectURL(url), 5000)

        resolve()
      } catch (err) {
        reject(new Error(`读取压缩文件失败: ${err}`))
      }
    }

    try {
      onProgress?.('正在执行 7z 压缩命令...')
      js7z.callMain([
        'a',
        '-t7z',
        '-m0=LZMA2',
        '-mx=5',
        archivePath,
        '/work/*',
      ])
    } catch (err) {
      reject(new Error(`启动压缩失败: ${err}`))
    }
  })
}
