import { useDispatch, useSelector } from 'react-redux'
import { visitCleared, visitSelected } from '../store/visitSlice'

export default function useVisitDraft(offerId, initialVisit) {
  const dispatch = useDispatch()
  const draft = useSelector(state => state.visit.selected)
  const matchingDraft = offerId && String(draft?.offerId) === String(offerId) ? draft : null

  function selectVisit(event, id, visit) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    dispatch(visitSelected({ offerId: id, ...visit }))
  }

  return {
    visit: initialVisit ?? matchingDraft,
    selectVisit,
    clearVisit: () => dispatch(visitCleared()),
  }
}
