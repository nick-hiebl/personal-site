export const chooseRandomN = (n: number, numShown: number): boolean[] => {
    const items = new Array(n).fill(false)

    let shown = 0

    for (let i = 0; i < n; i++) {
        const remaining = n - i
        const stillToPlace = numShown - shown

        const chanceToInclude = stillToPlace / remaining
        if (Math.random() < chanceToInclude) {
            shown++
            items[i] = true
        }
    }

    return items
}
