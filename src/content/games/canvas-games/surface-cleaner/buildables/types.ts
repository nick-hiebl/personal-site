export type Buildable = {
	id: number
	type: string
	draw(ctx: CanvasRenderingContext2D): void
	delete(): void
	isAlive(): boolean
}
