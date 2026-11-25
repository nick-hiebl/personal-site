import { Vector } from '../../core/Vector'
import { EntityChunkWorld } from '../chunks/EntityChunkWorld'
import type { IntCoord } from '../core/IntCoord'
import { Rect } from '../core/Rect'
import type { CommonUpdate, SurfaceCleanerGame } from '../game'
import { Settings } from '../settings/Settings'
import { BUNDLE_SCALE } from '../world/constants'

import { nextEntityId } from './entity-id'
import type { Flower } from './Flower'

export class Collector {
    position: Vector
    id: number
    chunk: IntCoord

    cycleTimer: number = 0

    target: Flower | undefined

    constructor(position: Vector, chunk: IntCoord) {
        this.position = position
        this.id = nextEntityId()
        this.chunk = chunk
    }

    update({ elapsedTime, game }: CommonUpdate) {
        this.cycleTimer += elapsedTime

        if (this.target) {
            const relativeChunks = this.target.chunk
                .scale(game.flowers.scale).diff(this.chunk.scale(game.collectors.scale))
            const relativePosition = relativeChunks
                .add(this.target.position).diff(this.position)

            const distance = relativePosition.magnitude()
            if (distance <= CollectorSettings.collectRadius) {
                this.target.takeFlower()
                this.target = undefined
                return
            }
            const speed = Math.min(CollectorSettings.speed / elapsedTime, distance)

            this.position = this.position.add(relativePosition.scale(speed / distance))
        } else {
            let closest: Flower | undefined
            let closestDistance: number | undefined

            const myPos = this.position.add(this.chunk.scale(game.collectors.scale))

            const nearbyRect = Rect.around(myPos, 300)

            game.flowers.iterate(nearbyRect, (flowers, flowerChunk) => {
                flowers.forEach((flower) => {
                    if (!flower.hasFlower) {
                        return
                    }

                    const relativeChunks = flowerChunk
                        .scale(game.flowers.scale).diff(this.chunk.scale(game.collectors.scale))
                    const relativePosition = relativeChunks
                        .add(flower.position).diff(this.position)

                    const distance = relativePosition.magnitude()

                    if (!closest || closestDistance === undefined || distance < closestDistance) {
                        closest = flower
                        closestDistance = distance
                        return
                    }
                })
            })

            this.target = closest
        }
    }

    draw(ctx: CanvasRenderingContext2D, topLeft: Vector, chunkScale: number) {
        ctx.fillStyle = 'blue'

        const p = this.position.add(this.chunk.scale(chunkScale)).diff(topLeft)

        ctx.fillRect(
            p.x - CollectorSettings.size,
            p.y - 5 * Math.max(0, Math.sin(this.cycleTimer / 200)),
            CollectorSettings.size * 2,
            CollectorSettings.size * 2,
        )
    }
}

type Update = {
    elapsedTime: number
    game: SurfaceCleanerGame
}

export class CollectorChunkWorld extends EntityChunkWorld<Update, Collector> {
    constructor() {
        super(BUNDLE_SCALE * 0.1523423)

        this.insertEntity(
            new Vector(400 * BUNDLE_SCALE + 2, 300 * BUNDLE_SCALE + 2),
            (pos, chunk) => new Collector(pos, chunk),
        )
    }

    draw(ctx: CanvasRenderingContext2D, rect: Rect, topLeft: Vector): void {
        this.iterate(rect.inset(-10), (collector, _, cellPos) => {
            collector.draw(ctx, topLeft, this.scale)
        })
    }
}

class CollectorSettingsC extends Settings {
    speed: number
    size: number
    collectRadius: number

    constructor() {
        super('Collector')
        this.speed = 3
        this.size = 6
        this.collectRadius = 10
    }
}

export const CollectorSettings = new CollectorSettingsC()
