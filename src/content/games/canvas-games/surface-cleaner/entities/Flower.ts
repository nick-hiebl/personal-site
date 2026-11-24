import { Vector } from '../../core/Vector'
import { ChunkWorld } from '../chunks/ChunkWorld'
import type { Rect } from '../core/Rect'
import { chooseRandomN } from '../utils/random'
import { BUNDLE_SCALE } from '../world/constants'

export class Flower {
    position: Vector
    hasFlower: boolean

    constructor(position: Vector) {
        this.position = position
        this.hasFlower = true
    }
}

export class FlowerChunkWorld extends ChunkWorld<Flower[]> {
    constructor() {
        super(BUNDLE_SCALE * 2)
    }

    init(rect: Rect): void {
        super.init(rect, () => {
            const blockAreaW = this.scale / (Math.random() * 2 + 2)
            const blockLeft = Math.random() * (this.scale - blockAreaW)
            const blockTop = Math.random() * (this.scale - blockAreaW)

            const items = []

            const STEPS = 3
            const include = chooseRandomN(STEPS * STEPS, Math.floor(Math.random() * 3 + 3))

            for (let x = 0; x < STEPS; x++) {
                for (let y = 0; y < STEPS; y++) {
                    if (!include[x * STEPS + y]) {
                        continue
                    }
                    items.push(new Flower(new Vector(
                        blockLeft + (x + Math.random() * 0.75) * blockAreaW / STEPS,
                        blockTop + (y + Math.random() * 0.75) * blockAreaW / STEPS,
                    )))
                }
            }

            return items
        })
    }

    draw(ctx: CanvasRenderingContext2D, screenRect: Rect, topLeft: Vector) {
        ctx.fillStyle = 'green'
        ctx.beginPath()
        this.iterate(screenRect, (flowers, _, cellPos) => {
            flowers.forEach((flower) => {
                const pos = flower.position.add(cellPos).diff(topLeft).toXY()
                ctx.moveTo(...pos)
                ctx.arc(
                    ...pos,
                    5,
                    0,
                    2 * Math.PI,
                )
            })
        })
        ctx.fill()

        ctx.fillStyle = '#eb34eb'
        ctx.beginPath()
        this.iterate(screenRect, (flowers, _, cellPos) => {
            flowers.forEach((flower) => {
                if (!flower.hasFlower) {
                    return
                }

                const pos = flower.position
                    .add(cellPos)
                    .diff(topLeft)
                    .add(new Vector(0, -3))
                    .toXY()

                ctx.moveTo(...pos)
                ctx.arc(
                    ...pos,
                    3,
                    0,
                    2 * Math.PI,
                )
            })
        })
        ctx.fill()
    }
}
