import { Vector } from '../../core/Vector'

export class Rect {
    x: number
    y: number
    width: number
    height: number

    constructor(x: number, y: number, width: number, height: number) {
        this.x = x
        this.y = y
        this.width = width
        this.height = height
    }

    get x2(): number {
        return this.x + this.width
    }

    get y2(): number {
        return this.y + this.height
    }

    get topLeft(): Vector {
        return new Vector(this.x, this.y)
    }

    contains(point: Vector): boolean {
        return this.x <= point.x && point.x <= this.x2 &&
            this.y <= point.y && point.y <= this.y2
    }

    scale(factor: number): Rect {
        return new Rect(
            this.x * factor,
            this.y * factor,
            this.width * factor,
            this.height * factor,
        )
    }

    floor(): Rect {
        const floorX = Math.floor(this.x)
        const floorY = Math.floor(this.y)

        return new Rect(
            floorX,
            floorY,
            Math.floor(this.x + this.width) - floorX,
            Math.floor(this.y + this.height) - floorY,
        )
    }

    inset(xStep: number, yStep = xStep) {
        return new Rect(
            this.x + xStep,
            this.y + yStep,
            this.width - 2 * xStep,
            this.height - 2 * yStep,
        )
    }

    randomPoint(): Vector {
        return new Vector(
            this.x + Math.random() * this.width,
            this.y + Math.random() * this.height,
        )
    }

    static around({ x, y }: Vector, radius: number, radiusY = radius): Rect {
        return new Rect(
            x - radius,
            y - radiusY,
            2 * radius,
            2 * radiusY,
        )
    }
}
