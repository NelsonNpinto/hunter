import { useEffect } from 'react'

const numericPattern = /^-?\d+(\.\d+)?$/

function getCellText(row, columnIndex) {
  return (row.cells[columnIndex]?.innerText || '').trim()
}

function normalizeValue(value) {
  const raw = String(value || '').trim()
  if (!raw || raw === '-' || raw === '—') return { type: 'empty', value: '' }

  const cleanedNumber = raw
    .replace(/[₹,\s]/g, '')
    .replace(/â‚¹/g, '')
    .replace(/%$/, '')

  if (numericPattern.test(cleanedNumber)) {
    return { type: 'number', value: Number(cleanedNumber) }
  }

  const parsedDate = Date.parse(raw)
  if (!Number.isNaN(parsedDate) && /[-/]|[A-Za-z]{3,}/.test(raw)) {
    return { type: 'date', value: parsedDate }
  }

  return { type: 'string', value: raw.toLowerCase() }
}

function compareValues(a, b, direction) {
  const left = normalizeValue(a)
  const right = normalizeValue(b)

  if (left.type === 'empty' && right.type !== 'empty') return 1
  if (right.type === 'empty' && left.type !== 'empty') return -1
  if (left.type === 'number' && right.type === 'number') {
    return direction === 'asc' ? left.value - right.value : right.value - left.value
  }
  if (left.type === 'date' && right.type === 'date') {
    return direction === 'asc' ? left.value - right.value : right.value - left.value
  }

  const result = String(left.value).localeCompare(String(right.value), undefined, {
    numeric: true,
    sensitivity: 'base',
  })
  return direction === 'asc' ? result : -result
}

function getRowGroups(tbody) {
  const rows = Array.from(tbody.rows)
  const groups = []

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]
    const group = [row]

    while (
      rows[i + 1]
      && rows[i + 1].cells.length === 1
      && rows[i + 1].cells[0].colSpan > 1
    ) {
      group.push(rows[i + 1])
      i += 1
    }

    groups.push(group)
  }

  return groups
}

function refreshHeaderState(table, activeHeader, direction) {
  table.querySelectorAll('th[data-sortable-table-header="true"]').forEach((header) => {
    header.removeAttribute('data-sort-dir')
    header.removeAttribute('aria-sort')
  })

  activeHeader.dataset.sortDir = direction
  activeHeader.setAttribute('aria-sort', direction === 'asc' ? 'ascending' : 'descending')
}

export default function TableSorter() {
  useEffect(() => {
    function handleMouseOver(event) {
      const header = event.target.closest('th')
      if (!header || !header.closest('table') || !header.textContent.trim()) return
      header.dataset.sortableTableHeader = 'true'
      header.title ||= 'Sort'
    }

    function handleClick(event) {
      const header = event.target.closest('th')
      if (!header || !header.closest('table') || !header.textContent.trim()) return

      const table = header.closest('table')
      const tbody = table.tBodies[0]
      const headerRow = header.parentElement
      const columnIndex = Array.from(headerRow.children).indexOf(header)

      if (!tbody || columnIndex < 0) return

      const currentDirection = header.dataset.sortDir
      const nextDirection = currentDirection === 'asc' ? 'desc' : 'asc'
      const groups = getRowGroups(tbody)

      groups.sort((leftGroup, rightGroup) => compareValues(
        getCellText(leftGroup[0], columnIndex),
        getCellText(rightGroup[0], columnIndex),
        nextDirection,
      ))

      groups.forEach((group) => group.forEach((row) => tbody.appendChild(row)))
      refreshHeaderState(table, header, nextDirection)
    }

    document.addEventListener('mouseover', handleMouseOver)
    document.addEventListener('click', handleClick)

    return () => {
      document.removeEventListener('mouseover', handleMouseOver)
      document.removeEventListener('click', handleClick)
    }
  }, [])

  return null
}
