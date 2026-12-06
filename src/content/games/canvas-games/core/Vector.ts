export class Vector {
    x: number
    y: number

    constructor(x: number, y: number) {
        this.x = x
        this.y = y
    }

    add(other: Vector): Vector {
        return new Vector(this.x + other.x, this.y + other.y)
    }

    diff(other: Vector): Vector {
        return new Vector(this.x - other.x, this.y - other.y)
    }

    scale(factor: number): Vector {
        return new Vector(this.x * factor, this.y * factor)
    }

    copy(): Vector {
        return new Vector(this.x, this.y)
    }

    magnitude(): number {
        return Math.hypot(this.x, this.y)
    }

    perpendicular(): Vector {
        return new Vector(-this.y, this.x)
    }

    toXY(): [number, number] {
        return [this.x, this.y]
    }

    round(): Vector {
        return new Vector(Math.round(this.x), Math.round(this.y))
    }

    floor(): Vector {
        return new Vector(Math.floor(this.x), Math.floor(this.y))
    }

    static get zero() {
        return new Vector(0, 0)
    }
}

export const approach = (current: number, target: number, step: number): number => {
    if (current > target) {
        return Math.max(target, current - step)
    } else {
        return Math.min(target, current + step)
    }
}
