import Minesweeper from '../components/Minesweeper'
import PageHeader from '../components/PageHeader'

// Not linked from the nav. The terminal, the command bar, and a key sequence open it.
export default function MinesPage() {
  return (
    <>
      <PageHeader
        description="a small board. the first square is always safe."
        slim
        title="mines"
      />
      <Minesweeper />
      <p className="section-more">
        <a href="/">back home →</a>
      </p>
    </>
  )
}
