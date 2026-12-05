import { describe, expect, it } from 'vitest'
import pkg from '../package.json'
import { APP_VERSION, CHANGELOG, compareVersions, releasesSince, shortVersion } from './version'

describe('версия', () => {
  it('берётся из package.json', () => {
    expect(APP_VERSION).toBe(pkg.version)
  })

  it('для текущей версии есть «Что нового»', () => {
    expect(CHANGELOG[0]!.version).toBe(APP_VERSION)
    expect(CHANGELOG[0]!.items.length).toBeGreaterThan(0)
  })

  it('compareVersions сравнивает числа, а не строки', () => {
    expect(compareVersions('0.10.0', '0.9.0')).toBeGreaterThan(0)
    expect(compareVersions('0.1.0', '0.1')).toBe(0)
    expect(compareVersions('0.1.0', '0.2.0')).toBeLessThan(0)
  })

  it('shortVersion', () => {
    expect(shortVersion('0.1.0')).toBe('0.1')
    expect(shortVersion('1.2.3')).toBe('1.2.3')
  })

  it('releasesSince показывает только новое', () => {
    expect(releasesSince(null)).toEqual([CHANGELOG[0]])
    expect(releasesSince(APP_VERSION)).toEqual([])
    expect(releasesSince('0.0.1').length).toBe(CHANGELOG.length)
  })
})
