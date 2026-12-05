import { describe, expect, it } from 'vitest'
import { amountToInput, formatManat, formatNumber, formatSigned, formatUsd, parseAmount } from './money'

// Intl ставит между разрядами неразрывный пробел; в тестах заменяем его на обычный
const plain = (s: string) => s.replace(/[  ]/g, ' ')

describe('parseAmount', () => {
  it('понимает целые, запятую и точку', () => {
    expect(parseAmount('120')).toBe(12000)
    expect(parseAmount('12,5')).toBe(1250)
    expect(parseAmount('12.50')).toBe(1250)
    expect(parseAmount('0,05')).toBe(5)
    expect(parseAmount('12,')).toBe(1200)
  })

  it('пропускает пробелы между разрядами', () => {
    expect(parseAmount('1 240')).toBe(124000)
    expect(parseAmount(' 305,13 ')).toBe(30513)
  })

  it('отказывает в мусоре, минусе и лишних знаках', () => {
    expect(parseAmount('')).toBeNull()
    expect(parseAmount('abc')).toBeNull()
    expect(parseAmount('-5')).toBeNull()
    expect(parseAmount('1,234')).toBeNull()
    expect(parseAmount('1,2,3')).toBeNull()
  })

  it('ноль разбирается: его проверяет уже форма', () => {
    expect(parseAmount('0')).toBe(0)
  })

  it('без ошибок округления: 0,1 + 0,2 = 0,3', () => {
    expect(parseAmount('0,1')! + parseAmount('0,2')!).toBe(parseAmount('0,3'))
  })
})

describe('amountToInput', () => {
  it('возвращает текст для поля ввода', () => {
    expect(amountToInput(124000)).toBe('1240')
    expect(amountToInput(12350)).toBe('123,50')
    expect(amountToInput(5)).toBe('0,05')
  })
})

describe('formatNumber и formatManat', () => {
  it('целые без копеек, дробные с двумя знаками', () => {
    expect(plain(formatNumber(124000))).toBe('1 240')
    expect(plain(formatNumber(12350))).toBe('123,50')
    expect(plain(formatManat(30513))).toBe('305,13 ман')
  })

  it('минус — типографский', () => {
    expect(plain(formatNumber(-30000))).toBe('−300')
  })

  it('знак у записи', () => {
    expect(plain(formatSigned(12000, 'expense'))).toBe('−120')
    expect(plain(formatSigned(50000, 'income'))).toBe('+500')
  })
})

describe('formatUsd', () => {
  it('считает по курсу 18', () => {
    expect(plain(formatUsd(360000))).toBe('≈ $200')
    expect(plain(formatUsd(5000))).toBe('≈ $2,78')
    expect(plain(formatUsd(-36000))).toBe('≈ −$20')
  })
})
