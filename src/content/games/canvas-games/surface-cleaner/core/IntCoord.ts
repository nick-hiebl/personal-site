import { Vector } from '../../core/Vector'

export class IntCoord {
    x: number
    y: number
    type = 'IntCoord'

    constructor(x: number, y: number) {
        this.x = x
        this.y = y
    }

    add(other: IntCoord): IntCoord {
        return new IntCoord(this.x + other.x, this.y + other.y)
    }

    diff(other: IntCoord): IntCoord {
        return new IntCoord(this.x - other.x, this.y - other.y)
    }

    scale(factor: number): Vector {
        return new Vector(this.x * factor, this.y * factor)
    }

    toVector(): Vector {
        return new Vector(this.x, this.y)
    }

    toXY(): [number, number] {
        return [this.x, this.y]
    }
}
