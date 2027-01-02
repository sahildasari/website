// Minesweeper rules for the hidden board. The first click is always safe:
// mines are placed after it, and never on that square or the ones touching it.
export const SIZE = 9
export const MINES = 10

export function emptyBoard() {
  return Array.from({ length: SIZE * SIZE }, () => ({
    mine: false,
    open: false,
    flag: false,
    near: 0,
  }))
}

export function neighbors(index) {
  const row = Math.floor(index / SIZE)
  const col = index % SIZE
  const found = []
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue
      const nextRow = row + dr
      const nextCol = col + dc
      if (nextRow < 0 || nextCol < 0 || nextRow >= SIZE || nextCol >= SIZE) continue
      found.push(nextRow * SIZE + nextCol)
    }
  }
  return found
}

function countNear(board) {
  return board.map((cell, index) => ({
    ...cell,
    near: neighbors(index).filter((next) => board[next].mine).length,
  }))
}

export function placeMines(board, safeIndex, random = Math.random) {
  const blocked = new Set([safeIndex, ...neighbors(safeIndex)])
  const spots = board.map((_, index) => index).filter((index) => !blocked.has(index))
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[spots[i], spots[j]] = [spots[j], spots[i]]
  }

  const next = board.map((cell) => ({ ...cell, mine: false, flag: false, open: false, near: 0 }))
  for (const index of spots.slice(0, MINES)) next[index].mine = true
  return countNear(next)
}

// Opens a square. A zero opens every square it touches, the same way the usual game does.
export function reveal(board, index) {
  if (board[index].open || board[index].flag) return board
  const next = board.map((cell) => ({ ...cell }))
  const stack = [index]

  while (stack.length) {
    const current = stack.pop()
    const cell = next[current]
    if (cell.open || cell.flag) continue
    cell.open = true
    if (cell.mine || cell.near > 0) continue
    for (const neighbor of neighbors(current)) {
      if (!next[neighbor].open && !next[neighbor].flag) stack.push(neighbor)
    }
  }

  return next
}

// A number whose flags match it opens the squares around it that are still covered.
export function chord(board, index) {
  const cell = board[index]
  if (!cell.open || cell.near === 0) return board
  const around = neighbors(index)
  if (around.filter((next) => board[next].flag).length !== cell.near) return board

  let next = board
  for (const neighbor of around) {
    if (!next[neighbor].flag && !next[neighbor].open) next = reveal(next, neighbor)
  }
  return next
}

export function toggleFlag(board, index) {
  if (board[index].open) return board
  return board.map((cell, at) => (at === index ? { ...cell, flag: !cell.flag } : cell))
}

export function hitMine(board) {
  return board.some((cell) => cell.mine && cell.open)
}

export function cleared(board) {
  return board.every((cell) => cell.mine || cell.open)
}

export function flagsLeft(board) {
  return MINES - board.filter((cell) => cell.flag).length
}
