import { Vector } from '../../core/Vector'
import { EntityChunkWorld } from '../chunks/EntityChunkWorld'
import type { IntCoord } from '../core/IntCoord'
import type { Rect } from '../core/Rect'
import type { CommonUpdate, SurfaceCleanerGame } from '../game'
import { BUNDLE_SCALE } from '../world/constants'

import { nextEntityId } from './entity-id'

export class Collector {
    position: Vector
    id: number
    chunk: IntCoord

    cycleTimer: number = 0

    constructor(position: Vector, chunk: IntCoord) {
        this.position = position
        this.id = nextEntityId()
        this.chunk = chunk
        console.log(this.position, this.chunk)
    }

    update({ elapsedTime }: CommonUpdate) {
        this.cycleTimer += elapsedTime
    }

    draw(ctx: CanvasRenderingContext2D, topLeft: Vector, chunkScale: number) {
        ctx.fillStyle = 'blue'

        const p = this.position.add(this.chunk.scale(chunkScale)).diff(topLeft).toXY()
        p[1] += 5 * Math.sin(this.cycleTimer / 400)
        ctx.fillRect(...p, 12, 12)
    }
}

type Update = {
    elapsedTime: number
    game: SurfaceCleanerGame
}

export class CollectorChunkWorld extends EntityChunkWorld<Update, Collector> {
    constructor() {
        super(BUNDLE_SCALE * 0.1523423)
        console.log(BUNDLE_SCALE * 0.1523423)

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
