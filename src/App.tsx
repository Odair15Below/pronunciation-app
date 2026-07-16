import { useState } from 'react'
import { SoundDirectory } from '@/components/sound-directory'
import { PronunciationGym } from '@/components/pronunciation-gym'

type Selection = { familyId: string; symbol: string }

export default function App() {
  const [selection, setSelection] = useState<Selection | null>(null)

  if (!selection) {
    return <SoundDirectory onSelect={(familyId, symbol) => setSelection({ familyId, symbol })} />
  }

  return (
    <PronunciationGym
      familyId={selection.familyId}
      initialSymbol={selection.symbol}
      onBack={() => setSelection(null)}
    />
  )
}
