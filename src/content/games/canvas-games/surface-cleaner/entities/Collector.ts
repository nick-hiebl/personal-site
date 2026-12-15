import { approach, Vector } from '../../core/Vector'
import { spritesheet } from '../assets'
import type { BuildGridWorld } from '../buildables/BuildGrid'
import { Factory } from '../buildables/Factory'
import { isCollectable, isDroppable, type Droppable } from '../buildables/types'
import type { ChunkWorld } from '../chunks/ChunkWorld'
import { EntityChunkWorld } from '../chunks/EntityChunkWorld'
import type { IntCoord } from '../core/IntCoord'
import { Rect } from '../core/Rect'
import type { CommonUpdate, SurfaceCleanerGame } from '../game'
import { drawItemAtCenter } from '../items/draw'
import type { Item } from '../items/types'
import { Settings } from '../settings/Settings'
import { BUNDLE_SCALE } from '../world/constants'

import { nextEntityId } from './entity-id'
import type { Collectable } from './types'

type Bundle = {
	angle: number
	velocity: number
	item: Item
}

type Target<Entity> = {
	pos: Vector
	entity: Entity
	waitTime: number
}

type Delivery = {
	collects: Target<Collectable>[]
	drop: Target<Droppable>
}

export class Collector {
	position: Vector
	id: number
	chunk: IntCoord

	cycleTimer: number = 0

	delivery: Delivery | undefined
	bundles: Bundle[]

	constructor(position: Vector, chunk: IntCoord) {
		this.position = position
		this.id = nextEntityId()
		this.chunk = chunk

		this.bundles = []
	}

	update({ elapsedTime, game }: CommonUpdate) {
		this.cycleTimer += elapsedTime

		let step: Vector | undefined
		let movementTarget: Vector | undefined

		const myPos = this.chunk.scale(game.collectors.scale).add(this.position)

		const delivery = this.delivery
		if (delivery) {
			if (delivery.collects.length > 0) {
				movementTarget = this.moveTo(
					myPos,
					delivery.collects[0],
					(target, relativePosition) => {
						if (target.entity.stillAssigned(this.id) === 0) {
							delivery.collects.splice(0, 1)
						} else if (target.waitTime <= elapsedTime) {
							const item = target.entity.harvest(this.id)
							target.waitTime = CollectorSettings.interactTime
							this.bundles.push({
								angle: Math.max(
									-Math.PI / 2,
									Math.min(
										relativePosition.x / 10,
										Math.PI / 2,
									),
								),
								velocity: 0,
								item,
							})
						} else {
							target.waitTime -= elapsedTime
						}
					},
				)
			} else {
				movementTarget = this.moveTo(myPos, delivery.drop, (target) => {
					if (target.waitTime <= elapsedTime) {
						const acceptedByTarget = (bundle: Bundle) =>
							delivery.drop.entity.accepts(bundle.item.type)

						const acceptingBundles =
							this.bundles.filter(acceptedByTarget)

						if (
							acceptingBundles.length === 0 ||
							delivery.drop.entity.assigned(this.id, '*') === 0
						) {
							this.delivery = undefined
						} else {
							const dropIndex =
								this.bundles.findIndex(acceptedByTarget)

							const [{ item }] = this.bundles.splice(dropIndex, 1)
							delivery.drop.entity.deposit(this.id, item)
							target.waitTime = CollectorSettings.interactTime
						}
					} else {
						target.waitTime -= elapsedTime
					}
				})
			}
		} else {
			this.delivery = this.findDelivery(
				myPos,
				game.collectables,
				game.buildGrid,
			)
		}

		if (movementTarget) {
			const distance = movementTarget.magnitude()

			const speed = Math.min((this.speed * elapsedTime) / 1000, distance)

			step = movementTarget.scale(speed / distance)
		}

		let velX = 0

		if (step) {
			this.position = this.position.add(step)
			velX = step.x
		}

		this.updateCarrying(velX, elapsedTime)
	}

	moveTo<T>(
		myPos: Vector,
		target: Target<T>,
		callback: (target: Target<T>, relativePosition: Vector) => void,
	): Vector | undefined {
		const relativePosition = target.pos.diff(myPos)

		const distance = relativePosition.magnitude()

		if (distance <= CollectorSettings.collectRadius) {
			callback(target, relativePosition)
		} else {
			return relativePosition
		}
	}

	get speed(): number {
		return CollectorSettings.speed * Math.exp(-0.04 * this.bundles.length)
	}

	findDelivery(
		myPos: Vector,
		collectGrid: ChunkWorld<Collectable[]>,
		buildGrid: BuildGridWorld,
	): Delivery | undefined {
		let delivery: Delivery | undefined
		let nConsidered = 0

		const nearbyRect = Rect.around(myPos, 200)

		buildGrid.findStructures(nearbyRect, isDroppable, (data) => {
			const { pos, buildable: droppable } = data

			const available = Math.min(
				droppable.available(),
				CollectorSettings.carryLimit,
			)

			if (available <= 0) {
				return
			}

			const pickupMaxDist = 200
			const pickupRect = Rect.around(pos, pickupMaxDist)

			let pickupSpot: Target<Collectable> | undefined
			let pickupDistance: number | undefined

			const processCollectable = (
				item: Collectable,
				position: Vector,
			) => {
				const canGetHere = item.itemsAvailable(
					this.id,
					droppable.wants(),
					available,
				)

				if (canGetHere <= 0) {
					return
				}

				const distance =
					pos.diff(position).magnitude() +
					myPos.diff(position).magnitude()

				if (
					pickupSpot === undefined ||
					pickupDistance === undefined ||
					pickupDistance > distance
				) {
					pickupSpot = {
						pos: position,
						entity: item,
						waitTime: CollectorSettings.interactTime,
					}
					pickupDistance = distance
				}
			}

			buildGrid.findStructures(nearbyRect, isCollectable, (data) => {
				processCollectable(data.buildable, data.pos)
			})

			collectGrid.iterate(pickupRect, (items, chunk) => {
				items.forEach((item) => {
					const pickupPos = chunk
						.scale(collectGrid.scale)
						.add(item.position)

					processCollectable(item, pickupPos)
				})
			})

			if (pickupDistance === undefined || !pickupSpot) {
				// Could not find anywhere to collect appropriate items
				return
			}

			// Evenly divide chances to re-roll job assignment
			if (!delivery || Math.random() > nConsidered / (nConsidered + 1)) {
				delivery = {
					collects: [pickupSpot],
					drop: {
						pos,
						entity: droppable,
						waitTime: CollectorSettings.interactTime,
					},
				}
			}
			nConsidered++
		})

		if (delivery) {
			const dropAvailable = Math.min(
				CollectorSettings.carryLimit,
				delivery.drop.entity.available(),
			)
			let collected = 0
			// let assigned = delivery.drop.entity.assign(this.id, CollectorSettings.carryLimit)
			let noneFrom: Target<Collectable> | undefined
			for (const target of delivery.collects) {
				if (collected >= dropAvailable) {
					noneFrom = target
					break
				}

				const available = target.entity.itemsAvailable(
					this.id,
					delivery.drop.entity.wants(),
					dropAvailable - collected,
				)
				target.entity.assignItems(
					this.id,
					delivery.drop.entity.wants(),
					available,
				)
				collected += available
			}

			if (noneFrom) {
				const noneIndex = delivery.collects.findIndex(
					(a) => a === noneFrom,
				)
				if (noneIndex >= 0) {
					delivery.collects = delivery.collects.slice(0, noneIndex)
				}
			}

			delivery.drop.entity.assign(this.id, collected)
		}

		return delivery
	}

	updateCarrying(velX: number, elapsedTime: number) {
		const acc = this.bundles.map(
			({ angle }) => (-velX * 0.33 - angle) * 0.2,
		)

		for (let i = 0; i < this.bundles.length; i++) {
			const myAngle = this.bundles[i].angle
			let netPush = 0

			for (let j = 0; j < this.bundles.length; j++) {
				if (i === j) {
					continue
				}

				const otherAngle = this.bundles[j].angle

				const dist2 = (myAngle - otherAngle) * (myAngle - otherAngle)

				netPush +=
					(Math.sign(myAngle - otherAngle) * 0.1) / (dist2 + 0.25)
			}

			acc[i] += netPush
		}

		for (let i = 0; i < this.bundles.length; i++) {
			this.bundles[i].velocity =
				approach(this.bundles[i].velocity, 0, 0.002 * elapsedTime) +
				acc[i] * elapsedTime * 0.02
			this.bundles[i].angle += this.bundles[i].velocity * elapsedTime
			this.bundles[i].angle = Math.max(
				-Math.PI / 2,
				Math.min(this.bundles[i].angle, Math.PI / 2),
			)
		}
	}

	draw(ctx: CanvasRenderingContext2D, topLeft: Vector, chunkScale: number) {
		ctx.fillStyle = 'blue'

		const p = this.position.add(this.chunk.scale(chunkScale)).diff(topLeft)

		ctx.drawImage(
			spritesheet,
			0,
			0,
			16,
			16,
			Math.round(p.x - CollectorSettings.size),
			Math.round(p.y - CollectorSettings.size),
			CollectorSettings.size * 2,
			CollectorSettings.size * 2,
		)

		for (const bundle of this.bundles) {
			const pos = p.add(
				new Vector(
					Math.sin(bundle.angle),
					-Math.cos(bundle.angle),
				).scale(13),
			)

			drawItemAtCenter(ctx, pos, bundle.item.type)
		}
	}
}

type Update = {
	elapsedTime: number
	game: SurfaceCleanerGame
}

export class CollectorChunkWorld extends EntityChunkWorld<Update, Collector> {
	constructor() {
		super(BUNDLE_SCALE * 0.1523423)
	}

	draw(ctx: CanvasRenderingContext2D, rect: Rect, topLeft: Vector): void {
		this.iterate(rect.inset(-10), (collector) => {
			collector.draw(ctx, topLeft, this.scale)
		})
	}

	insertEntity(targetPos: Vector): void {
		super.insertEntity(targetPos, (pos, chunk) => new Collector(pos, chunk))
	}
}

class CollectorSettingsC extends Settings {
	speed: number
	cost: number
	size: number
	collectRadius: number
	carryLimit: number
	interactTime: number

	constructor() {
		super('Collector')
		this.speed = 150
		this.cost = 0.5
		this.size = 8
		this.collectRadius = 16
		this.carryLimit = 5
		this.interactTime = 500
	}
}

export const CollectorSettings = new CollectorSettingsC()
