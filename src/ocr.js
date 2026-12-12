import { createWorker, OEM, PSM } from 'tesseract.js'

// The engine, its core and the English model are served by this host, so the page never asks a
// CDN for them and the screenshot never leaves the browser.
const asset = name => new URL('/ocr/' + name, location.href).href
let engine = null

function start() {
  if (!engine) {
    engine = createWorker('eng', OEM.LSTM_ONLY, {
      workerPath: asset('worker.min.js'),
      corePath: asset('tesseract-core-simd-lstm.wasm.js'),
      langPath: asset(''),
      workerBlobURL: false,
      errorHandler: () => {}
    })
      .then(async w => { await w.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK }); return w })
      .catch(() => { engine = null; throw Error('截图识别组件加载失败，请手动输入 ID') })
  }
  return engine
}

// The ID is the last thing on its line, and the colon in front of it is often read as a digit,
// so the last run of 19 or more digits is the ID with at most a stray digit in front of it.
export function pickId(text) {
  const runs = String(text).match(/\d{19,}/g)
  return runs ? runs[runs.length - 1].slice(-19) : ''
}

// Only a tall portrait screenshot is cropped: the ID line sits near the bottom, so the bottom
// fifth is enough and is several times faster. A screenshot the player already cropped is short,
// and cutting a fifth off it would remove the ID line.
export function cropBox(w, h) {
  if (h / w < 1.5) return null
  const top = Math.round(h * 0.8)
  return { top, height: h - top }
}

export async function scan(file) {
  const img = await createImageBitmap(file)
  try {
    const w = img.width, h = img.height
    if (h > 9000) throw Error('请先裁剪战报截图')
    const read = async box => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = box ? box.height : h
      c.getContext('2d').drawImage(img, 0, box ? -box.top : 0)
      const { data } = await (await start()).recognize(c)
      return pickId(data.text)
    }
    // The crop is only a shortcut: when it finds no ID the whole screenshot is read.
    const cut = cropBox(w, h)
    let id = cut ? await read(cut) : ''
    if (!id) id = await read(null)
    if (!id) throw Error('没有识别到 19 位 ID，请使用含底部编号的完整竖屏战报截图或手动输入')
    return id
  } finally {
    img.close()
  }
}
