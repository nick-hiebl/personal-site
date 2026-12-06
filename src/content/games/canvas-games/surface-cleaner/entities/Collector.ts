import { approach, Vector } from '../../core/Vector'
import { spritesheet } from '../assets'
import type { ChunkWorld } from '../chunks/ChunkWorld'
import { EntityChunkWorld } from '../chunks/EntityChunkWorld'
import type { IntCoord } from '../core/IntCoord'
import { Rect } from '../core/Rect'
import type { CommonUpdate, SurfaceCleanerGame } from '../game'
import type { Item } from '../items/types'
import { Settings } from '../settings/Settings'
import { BUNDLE_SCALE } from '../world/constants'

import type { BuildGridWorld } from './BuildGrid'
import { nextEntityId } from './entity-id'
import { Silo } from './Silo'
import type { Collectable, Droppable } from './types'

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

export class Collector {
    position: Vector
    id: number
    chunk: IntCoord

    cycleTimer: number = 0

    target: Target<Collectable> | undefined
    siloTarget: Target<Droppable> | undefined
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

        if (this.siloTarget) {
            if (!this.siloTarget.entity.isAlive()) {
                this.siloTarget = undefined
            } else {
                movementTarget = this.moveTo(myPos, this.siloTarget, (target) => {
                    if (target.waitTime <= elapsedTime) {
                        if (this.bundles.length === 0) {
                            this.siloTarget = undefined
                        } else {
                            this.bundles.splice(0, 1)
                            target.waitTime = CollectorSettings.interactTime
                        }
                    } else {
                        target.waitTime -= elapsedTime
                    }
                })
            }
        } else if (this.target) {
            movementTarget = this.moveTo(myPos, this.target, (target, relativePosition) => {
                if (target.entity.stillAssigned(this.id) === 0) {
                    this.target = undefined
                } else if (target.waitTime <= elapsedTime) {
                    const item = target.entity.harvest(this.id)
                    target.waitTime = CollectorSettings.interactTime
                    this.bundles.push({
                        angle: Math.max(-Math.PI / 2, Math.min(relativePosition.x / 10, Math.PI / 2)),
                        velocity: 0,
                        item,
                    })
                } else {
                    target.waitTime -= elapsedTime
                }
            })
        } else if (this.bundles.length < CollectorSettings.carryLimit) {
            this.target = this.findClosestCollectable(myPos, game.collectables)
            this.target?.entity.assign(this.id, CollectorSettings.carryLimit - this.bundles.length)
        } else {
            this.siloTarget = this.findClosestSilo(myPos, game.buildGrid)
        }

        if (movementTarget) {
            const distance = movementTarget.magnitude()

            const speed = Math.min(this.speed * elapsedTime / 1000, distance)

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

    findClosestSilo(myPos: Vector, buildGrid: BuildGridWorld): Target<Droppable> | undefined {
        let closest: Target<Droppable> | undefined
        let closestDistance: number | undefined

        const nearbyRect = Rect.around(myPos, 800)

        buildGrid.findStructures<Silo>(nearbyRect, (buildable) => buildable instanceof Silo, (data) => {
            const { pos, buildable: silo } = data

            if (!this.bundles.some((bundle) => silo.accepts(bundle.item.type) && silo.hasRoom(bundle.item.type))) {
                return
            }

            const distance = pos.diff(myPos).magnitude()

            if (!closest || closestDistance === undefined || distance < closestDistance) {
                closest = { pos, entity: silo, waitTime: CollectorSettings.interactTime }
                closestDistance = distance
            }
        })

        return closest
    }

    findClosestCollectable(myPos: Vector, grid: ChunkWorld<Collectable[]>): Target<Collectable> | undefined {
        let closest: Target<Collectable> | undefined
        let closestDistance: number | undefined

        const nearbyRect = Rect.around(myPos, 300)

        grid.iterate(nearbyRect, (items, flowerChunk) => {
            items.forEach((item) => {
                if (item.available(this.id, CollectorSettings.carryLimit - this.bundles.length) === 0) {
                    return
                }

                const pos = flowerChunk.scale(grid.scale)
                    .add(item.position)

                const relativePosition = pos.diff(myPos)

                const distance = relativePosition.magnitude()

                if (!closest || closestDistance === undefined || distance < closestDistance) {
                    closest = { entity: item, pos, waitTime: CollectorSettings.interactTime }
                    closestDistance = distance
                }
            })
        })

        return closest
    }

    updateCarrying(velX: number, elapsedTime: number) {
        const acc = this.bundles.map(({ angle }) => (-velX * 0.33 - angle) * 0.2)

        for (let i = 0; i < this.bundles.length; i++) {
            const myAngle = this.bundles[i].angle
            let netPush = 0

            for (let j = 0; j < this.bundles.length; j++) {
                if (i === j) {
                    continue
                }

                const otherAngle = this.bundles[j].angle

                const dist2 = (myAngle - otherAngle) * (myAngle - otherAngle)

                netPush += Math.sign(myAngle - otherAngle) * 0.1 / (dist2 + 0.25)
            }

            acc[i] += netPush
        }

        for (let i = 0; i < this.bundles.length; i++) {
            this.bundles[i].velocity = approach(this.bundles[i].velocity, 0, 0.002 * elapsedTime) + acc[i] * elapsedTime * 0.02
            this.bundles[i].angle += this.bundles[i].velocity * elapsedTime
            this.bundles[i].angle = Math.max(-Math.PI / 2, Math.min(this.bundles[i].angle, Math.PI / 2))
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
            const pos = p.add(new Vector(Math.sin(bundle.angle), -Math.cos(bundle.angle)).scale(13))

            ctx.fillRect(
                pos.x - 2,
                pos.y - 2,
                4,
                4,
            )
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
