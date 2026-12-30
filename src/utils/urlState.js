// 검색어/필터 상태 <-> URL query 변환.
// 예: /?search=카드&emotion=웃김,황당&situation=한턱/쏘기&motion=still
// motion: still(정지 이미지만) | anim(움짤만) | 없음(전체). 옛 링크의 nogif=1 은 motion=still 로 읽는다
//     /?ids=309,310,311  (골라서 공유한 짤만 보기)
//     /?fun=1  (「재미」 목록)
// 태그 라벨에는 '/'는 있어도 ','는 없으므로 ','를 다중값 구분자로 쓴다.

const SEP = ','

function first(value) {
  return Array.isArray(value) ? value[0] : value
}

function splitList(value, allowed) {
  const raw = first(value)
  if (!raw) return []
  const items = String(raw).split(SEP)
    .map(s => s.trim().normalize('NFC'))
    .filter(Boolean)
  const unique = [...new Set(items)]
  // taxonomy가 아직 없으면 거르지 않는다 (로딩 전 호출 대비)
  return allowed ? unique.filter(t => allowed.includes(t)) : unique
}

// 순서 유지(공유한 사람이 고른 순서대로 보여줌), 숫자 아닌 값/중복 제거
function parseIds(value) {
  const raw = first(value)
  if (!raw) return []
  const ids = String(raw).split(SEP).map(s => s.trim()).filter(s => /^\d+$/.test(s))
  return [...new Set(ids)]
}

const MOTIONS = ['all', 'still', 'anim']

// 파라미터가 없으면 null → 호출 측이 localStorage 값을 그대로 쓴다
function parseMotion(query) {
  const motion = first(query.motion)
  if (MOTIONS.includes(motion)) return motion
  const nogif = first(query.nogif)          // webp 전환(2026-11-21) 전 링크 호환
  if (nogif === '1') return 'still'
  if (nogif === '0') return 'all'
  return null
}

export function parseFilterQuery(query = {}, taxonomy) {
  const search = first(query.search)
  return {
    search: search ? String(search).normalize('NFC') : null,
    emotion: splitList(query.emotion, taxonomy && taxonomy.emotion.map(t => t.ko)),
    situation: splitList(query.situation, taxonomy && taxonomy.situation.map(t => t.ko)),
    motion: parseMotion(query),
    ids: parseIds(query.ids),
    ...(first(query.fun) === '1' ? { fun: true } : {})
  }
}

export function buildFilterQuery({ search, emotion, situation, motion, ids, fun }) {
  const query = {}
  if (search) query.search = search
  if (emotion && emotion.length) query.emotion = emotion.join(SEP)
  if (situation && situation.length) query.situation = situation.join(SEP)
  if (motion === 'still' || motion === 'anim') query.motion = motion
  if (ids && ids.length) query.ids = ids.join(SEP)
  if (fun) query.fun = '1'
  return query
}

// 최근 추가 = added(YYYY-MM-DD) 최신순, 같은 날(또는 둘 다 없음)이면 id 큰 순.
// id만으론 안 된다: 옛 데이터 중복 id 정리 때 오래된 짤이 큰 번호(312~329)를 받았다.
// 문자열 비교('9' > '311') 함정 때문에 id는 숫자로 비교한다.
export function recentIds(images, count) {
  return [...images]
    .sort((a, b) => (b.added || '').localeCompare(a.added || '') || Number(b.id) - Number(a.id))
    .slice(0, count)
    .map(img => String(img.id))
}

export function orderByIds(images, ids) {
  const byId = new Map(images.map(img => [String(img.id), img]))
  return ids.map(id => byId.get(id)).filter(Boolean)
}
