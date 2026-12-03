import { Vector } from '../../core/Vector'
import { IntCoord } from '../core/IntCoord'
import { Rect } from '../core/Rect'
import { Flower, FlowerChunkWorld } from '../entities/Flower'
import { Tree, TreeChunkWorld } from '../entities/Tree'
import type { Collectable } from '../entities/types'
import { BUNDLE_SCALE } from '../world/constants'

import { ChunkWorld } from './ChunkWorld'

type PosChunk = {
    pos: Vector
    chunk: IntCoord
}

export class CollectableChunkWorld extends ChunkWorld<Collectable[]> {
    flowers: FlowerChunkWorld
    trees: TreeChunkWorld

    constructor() {
        super(BUNDLE_SCALE * 4)

        this.flowers = new FlowerChunkWorld()
        this.trees = new TreeChunkWorld()
    }

    init(rect: Rect): void {
        this.flowers.init(rect)
        this.trees.init(rect)

        super.init(rect, (x, y) => {
            const chunk = new IntCoord(x, y)
            const currentChunkTopLeft = chunk.scale(this.scale)

            const rect = this.getRectFor(x, y)
            const baseRect = new Rect(0, 0, this.scale, this.scale)

            const items: Collectable[] = []

            this.flowers.iterate(rect, (flowers, _, flowerChunkTopLeft) => {
                const positions = flowers.map<PosChunk>((position) => ({
                    pos: position.add(flowerChunkTopLeft).diff(currentChunkTopLeft),
                    chunk,
                })).filter((f) => baseRect.contains(f.pos))

                items.push(...positions.map(({ pos, chunk }) => new Flower(pos, chunk)))
            })

            this.trees.iterate(rect, (trees, _, treeChunkTopLeft) => {
                const positions = trees.map<PosChunk>((position) => ({
                    pos: position.add(treeChunkTopLeft).diff(currentChunkTopLeft),
                    chunk,
                })).filter((f) => baseRect.contains(f.pos))

                items.push(...positions.map(({ pos, chunk }) => new Tree(pos, chunk)))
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
        this.iterate(screenRect, (collectables, _, cellPos) => {
            ctx.translate(...cellPos.diff(topLeft).toXY())

            collectables.forEach((collectable) => {
                collectable.draw(ctx)
            })

            ctx.translate(...cellPos.diff(topLeft).scale(-1).toXY())
        })
    }
}