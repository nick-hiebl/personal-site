import type { Vector } from '../../core/Vector'
import type { IntCoord } from '../core/IntCoord'
import type { Item, ItemType } from '../items/types'

export interface Collectable {
    position: Vector
    id: number
    chunk: IntCoord
    ready: boolean
    update(args: { elapsedTime: number }): void
    harvest(): Item
    available: boolean
    assign(id: number): void
}

export interface Droppable {
    id: number
    accepts(type: ItemType): boolean
    hasRoom(type: ItemType): boolean
    deposit(item: Item): void
}

export type Buildable = {
	id: number
	type: string
	draw(ctx: CanvasRenderingContext2D): void
}
