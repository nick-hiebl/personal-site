import { Vector } from '../../core/Vector'
import { IntCoord } from '../core/IntCoord'
import { nextEntityId } from '../entities/entity-id'
import type { Item, ItemType } from '../items/types'
import { Settings } from '../settings/Settings'
import { BUNDLE_SIZE, CELL_SIZE } from '../world/constants'

import type { Assignment, Buildable, Droppable } from './types'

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

	stored: number
	assignments: Assignment[]
	clearTime: number

	constructor() {
		this.id = nextEntityId()
		this.stored = 0
		this.assignments = []
		this.clearTime = 0
	}

	accepts(item: ItemType): boolean {
		return item === 'fruit' || item === '*'
	}

	wants() {
		return 'fruit'
	}

	available(): number {
		const totalAssigned = this.assignments.reduce(
			(total, a) => total + a.remaining,
			0,
		)

		return Math.max(
			0,
			ExportStationSettings.capacity - this.stored - totalAssigned,
		)
	}

	update({ elapsedTime }: { elapsedTime: number }) {
		if (this.clearTime <= elapsedTime) {
			if (this.stored > 1) {
				this.stored -= 1
				this.clearTime += ExportStationSettings.clearRate
			} else if (this.stored === 1) {
				this.stored = 0
				this.clearTime = 0
			} else {
				this.clearTime = 0
			}
		} else {
			this.clearTime -= elapsedTime
		}
	}

	getDropOffset(): Vector {
		return new Vector(CELL_SIZE, CELL_SIZE)
	}

	assigned(id: number, type: ItemType): number {
		if (!this.accepts(type)) {
			console.warn('Non-matching assigned check!')
			return 0
		}

		const totalAssigned = this.assignments.reduce(
			(total, a) => (a.id === id ? total + a.remaining : total),
			0,
		)

		return totalAssigned
	}

	assign(id: number, itemCount: number): number {
		const assigned = this.assignments.reduce(
			(total, a) => total + a.remaining,
			0,
		)
		const available = Math.max(
			0,
			Math.min(ExportStationSettings.capacity - assigned, itemCount),
		)
		this.assignments.push({ id, remaining: available })
		return available
	}

	deposit(id: number, item: Item): void {
		if (!this.accepts(item.type)) {
			console.warn('Got a deposit of an un-accepted item type')
			return
		}

		this.stored += 1
		if (this.clearTime === 0) {
			this.clearTime = ExportStationSettings.clearRate
		}

		if (this.stored > ExportStationSettings.capacity) {
			console.error('Deposit brought us over capacity!')
			console.log(this.assignments)
		}

		// Do nothing for now
		const relevantAssignmentIndex = this.assignments.findIndex(
			(a) => a.id === id,
		)

		if (relevantAssignmentIndex === -1) {
			console.warn('Got a deposit without a corresponding assignment')
			return
		}

		const relevantAssignment = this.assignments[relevantAssignmentIndex]

		relevantAssignment.remaining -= 1

		if (relevantAssignment.remaining <= 0) {
			this.assignments.splice(relevantAssignmentIndex, 1)
		}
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

		ctx.fillStyle = '#00000033'
		ctx.beginPath()
		ctx.moveTo(CELL_SIZE, CELL_SIZE)
		ctx.arc(
			CELL_SIZE,
			CELL_SIZE,
			CELL_SIZE,
			0,
			(2 * Math.PI * this.stored) / ExportStationSettings.capacity,
		)
		ctx.fill()
	}
}

class ExportStationSettingsC extends Settings {
	cost: number
	capacity: number
	clearRate: number

	constructor() {
		super('ExportStation')
		this.cost = 100
		this.capacity = 6
		this.clearRate = 1_000
	}
}

export const ExportStationSettings = new ExportStationSettingsC()
