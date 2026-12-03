import type { Vector } from '../../core/Vector'
import type { IntCoord } from '../core/IntCoord'
import type { Item, ItemType } from '../items/types'

export interface Collectable {
    position: Vector
    id: number
    chunk: IntCoord
    update(args: { elapsedTime: number }): void
    harvest(id: number): Item
    available(id: number, desiredCount: number): number
    assign(id: number, desiredCount: number): void
    stillAssigned(id: number): number
    draw(ctx: CanvasRenderingContext2D): void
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
