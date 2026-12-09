import { IntCoord } from '../core/IntCoord'
import { nextEntityId } from '../entities/entity-id'
import type { Item, ItemType } from '../items/types'
import { Settings } from '../settings/Settings'
import { BUNDLE_SIZE, CELL_SIZE } from '../world/constants'

import type { Buildable, Droppable } from './types'

const getStationCells = (): IntCoord[] => {
	const left = Math.floor(BUNDLE_SIZE / 2) - 1

	return [
		new IntCoord(left, left),
		new IntCoord(left + 1, left),
		new IntCoord(left, left + 1),
		new IntCoord(left + 1, left + 1),
	]
}

export const STATION_CELLS: IntCoord[] = getStationCells()

export class ExportStation implements Buildable, Droppable {
	id: number
	type: 'export-station' = 'export-station'
	readonly isDroppable = true

	private alive: boolean = true

	constructor() {
		this.id = nextEntityId()
	}

	accepts(item: ItemType): boolean {
		return item === 'fruit'
	}

	hasRoom(type: ItemType): boolean {
		return type === 'fruit'
	}

	deposit(item: Item): void {
		// Do nothing for now
	}

	delete(): void {
		this.alive = false
	}

	isAlive(): boolean {
		return this.alive
	}

	draw(ctx: CanvasRenderingContext2D) {
		ctx.fillStyle = 'green'
		ctx.beginPath()
		ctx.arc(CELL_SIZE, CELL_SIZE, CELL_SIZE, 0, 2 * Math.PI)
		ctx.fill()
	}
}

class ExportStationSettingsC extends Settings {
	cost: number

	constructor() {
		super('ExportStation')
		this.cost = 100
	}
}

export const ExportStationSettings = new ExportStationSettingsC()
