import type { Vector } from '../../core/Vector'
import type { Collectable } from '../entities/types'
import type { SurfaceCleanerGame } from '../game'
import type { Item, ItemType } from '../items/types'

export type Buildable = {
	id: number
	type: BuildableStructure
	draw(ctx: CanvasRenderingContext2D): void
	delete(): void
	isAlive(): boolean
	isDroppable?: boolean
	update(args: { elapsedTime: number; game: SurfaceCleanerGame }): void
	isCollectable?(): boolean
}

export type BuildableStructure = 'silo' | 'store' | 'export-station' | 'factory'

export type CollectableBuildable = Omit<Buildable, 'isCollectable'> &
	Collectable & {
		isCollectable(): true
	}

export interface Droppable extends Buildable {
	id: number
	update(args: { elapsedTime: number; game: SurfaceCleanerGame }): void
	wants(): ItemType | '*'
	accepts(type: ItemType): boolean
	/**
	 * Returns the amount of space that is unassigned
	 */
	available(): number
	/**
	 * Returns the amount of space that is assigned to this specific user
	 */
	assigned(id: number, type: ItemType): number
	/**
	 * Should deposit a single item on behalf of the specific user
	 */
	deposit(id: number, item: Item): void
	assign(id: number, desiredCount: number): number
	getDropOffset?(): Vector
	isAlive(): boolean
	isDroppable: true
}

export type Assignment = {
	id: number
	remaining: number
}

export const isDroppable = (b: Buildable): b is Droppable => {
	return !!b.isDroppable
}

export const isCollectable = (e: Buildable): e is CollectableBuildable => {
	return e.isCollectable?.() ?? false
}
