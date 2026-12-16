export function sheet(createCanvas, draw, length, boards) {
  const marks = boards?.length
    ? boards
    : Array.from({ length: 6 }, (_, i) => [Math.round(((length - 1) * i) / 5), ''])
  const sheet = createCanvas(836, 12 + Math.ceil(marks.length / 2) * 271)
  const c = sheet.getContext('2d')
  c.fillStyle = '#161420'
  c.fillRect(0, 0, sheet.width, sheet.height)
  c.font = 'bold 15px Consolas, monospace'
  for (const [i, [f, title]] of marks.entries()) {
    if (!Number.isInteger(f) || f < 0 || f >= length) throw Error('Bad storyboard frame ' + f)
    const x = 12 + (i % 2) * 412,
      y = 12 + Math.floor(i / 2) * 271
    c.drawImage(draw(f), x, y)
    c.fillStyle = '#ffc180'
    c.fillText('F' + String(f).padStart(3, '0'), x, y + 247)
    c.fillStyle = '#f8eedf'
    c.fillText(title, x + 55, y + 247)
  }
  return sheet
}
