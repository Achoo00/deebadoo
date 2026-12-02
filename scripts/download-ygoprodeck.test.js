import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRateLimitedFetch, downloadCatalog } from './download-ygoprodeck.mjs'

const temporaryDirectories = []

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })))
})

async function makeOutputDirectory() {
  const directory = await mkdtemp(join(tmpdir(), 'ygoprodeck-'))
  temporaryDirectories.push(directory)
  return directory
}

const catalog = {
  data: [
    { id: 123, name: 'Example', card_images: [
      { id: 123, image_url: 'https://images.ygoprodeck.com/images/cards/123.jpg' },
      { id: 456, image_url: 'https://images.ygoprodeck.com/images/cards/456.jpg' },
    ] },
    { id: 789, name: 'No artwork' },
  ],
}

describe('YGOPRODeck downloader', () => {
  it('spaces request starts by the configured minimum interval', async () => {
    let now = 0
    const delays = []
    const fetchImpl = vi.fn(async () => new Response('ok'))
    const request = createRateLimitedFetch(fetchImpl, {
      intervalMs: 250,
      now: () => now,
      sleepImpl: async (delay) => {
        delays.push(delay)
        now += delay
      },
    })

    await request('https://example.test/one')
    await request('https://example.test/two')

    expect(delays).toEqual([250])
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })

  it('stores the metadata and only each card primary image, and skips existing images on reruns', async () => {
    const outputDir = await makeOutputDirectory()
    const fetchImpl = vi.fn(async (url) => {
      if (url === 'https://db.ygoprodeck.com/api/v7/cardinfo.php') {
        return new Response(JSON.stringify(catalog), { status: 200 })
      }
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 })
    })
    const logger = { log: vi.fn(), warn: vi.fn() }
    const options = { outputDir, fetchImpl, intervalMs: 0, sleepImpl: vi.fn(), logger }

    await expect(downloadCatalog(options)).resolves.toMatchObject({
      cardCount: 2,
      downloaded: 1,
      skipped: 0,
      withoutArtwork: 1,
    })
    expect(JSON.parse(await readFile(join(outputDir, 'cards.json'), 'utf8'))).toEqual(catalog)
    expect(await readFile(join(outputDir, 'images/123.jpg'))).toEqual(Buffer.from([1, 2, 3]))
    expect(fetchImpl.mock.calls.map(([url]) => url)).toEqual([
      'https://db.ygoprodeck.com/api/v7/cardinfo.php',
      'https://images.ygoprodeck.com/images/cards/123.jpg',
    ])

    await expect(downloadCatalog(options)).resolves.toMatchObject({ downloaded: 0, skipped: 1 })
    expect(fetchImpl).toHaveBeenCalledTimes(3)
  })

  it('honors Retry-After for rate-limited responses', async () => {
    const outputDir = await makeOutputDirectory()
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response('slow down', {
        status: 429,
        headers: { 'Retry-After': '3' },
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify(catalog), { status: 200 }))
      .mockResolvedValueOnce(new Response(new Uint8Array([1]), { status: 200 }))
    const sleepImpl = vi.fn()

    await downloadCatalog({
      outputDir,
      fetchImpl,
      intervalMs: 0,
      sleepImpl,
      logger: { log: vi.fn(), warn: vi.fn() },
    })

    expect(sleepImpl).toHaveBeenNthCalledWith(1, 3000)
  })

  it('rejects image URLs outside the YGOPRODeck image host', async () => {
    const outputDir = await makeOutputDirectory()
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({
      data: [{
        id: 123,
        card_images: [{ image_url: 'https://example.test/123.jpg' }],
      }],
    }), { status: 200 }))

    await expect(downloadCatalog({ outputDir, fetchImpl, intervalMs: 0 }))
      .rejects.toThrow(/Unexpected YGOPRODeck image URL/)
  })
})
