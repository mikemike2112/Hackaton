import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { CandidateTest } from '../../../shared/types'
import { getCandidateTest } from '../api/client'

export default function Player() {
  const { token = '' } = useParams()
  const [test, setTest] = useState<CandidateTest | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getCandidateTest(token).then(setTest).catch((e: Error) => setError(e.message))
  }, [token])

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-2xl font-bold text-green-700">{test?.title ?? 'Test'}</h1>
      <p className="text-green-900/70">Da implementare in feat/fe-player</p>
      {error && <p className="text-red-600">{error}</p>}
      {test && <p>{test.questions.length} domande · {test.duration_sec / 60} min</p>}
    </main>
  )
}
