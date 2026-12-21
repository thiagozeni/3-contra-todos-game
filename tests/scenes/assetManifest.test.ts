import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

// O manifesto só usa o Phaser como tipo; o stub evita carregar o runtime no Node.
vi.mock('phaser', () => ({ default: {} }))
vi.mock('../../src/utils/iosVideo', () => ({ isNativeApp: () => false }))

import { loadCriticalAssets, loadGameplayAssets } from '../../src/scenes/assetManifest'

const PUBLIC = resolve(__dirname, '../../public')

function collectUrls(): string[] {
  const urls: string[] = []
  const add = (_key: string, url: string | string[]) => { urls.push(...[url].flat()) }
  const missing = { exists: () => false }
  const scene = {
    textures: missing,
    cache: { audio: missing, video: missing },
    load: { image: add, spritesheet: add, audio: add, video: add },
  }
  loadCriticalAssets(scene as never)
  loadGameplayAssets(scene as never)
  return urls
}

describe('assetManifest', () => {
  const urls = collectUrls()

  it('todo asset carregado existe em public/', () => {
    expect(urls.length).toBeGreaterThan(100)
    expect(urls.filter(u => !existsSync(resolve(PUBLIC, u)))).toEqual([])
  })

  it('toda folha de chefão em public/ é carregada pelo jogo', () => {
    const files = readdirSync(resolve(PUBLIC, 'sprites/bosses')).filter(f => f.endsWith('.png'))
    expect(files.filter(f => !urls.includes(`sprites/bosses/${f}`))).toEqual([])
  })
})
