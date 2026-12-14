import { lerp } from '../../core/animation'
import type { SurfaceCleanerGame } from '../game'
import type { Item, ItemType } from '../items/types'
import { SiloSettings } from '../settings/SiloSettings'
import { CELL_SIZE } from '../world/constants'

import { nextEntityId } from '../entities/entity-id'

import type { Assignment, Buildable, Droppable } from './types'

const ACTIVITY_RADIUS = 40

export class Silo implements Buildable, Droppable {
	store: number

	id: number
	type: 'silo' = 'silo'
	clearTime: number
	payloadTime: number
	storeBeforePayload: number
	private alive: boolean = true
	readonly isDroppable = true
	assignments: Assignment[]

	constructor() {
		this.store = 0

		this.id = nextEntityId()

		this.clearTime = 0
		this.payloadTime = 0
		this.storeBeforePayload = 0
		this.assignments = []
	}

	accepts(item: ItemType): boolean {
		return true
	}

	wants() {
		return '*'
	}

	available(): number {
		const assigned = this.assignments.reduce(
			(total, a) => total + a.remaining,
			0,
		)
		return Math.max(0, SiloSettings.storeCap - assigned)
	}

	assigned(id: number, type: ItemType): number {
		const assigned = this.assignments.reduce(
			(total, a) => (a.id === id ? total + a.remaining : total),
			0,
		)
		return assigned
	}

	assign(id: number, itemCount: number): number {
		const assigned = this.assignments.reduce(
			(total, a) => (a.id === id ? total + a.remaining : total),
			0,
		)
		const available = Math.max(
			0,
			Math.min(SiloSettings.storeCap - assigned, itemCount),
		)
		this.assignments.push({ id, remaining: available })
		return available
	}

	// hasRoom(type: ItemType): boolean {
	// 	return true
	// }

	deposit(id: number, item: Item): void {
		// Do nothing for now
		if (!this.accepts(item.type)) {
			console.warn('Got a deposit of an un-accepted item type')
			return
		}

		this.store += 1
		if (this.clearTime === 0) {
			this.clearTime = SiloSettings.transferRate
		}

		if (this.store > SiloSettings.storeCap) {
			console.error('Deposit brought us over capacity!')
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

	update({
		elapsedTime,
		game,
	}: {
		elapsedTime: number
		game: SurfaceCleanerGame
	}) {
		if (this.store > 0) {
			const sellAmount = Math.min(
				elapsedTime * game.sellRate * SiloSettings.sellFraction,
				this.store,
			)

			this.store -= sellAmount
			game.money += (sellAmount * game.conversionRate) / 1000
		}

		if (this.payloadTime > 0) {
			this.payloadTime -= elapsedTime
			return
		}
	}

	triggerAnimation(adding: number) {
		if (this.payloadTime > 0) {
			throw Error('Triggered animation on Silo already mid-animation')
		}

		this.storeBeforePayload = this.store
		this.store += adding
		this.payloadTime = SiloSettings.payloadTime
	}

	draw(ctx: CanvasRenderingContext2D) {
		ctx.fillStyle = this.payloadTime > 0 ? '#660066' : 'purple'
		ctx.beginPath()
		ctx.arc(
			CELL_SIZE / 2,
			CELL_SIZE / 2,
			ACTIVITY_RADIUS / 2,
			0,
			2 * Math.PI,
		)
		ctx.fill()

		const progressFraction =
			this.payloadTime > 0
				? lerp(
						this.payloadTime / SiloSettings.payloadTime,
						this.store,
						this.storeBeforePayload,
					) / SiloSettings.storeCap
				: this.store / SiloSettings.storeCap

		ctx.fillStyle = '#00000044'
		ctx.beginPath()
		ctx.arc(
			CELL_SIZE / 2,
			CELL_SIZE / 2,
			ACTIVITY_RADIUS / 2.2,
			0,
			2 * Math.PI * progressFraction,
		)
		ctx.lineTo(CELL_SIZE / 2, CELL_SIZE / 2)
		ctx.fill()
	}
}
