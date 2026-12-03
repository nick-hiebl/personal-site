import { Vector } from '../../core/Vector'
import { IntCoord } from '../core/IntCoord'
import { Rect } from '../core/Rect'
import { Flower, FlowerChunkWorld } from '../entities/Flower'
import type { Collectable } from '../entities/types'
import { BUNDLE_SCALE } from '../world/constants'

import { ChunkWorld } from './ChunkWorld'

type PosChunk = {
    pos: Vector
    chunk: IntCoord
}

export class CollectableChunkWorld extends ChunkWorld<Collectable[]> {
    flowers: FlowerChunkWorld

    constructor() {
        super(BUNDLE_SCALE * 4)

        this.flowers = new FlowerChunkWorld()
    }

    init(rect: Rect): void {
        this.flowers.init(rect)

        super.init(rect, (x, y) => {
            const chunk = new IntCoord(x, y)
            const currentChunkTopLeft = chunk.scale(this.scale)

            const rect = this.getRectFor(x, y)
            const baseRect = new Rect(0, 0, this.scale, this.scale)

            const items: Collectable[] = []

            this.flowers.iterate(rect, (flowers, _, flowerChunkTopLeft) => {
                const positions = flowers.map<PosChunk>((flower) => ({
                    pos: flower.position.add(flowerChunkTopLeft).diff(currentChunkTopLeft),
                    chunk,
                })).filter((f) => baseRect.contains(f.pos))

                items.push(...positions.map<Flower>(({ pos, chunk }) => new Flower(pos, chunk)))
            })

            return items
        })
    }

    update({ elapsedTime }: { elapsedTime: number }) {
        this.map.forAll((collectables) => {
            collectables.forEach((item) => {
                item.update({ elapsedTime })
            })
        })
    }

    draw(ctx: CanvasRenderingContext2D, screenRect: Rect, topLeft: Vector) {
        this.iterate(screenRect, (flowers, _, cellPos) => {
            ctx.translate(...cellPos.diff(topLeft).toXY())

            flowers.forEach((flower) => {
                flower.draw(ctx)
            })

            ctx.translate(...cellPos.diff(topLeft).scale(-1).toXY())
        })
    }
}