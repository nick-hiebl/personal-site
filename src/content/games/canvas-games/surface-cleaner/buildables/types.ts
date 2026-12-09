import type { Item, ItemType } from '../items/types'

export type Buildable = {
	id: number
	type: BuildableStructure
	draw(ctx: CanvasRenderingContext2D): void
	delete(): void
	isAlive(): boolean
	isDroppable?: boolean
}

export type BuildableStructure = 'silo' | 'store' | 'export-station'

export interface Droppable extends Buildable {
	id: number
	accepts(type: ItemType): boolean
	hasRoom(type: ItemType): boolean
	deposit(item: Item): void
	isAlive(): boolean
	isDroppable: true
}

export const isDroppable = (b: Buildable): b is Droppable => {
	return !!b.isDroppable
}
