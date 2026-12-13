import type { NutrientKey } from './nutrients'
import type { Ingredient } from './recipe'

/** `complete: false` betekent: het echte bedrag is minstens `amount`. */
export interface NutrientValue {
  amount: number
  complete: boolean
}

/** Ontbreekt een voedingsstof, dan is de waarde onbekend (niet 0). */
export type Nutrients = Partial<Record<NutrientKey, NutrientValue>>

/** 'nevo' staat nog in oude logregels en kopieën; nieuwe producten komen uit 'bls'. */
export type Source = 'bls' | 'nevo' | 'off' | 'own'
export type BaseUnit = 'g' | 'ml'
export type PrepState = 'raw' | 'prepared' | 'na'

export const SOURCE_LABELS: Record<Source, string> = {
  bls: 'BLS',
  nevo: 'NEVO',
  off: 'Open Food Facts',
  own: 'Eigen invoer',
}

export const STATE_LABELS: Record<PrepState, string> = {
  raw: 'Rauw',
  prepared: 'Bereid',
  na: 'N.v.t.',
}

export interface Portion {
  name: string
  /** Hoeveelheid in de basiseenheid van het product (g of ml). */
  amount: number
}

export interface Recipe {
  ingredients: Ingredient[]
  /** Gewicht van het eindresultaat in gram. */
  finalWeight: number
  servings: number
}

export interface Product {
  id: string
  name: string
  brand: string
  barcode: string
  source: Source
  /** De voedingswaarden gelden per 100 van deze eenheid. */
  basis: BaseUnit
  /** Gram per ml, alleen als die bekend is. */
  density?: number
  state: PrepState
  nutrients: Nutrients
  portions: Portion[]
  /** Versie (BLS) of ophaaldatum (Open Food Facts). */
  sourceVersion?: string
  /** Stoffen die er in heel kleine hoeveelheden in zitten. */
  traces?: NutrientKey[]
  synonym?: string
  /** Opmerking over de gegevens, bijv. wat niet is overgenomen. */
  note?: string
  /** Alleen bij eigen recepten. */
  recipe?: Recipe
  /** Alleen bij producten van een ander: wie hem toevoegde. */
  sharedBy?: string
  /** Alleen bij gedeelde producten en kopieën: de foto die erbij hoort. */
  photo?: string
  updatedAt: string
}
