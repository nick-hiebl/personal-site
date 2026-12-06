export type Cleared =
    /**
     * NOT cleared
     */
    | false
    /**
     * YES cleared
     */
    | true

export type RailState = {
    up?: 'in' | 'out' | undefined
    down?: 'in' | 'out' | undefined
    left?: 'in' | 'out' | undefined
    right?: 'in' | 'out' | undefined
    hub: boolean
}
