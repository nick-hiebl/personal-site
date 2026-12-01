import { Vector } from '../../core/Vector'
import { IntCoord } from '../core/IntCoord'
import { Map2D } from '../core/Map2D'
import { Rect } from '../core/Rect'

export type ChunkWorldCallback<Data> = (data: Data, coord: IntCoord, topLeft: Vector) => void

export class ChunkWorld<Data> {
    scale: number
    map: Map2D<Data>

    constructor(scale: number) {
        this.scale = scale
        this.map = new Map2D()
    }

    init(rect: Rect, createData: (x: number, y: number) => Data): void {
        const left = Math.floor(rect.x / this.scale)
        const right = Math.floor(rect.x2 / this.scale)
        const top = Math.floor(rect.y / this.scale)
        const bottom = Math.floor(rect.y2 / this.scale)

        for (let x = left; x <= right; x++) {
            for (let y = top; y <= bottom; y++) {
                if (this.map.has(x, y)) {
                    continue
                }

                this.map.set(x, y, createData(x, y))
            }
        }
    }

    iterate(rect: Rect, callback: ChunkWorldCallback<Data>): void {
        const spaceRect = rect.scale(1 / this.scale).floor()

        this.map.forAllInRect(spaceRect, (data, x, y) => {
            callback(data, new IntCoord(x, y), new Vector(x, y).scale(this.scale))
        })
    }

    protected getRectFor(x: number, y: number): Rect {
        return new Rect(x * this.scale, y * this.scale, this.scale, this.scale)
    }
}