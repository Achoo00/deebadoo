import { access, mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname, extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const API_URL = 'https://db.ygoprodeck.com/api/v7/cardinfo.php'
const IMAGE_HOST = 'images.ygoprodeck.com'
const REQUEST_INTERVAL_MS = 250
const MAX_ATTEMPTS = 4

const sleep = (milliseconds) => new Promise((resolvePromise) => setTimeout(resolvePromise, milliseconds))

export function createRateLimitedFetch(
  fetchImpl = fetch,
  { intervalMs = REQUEST_INTERVAL_MS, sleepImpl = sleep, now = Date.now } = {},
) {
  let nextRequestAt = 0

  return async (url, options) => {
    const delay = Math.max(0, nextRequestAt - now())
    if (delay > 0) await sleepImpl(delay)
    nextRequestAt = now() + intervalMs
    return fetchImpl(url, options)
  }
}

function retryAfterMilliseconds(value) {
  if (!value) return null
  const seconds = Number(value)
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000)
  const date = Date.parse(value)
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now())
}

async function fetchWithRetry(url, { request, sleepImpl, logger }) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let response
    try {
      response = await request(url, { redirect: 'error' })
    } catch (error) {
      if (attempt === MAX_ATTEMPTS) {
        throw new Error(`Request failed after ${MAX_ATTEMPTS} attempts: ${url}`, { cause: error })
      }
      const delay = 1000 * 2 ** (attempt - 1)
      logger.warn(`Request error; retrying in ${delay}ms (${attempt}/${MAX_ATTEMPTS - 1}): ${url}`)
      await sleepImpl(delay)
      continue
    }

    if (response.ok) return response
    if (![429, 500, 502, 503, 504].includes(response.status)) {
      throw new Error(`Request failed with HTTP ${response.status}: ${url}`)
    }
    if (attempt === MAX_ATTEMPTS) {
      throw new Error(`Request failed with HTTP ${response.status} after ${MAX_ATTEMPTS} attempts: ${url}`)
    }

    const delay = retryAfterMilliseconds(response.headers.get('retry-after')) ?? 1000 * 2 ** (attempt - 1)
    logger.warn(`HTTP ${response.status}; retrying in ${delay}ms (${attempt}/${MAX_ATTEMPTS - 1}): ${url}`)
    await sleepImpl(delay)
  }
  throw new Error(`Request failed after ${MAX_ATTEMPTS} attempts: ${url}`)
}

async function exists(filePath) {
  try {
    await access(filePath)
    return true
  } catch (error) {
    if (error?.code === 'ENOENT') return false
    throw error
  }
}

async function writeAtomically(filePath, contents) {
  const temporaryPath = `${filePath}.part`
  await writeFile(temporaryPath, contents)
  await rename(temporaryPath, filePath)
}

function primaryImageUrl(card) {
  const imageUrl = card.card_images?.[0]?.image_url
  if (typeof imageUrl !== 'string') return null

  const parsedUrl = new URL(imageUrl)
  if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== IMAGE_HOST) {
    throw new Error(`Unexpected YGOPRODeck image URL for card ${card.id}: ${imageUrl}`)
  }
  const extension = extname(parsedUrl.pathname).toLowerCase()
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(extension)) {
    throw new Error(`Unsupported image format for card ${card.id}: ${imageUrl}`)
  }
  return { url: parsedUrl.href, extension }
}

export async function downloadCatalog({
  outputDir = 'data/ygoprodeck',
  fetchImpl = fetch,
  intervalMs = REQUEST_INTERVAL_MS,
  sleepImpl = sleep,
  logger = console,
} = {}) {
  const destination = resolve(outputDir)
  const imageDir = join(destination, 'images')
  await mkdir(imageDir, { recursive: true })

  const request = createRateLimitedFetch(fetchImpl, { intervalMs, sleepImpl })
  const apiResponse = await fetchWithRetry(API_URL, { request, sleepImpl, logger })
  const catalog = await apiResponse.json()
  if (!Array.isArray(catalog?.data) || catalog.data.length === 0) {
    throw new Error('YGOPRODeck returned an empty or invalid card catalog.')
  }
  await writeAtomically(join(destination, 'cards.json'), `${JSON.stringify(catalog, null, 2)}\n`)

  let downloaded = 0
  let skipped = 0
  let withoutArtwork = 0

  for (let index = 0; index < catalog.data.length; index++) {
    const card = catalog.data[index]
    if (!Number.isSafeInteger(card.id) || card.id < 1) {
      throw new Error(`YGOPRODeck returned an invalid card ID at catalog index ${index}.`)
    }
    const image = primaryImageUrl(card)
    if (!image) {
      withoutArtwork++
      continue
    }

    const imagePath = join(imageDir, `${card.id}${image.extension}`)
    if (await exists(imagePath)) {
      skipped++
      continue
    }

    const response = await fetchWithRetry(image.url, { request, sleepImpl, logger })
    const contents = Buffer.from(await response.arrayBuffer())
    if (contents.length === 0) throw new Error(`YGOPRODeck returned an empty image for card ${card.id}.`)
    await writeAtomically(imagePath, contents)
    downloaded++

    if ((index + 1) % 100 === 0 || index + 1 === catalog.data.length) {
      logger.log(`Processed ${index + 1}/${catalog.data.length} cards.`)
    }
  }

  logger.log(`Saved ${catalog.data.length} cards to ${join(destination, 'cards.json')}.`)
  logger.log(`Images: ${downloaded} downloaded, ${skipped} already present, ${withoutArtwork} without artwork.`)
  return { cardCount: catalog.data.length, downloaded, skipped, withoutArtwork }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  downloadCatalog().catch((error) => {
    console.error(`YGOPRODeck download failed: ${error.message}`)
    process.exitCode = 1
  })
}
