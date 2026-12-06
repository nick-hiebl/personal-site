import type { Vector } from '../../core/Vector'
import type { IntCoord } from '../core/IntCoord'
import type { Item, ItemType } from '../items/types'

export interface Collectable {
    position: Vector
    id: number
    chunk: IntCoord
    update(args: { elapsedTime: number }): void
    /**
     * Should harvest a single item on behalf of the specific user
     */
    harvest(id: number): Item
    /**
     * Returns the number of unclaimed items available for the specific user
     */
    available(id: number, desiredCount: number): number
    /**
     * Claims 1-desiredCount items for the specific user
     */
    assign(id: number, desiredCount: number): void
    /**
     * Checks the number of items assigned to the specific user
     */
    stillAssigned(id: number): number
    draw(ctx: CanvasRenderingContext2D): void
}

export interface Droppable {
    id: number
    accepts(type: ItemType): boolean
    hasRoom(type: ItemType): boolean
    deposit(item: Item): void
    isAlive(): boolean
}

export type Buildable = {
    id: number
    type: string
    draw(ctx: CanvasRenderingContext2D): void
    delete(): void
	isAlive(): boolean
}
