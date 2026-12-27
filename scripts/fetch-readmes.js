// Refresh src/data/readmes/*.md from each project's GitHub README.
// A failed fetch keeps the committed snapshot so the build can still prerender.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { projects } from '../src/data/pages/projects.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'src/data/readmes')

fs.mkdirSync(outDir, { recursive: true })

async function fetchReadme(project) {
  const repo = project.repoUrl.split('github.com/')[1]
  const url = `https://raw.githubusercontent.com/${repo}/HEAD/README.md`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} ${url}`)
  return response.text()
}

let updated = 0
let kept = 0

for (const project of projects) {
  const target = path.join(outDir, `${project.slug}.md`)
  try {
    const markdown = await fetchReadme(project)
    fs.writeFileSync(target, markdown)
    updated += 1
  } catch (error) {
    if (fs.existsSync(target)) {
      kept += 1
      console.warn(`fetch-readmes: kept snapshot for ${project.slug} (${error.message})`)
    } else {
      console.warn(`fetch-readmes: no README for ${project.slug} (${error.message})`)
    }
  }
}

console.log(`fetch-readmes: updated ${updated}, kept ${kept}`)
