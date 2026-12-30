import { includesNormalized } from './textNormalize'

export function matchesSearch(image, query) {
  if (!query) return true
  const scalarFields = [image.name, image.tag, image.file]
  const arrayFields = [image.emotion, image.situation]

  const inScalar = scalarFields.some(f => includesNormalized(f, query))
  if (inScalar) return true

  return arrayFields.some(arr =>
    Array.isArray(arr) && arr.some(v => includesNormalized(v, query))
  )
}

export function matchesFacetFilters(image, selected) {
  const emotion = (selected && selected.emotion) || []
  const situation = (selected && selected.situation) || []

  const emotionOk = emotion.length === 0 ||
    (Array.isArray(image.emotion) && image.emotion.some(e => emotion.includes(e)))
  const situationOk = situation.length === 0 ||
    (Array.isArray(image.situation) && image.situation.some(s => situation.includes(s)))

  return emotionOk && situationOk
}

// 「재미」 짤(fun) = 상황에 맞춰 답장하는 용도가 아니라 구경용. 첫 화면과 감정·상황 필터에서는 빼고 「🤣 재미」에서만 보여 준다.
// 이름을 알고 검색할 때와 골라서 공유받은 링크(ids)에서는 숨기지 않는다.
export function inCollection(image, { funOnly = false, searching = false, shared = false } = {}) {
  if (shared) return true
  if (funOnly) return !!image.fun
  return searching || !image.fun
}
