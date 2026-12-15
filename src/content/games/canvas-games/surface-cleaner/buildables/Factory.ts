import { Vector } from '../../core/Vector'
import { nextEntityId } from '../entities/entity-id'
import type { Collectable } from '../entities/types'
import { drawItemAtCenter } from '../items/draw'
import type { Item, ItemType } from '../items/types'
import { Settings } from '../settings/Settings'
import { CELL_SIZE } from '../world/constants'

import type { Assignment, Droppable } from './types'

export class Factory
	implements Omit<Collectable, 'position' | 'chunk'>, Droppable
{
	id: number
	type: 'factory' = 'factory'
	readonly isDroppable = true

	private alive: boolean = true

	outputReady: number
	outAssignments: Assignment[]

	inputReady: number
	inAssignments: Assignment[]

	processTime: number = 0

	constructor() {
		this.id = nextEntityId()
		this.outputReady = 0
		this.inputReady = 0
		this.outAssignments = []
		this.inAssignments = []
	}

	accepts(item: ItemType): boolean {
		return item === 'flower' || item == '*'
	}

	wants() {
		return 'flower'
	}

	produces(): ItemType {
		return 'fruit'
	}

	itemsAvailable(_id: number, type: ItemType, desiredCount: number): number {
		if (this.produces() !== type) {
			return 0
		}

		const assigned = this.outAssignments.reduce(
			(total, a) => total + a.remaining,
			0,
		)

		return Math.min(desiredCount, this.outputReady - assigned)
	}

	stillAssigned(id: number): number {
		return this.outAssignments
			.filter((a) => a.id === id)
			.reduce((total, a) => total + a.remaining, 0)
	}

	assignItems(id: number, type: ItemType, desiredCount: number): void {
		if (this.produces() !== type) {
			return
		}

		const ready = this.itemsAvailable(id, type, desiredCount)
		this.outAssignments.push({
			id,
			remaining: Math.min(ready, desiredCount),
		})
	}

	update({ elapsedTime }: { elapsedTime: number }) {
		if (this.inputReady === 0) {
			this.processTime = 0
			return
		}

		this.processTime -= elapsedTime
		if (this.processTime <= 0) {
			if (this.outputReady < FactorySettings.outputCap) {
				this.processTime = FactorySettings.processRate
				this.inputReady -= 1
				this.outputReady += 1
			} else {
				this.processTime = 0
			}
		}
	}

	available(): number {
		const inAssigned = this.inAssignments.reduce(
			(total, a) => total + a.remaining,
			0,
		)

		return FactorySettings.inputCap - inAssigned - this.inputReady
	}

	assigned(id: number, type: ItemType): number {
		if (this.wants() !== type && this.wants() !== '*' && type !== '*') {
			console.warn('Non-matching assigned check!', type)
			return 0
		}

		return this.inAssignments
			.filter((a) => a.id === id)
			.reduce((total, a) => total + a.remaining, 0)
	}

	assign(id: number, desiredCount: number): number {
		const assigned = this.inAssignments.reduce(
			(total, a) => total + a.remaining,
			0,
		)

		const available = Math.max(
			0,
			Math.min(FactorySettings.inputCap - assigned, desiredCount),
		)

		this.inAssignments.push({ id, remaining: available })
		return available
	}

	deposit(id: number, item: Item): void {
		if (!this.accepts(item.type)) {
			console.warn('Got a deposit of an un-accepted item type')
			return
		}

		this.inputReady += 1
		if (this.processTime === 0) {
			this.processTime = FactorySettings.processRate
		}

		if (this.inputReady > FactorySettings.inputCap) {
			console.error('Deposit brought us over capacity!')
			console.log(this.inAssignments)
		}

		const relevantAssignmentIndex = this.inAssignments.findIndex(
			(a) => a.id === id,
		)

		if (relevantAssignmentIndex === -1) {
			console.warn('Got a deposit without a corresponding assignment')
			return
		}

		const relevantAssignment = this.inAssignments[relevantAssignmentIndex]

		relevantAssignment.remaining -= 1

		if (relevantAssignment.remaining <= 0) {
			this.inAssignments.splice(relevantAssignmentIndex, 1)
		}
	}

	harvest(id: number): Item {
		const assignmentIndex = this.outAssignments.findIndex(
			(a) => a.id === id,
		)

		if (assignmentIndex === -1) {
			throw Error('Non-requesting user harvested')
		}

		const assignment = this.outAssignments[assignmentIndex]

		assignment.remaining -= 1
		this.outputReady -= 1

		if (assignment.remaining === 0) {
			this.outAssignments.splice(assignmentIndex, 1)
		}

		return {
			type: 'fruit',
		}
	}

	delete(): void {
		this.alive = false
	}

	isAlive(): boolean {
		return this.alive
	}

	draw(ctx: CanvasRenderingContext2D) {
		ctx.fillStyle = '#ff00aa'
		ctx.beginPath()
		ctx.arc(CELL_SIZE / 2, CELL_SIZE / 2, CELL_SIZE / 2, 0, 2 * Math.PI)
		ctx.fill()

		ctx.fillStyle = '#00000088'
		ctx.beginPath()
		ctx.moveTo(CELL_SIZE / 4, CELL_SIZE / 2)
		ctx.arc(
			CELL_SIZE / 4,
			CELL_SIZE / 2,
			CELL_SIZE / 4.5,
			0,
			(2 * Math.PI * this.inputReady) / FactorySettings.inputCap,
		)
		ctx.fill()

		ctx.fillStyle = '#00000088'
		ctx.beginPath()
		ctx.moveTo((3 * CELL_SIZE) / 4, CELL_SIZE / 2)
		ctx.arc(
			(3 * CELL_SIZE) / 4,
			CELL_SIZE / 2,
			CELL_SIZE / 4.5,
			0,
			(2 * Math.PI * this.outputReady) / FactorySettings.outputCap,
		)
		ctx.fill()

		if (this.outputReady > 0) {
			ctx.fillStyle = '#ffffffcc'
			ctx.beginPath()
			ctx.arc(
				(3 * CELL_SIZE) / 4,
				CELL_SIZE / 2,
				CELL_SIZE / 8,
				0,
				2 * Math.PI,
			)
			ctx.fill()
			drawItemAtCenter(
				ctx,
				new Vector((3 * CELL_SIZE) / 4, CELL_SIZE / 2),
				'fruit',
			)
		}
	}

	isCollectable(): true {
		return true
	}
}

class FactorySettingsC extends Settings {
	inputCap: number
	outputCap: number = 10
	processRate: number = 500
	cost: number = 13

	constructor() {
		super('Factory')
		this.inputCap = 10
	}
}

export const FactorySettings = new FactorySettingsC()
