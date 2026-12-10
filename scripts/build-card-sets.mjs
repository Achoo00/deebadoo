import { copyFile, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const ENABLED_CARD_SET_NAMES = ['Legend of Blue Eyes White Dragon']

const SOURCE_DIR = 'data/ygoprodeck'
const OUTPUT_DIR = 'public/card-sets'
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']

const safeFileName = (value) => value.replace(/[^a-z0-9-]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()

async function findLocalImage(cardId) {
  for (const extension of IMAGE_EXTENSIONS) {
    const path = join(SOURCE_DIR, 'images', `${cardId}${extension}`)
    try {
      await stat(path)
      return path
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  }
  return null
}

export async function buildCardSets({
  sourceDir = SOURCE_DIR,
  outputDir = OUTPUT_DIR,
  enabledSetNames = ENABLED_CARD_SET_NAMES,
} = {}) {
  const sourcePath = join(sourceDir, 'cards.json')
  try {
    await stat(sourcePath)
  } catch (error) {
    if (error?.code === 'ENOENT') {
      try {
        await stat(join(outputDir, 'catalog.json'))
        console.log(`Using checked-in generated card sets because ${sourcePath} is unavailable.`)
        return { setCount: 0, cardCount: 0, reused: true }
      } catch {
        throw new Error(`Card source data is missing at ${sourcePath}; run npm run download-cards first.`)
      }
    }
    throw error
  }
  const raw = JSON.parse(await readFile(sourcePath, 'utf8'))
  if (!Array.isArray(raw?.data)) throw new Error(`Invalid YGOPRODeck card data at ${sourcePath}.`)

  const grouped = new Map()
  for (const card of raw.data) {
    if (!Number.isSafeInteger(card.id) || typeof card.name !== 'string') continue
    for (const printing of card.card_sets ?? []) {
      if (!enabledSetNames.includes(printing.set_name)) continue
      if (typeof printing.set_code !== 'string' || typeof printing.set_rarity !== 'string') continue
      const key = printing.set_name
      if (!grouped.has(key)) grouped.set(key, new Map())
      const id = `${card.id}:${printing.set_code}:${printing.set_rarity}`
      grouped.get(key).set(id, { card, printing })
    }
  }

  const outputRoot = outputDir
  const stagingRoot = await mkdtemp(join(dirname(outputRoot), '.card-sets-'))
  const imageOutput = join(stagingRoot, 'images')
  await mkdir(imageOutput, { recursive: true })

  const sets = []
  for (const setName of enabledSetNames) {
    const entries = [...(grouped.get(setName)?.entries() ?? [])]
    if (entries.length === 0) throw new Error(`No printings found for enabled set "${setName}".`)
    const cards = []
    const copiedImages = new Set()
    for (const [id, { card, printing }] of entries) {
      const imagePath = await findLocalImage(card.id)
      if (!imagePath) throw new Error(`Missing local artwork for ${card.name} (${card.id}) in ${setName}.`)
      const imageName = basename(imagePath)
      if (!copiedImages.has(imageName)) {
        await copyFile(imagePath, join(imageOutput, imageName))
        copiedImages.add(imageName)
      }
      const sourceImage = card.card_images?.[0]
      cards.push({
        id,
        name: card.name,
        setName,
        setCode: printing.set_code,
        rarity: printing.set_rarity,
        type: card.type ?? 'Card',
        source: 'ygoprodeck',
        sourceUrl: card.ygoprodeck_url,
        imageUrl: `/card-sets/images/${imageName}`,
        artworkUrl: sourceImage?.image_url,
        description: card.desc,
        atk: card.atk,
        def: card.def,
        level: card.level,
        attribute: card.attribute,
        race: card.race,
        edition: 'unknown',
      })
    }
    const setCode = setName === 'Legend of Blue Eyes White Dragon' ? 'LOB' : safeFileName(setName)
    const bannerId = setCode === 'LOB' ? 'lob-starter' : `set-${safeFileName(setName)}`
    sets.push({ id: bannerId, name: setName, setCode, cardCount: cards.length, cards })
  }

  await writeFile(join(stagingRoot, 'catalog.json'), `${JSON.stringify({ version: 1, sets }, null, 2)}\n`)
  await rm(outputRoot, { recursive: true, force: true })
  await rename(stagingRoot, outputRoot)
  return { setCount: sets.length, cardCount: sets.reduce((sum, set) => sum + set.cardCount, 0) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  buildCardSets().then(({ setCount, cardCount }) => {
    console.log(`Built ${setCount} card set(s) with ${cardCount} printings in ${OUTPUT_DIR}.`)
  }).catch((error) => {
    console.error(`Could not build card sets: ${error.message}`)
    process.exitCode = 1
  })
}
