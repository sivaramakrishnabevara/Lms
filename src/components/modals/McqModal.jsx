import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import StatusAlert from '../StatusAlert';

function getSeenQuizIds(videoId) {
  try {
    const raw = sessionStorage.getItem(`lms_quiz_seen_${videoId}`);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.map(Number).filter((n) => n > 0) : [];
  } catch {
    return [];
  }
}

function saveSeenQuizIds(videoId, newIds, poolReset) {
  try {
    const cleanNew = (Array.isArray(newIds) ? newIds : []).map(Number).filter((n) => n > 0);
    const merged = poolReset ? cleanNew : Array.from(new Set([...getSeenQuizIds(videoId), ...cleanNew]));
    sessionStorage.setItem(`lms_quiz_seen_${videoId}`, JSON.stringify(merged));
  } catch {
    // ignore storage quota errors
  }
}

export default function McqModal({ modalState, onClose, onChanged }) {
  const { role, user, getActiveSchoolId, getSchoolFilterQuerySuffix } = useAuth();
  const isAdminOrSuper = role === 'admin' || role === 'Superadmin';

  const [loading, setLoading] = useState(false);
  const [serverCanManage, setServerCanManage] = useState(false);
  const [previewQuiz, setPreviewQuiz] = useState(false);
  const [videoStatus, setVideoStatus] = useState('draft');
  const [totalBankCount, setTotalBankCount] = useState(0);
  const [mcqs, setMcqs] = useState([]);
  const [alert, setAlert] = useState(null);

  // Authoring form state
  const [question, setQuestion] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctOpt, setCorrectOpt] = useState('A');
  const [explanation, setExplanation] = useState('');
  const [savingMcq, setSavingMcq] = useState(false);

  // Bulk delete selection state (Admin / Superadmin only)
  const [selectedBulkIds, setSelectedBulkIds] = useState(() => new Set());
  const [deletingBulk, setDeletingBulk] = useState(false);

  // Step-by-step 5-question practice quiz state (no DB score history)
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [skippedIds, setSkippedIds] = useState(() => new Set());
  const [practiceCompleted, setPracticeCompleted] = useState(false);
  const [checkingResult, setCheckingResult] = useState(false);
  const [quizResult, setQuizResult] = useState(null);

  async function loadMcqs(videoId, forcePreview = false) {
    setLoading(true);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setSkippedIds(new Set());
    setPracticeCompleted(false);
    setCheckingResult(false);
    setQuizResult(null);
    setSelectedBulkIds(new Set());

    try {
      const seenIds = getSeenQuizIds(videoId);
      const modeQs = forcePreview ? '&mode=quiz&limit=5' : '&limit=5';
      const exQs = seenIds.length > 0 ? `&exclude_ids=${encodeURIComponent(seenIds.join(','))}` : '';
      const data = await apiRequest(`mcqs.php?video_id=${videoId}${modeQs}${exQs}${getSchoolFilterQuerySuffix()}`);

      const manageFlag = Boolean(data.can_manage);
      const list = Array.isArray(data.mcqs) ? data.mcqs : [];
      const bankCount = Number(data.total_bank_count ?? data.mcq_count ?? list.length);

      setServerCanManage(manageFlag);
      setVideoStatus(data.video_status || 'draft');
      setTotalBankCount(bankCount);
      setMcqs(list);

      const isQuizDraw = forcePreview || !manageFlag;
      if (isQuizDraw && list.length > 0) {
        saveSeenQuizIds(
          videoId,
          list.map((m) => Number(m.id)),
          Boolean(data.pool_reset)
        );
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not load topic MCQs.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!modalState?.videoId) return;
    setAlert(null);
    setPreviewQuiz(false);
    loadMcqs(modalState.videoId, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalState]);

  if (!modalState) return null;

  const canManageView = serverCanManage && !previewQuiz;
  const isDraft = videoStatus === 'draft';
  const canBulkDelete = isAdminOrSuper && canManageView && mcqs.length > 0;

  async function handleTogglePreview() {
    const nextPreview = !previewQuiz;
    setPreviewQuiz(nextPreview);
    setAlert(null);
    await loadMcqs(modalState.videoId, nextPreview);
  }

  async function handleAddMcq(e) {
    e.preventDefault();
    setSavingMcq(true);
    setAlert(null);
    try {
      const data = await apiRequest('mcqs.php', {
        method: 'POST',
        body: {
          video_id: modalState.videoId,
          question: question.trim(),
          option_a: optA.trim(),
          option_b: optB.trim(),
          option_c: optC.trim(),
          option_d: optD.trim(),
          correct_option: correctOpt,
          explanation: explanation.trim(),
          school_id: getActiveSchoolId(),
          teacher_id: role === 'teacher' ? Number(user?.id || 0) : 0,
        },
      });
      setQuestion('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setCorrectOpt('A');
      setExplanation('');
      setAlert({ type: 'success', message: data.message || 'MCQ added!' });
      await loadMcqs(modalState.videoId, false);
      onChanged();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not add MCQ.' });
    } finally {
      setSavingMcq(false);
    }
  }

  async function handleDeleteMcq(mcqId) {
    if (!window.confirm('Delete this MCQ? If no MCQs remain, the video will return to Draft state.')) return;
    try {
      const data = await apiRequest(`mcqs.php?mcq_id=${mcqId}${getSchoolFilterQuerySuffix()}`, { method: 'DELETE' });
      setAlert({ type: 'success', message: data.message || 'MCQ deleted.' });
      await loadMcqs(modalState.videoId, false);
      onChanged();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not delete MCQ.' });
    }
  }

  function toggleBulkMcq(id) {
    const num = Number(id);
    setSelectedBulkIds((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  }

  function toggleSelectAllBulk(checked) {
    if (checked) setSelectedBulkIds(new Set(mcqs.map((m) => Number(m.id))));
    else setSelectedBulkIds(new Set());
  }

  async function handleDeleteSelectedMcqs() {
    if (!isAdminOrSuper || selectedBulkIds.size === 0) return;
    const ids = Array.from(selectedBulkIds);
    if (
      !window.confirm(
        `Delete ${ids.length} selected MCQ(s) from this video? If no MCQs remain, the video will return to Draft state.`
      )
    ) {
      return;
    }
    setDeletingBulk(true);
    setAlert(null);
    try {
      const data = await apiRequest(`mcqs.php?action=delete_video_mcqs${getSchoolFilterQuerySuffix()}`, {
        method: 'POST',
        body: { video_id: modalState.videoId, mcq_ids: ids },
      });
      setAlert({ type: 'success', message: data.message || 'Selected MCQs deleted.' });
      await loadMcqs(modalState.videoId, false);
      onChanged();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not delete selected MCQs.' });
    } finally {
      setDeletingBulk(false);
    }
  }

  async function handleDeleteAllVideoMcqs() {
    if (!isAdminOrSuper) return;
    const count = mcqs.length;
    if (
      !window.confirm(
        `Delete all ${count} MCQs for "${modalState.title || `Video #${modalState.videoId}`}"? The video will revert to DRAFT state until new MCQs are added.`
      )
    ) {
      return;
    }
    setDeletingBulk(true);
    setAlert(null);
    try {
      const data = await apiRequest(`mcqs.php?video_id=${modalState.videoId}${getSchoolFilterQuerySuffix()}`, {
        method: 'DELETE',
      });
      setAlert({ type: 'success', message: data.message || 'All MCQs deleted for this video.' });
      await loadMcqs(modalState.videoId, false);
      onChanged();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not delete MCQs for this video.' });
    } finally {
      setDeletingBulk(false);
    }
  }

  function handleSelectOption(mcqId, optKey) {
    setSelectedAnswers((prev) => ({ ...prev, [mcqId]: optKey }));
    setSkippedIds((prev) => {
      const next = new Set(prev);
      next.delete(Number(mcqId));
      return next;
    });
    setAlert(null);
  }

  async function submitPracticeQuiz(finalAnswers) {
    setPracticeCompleted(true);
    setCheckingResult(true);
    setQuizResult(null);
    setAlert(null);
    try {
      const data = await apiRequest(`mcqs.php?action=check_quiz${getSchoolFilterQuerySuffix()}`, {
        method: 'POST',
        body: {
          video_id: modalState.videoId,
          question_ids: mcqs.map((m) => Number(m.id)),
          answers: finalAnswers,
        },
      });
      setQuizResult(data);
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not check quiz answers.' });
    } finally {
      setCheckingResult(false);
    }
  }

  function handleSkipQuestion() {
    const curr = mcqs[currentIndex];
    if (!curr) return;
    const nextAnswers = { ...selectedAnswers };
    delete nextAnswers[curr.id];
    setSelectedAnswers(nextAnswers);
    setSkippedIds((prev) => {
      const next = new Set(prev);
      next.add(Number(curr.id));
      return next;
    });
    if (currentIndex < mcqs.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      submitPracticeQuiz(nextAnswers);
    }
  }

  function handleNextQuestion() {
    const curr = mcqs[currentIndex];
    if (!curr || !selectedAnswers[curr.id]) {
      setAlert({ type: 'danger', message: 'Please answer this question first or click Skip Question.' });
      return;
    }
    setAlert(null);
    if (currentIndex < mcqs.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      submitPracticeQuiz(selectedAnswers);
    }
  }

  const allBulkSelected = mcqs.length > 0 && mcqs.every((m) => selectedBulkIds.has(Number(m.id)));
  const activeMcq = !canManageView && !practiceCompleted ? mcqs[currentIndex] : null;
  const activeSelectedOpt = activeMcq ? selectedAnswers[activeMcq.id] || '' : '';
  const isLastQuestion = currentIndex === mcqs.length - 1;
  const progressPct = mcqs.length > 0 ? Math.round(((currentIndex + 1) / mcqs.length) * 100) : 0;

  const answeredCount = mcqs.filter((m) => Boolean(selectedAnswers[m.id])).length;
  const skippedCount = mcqs.length - answeredCount;

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog-box" style={{ maxWidth: 720, width: '95%', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="modal-dialog-header">
          <div>
            <h3 style={{ margin: 0 }}>📝 Topic Quiz · {modalState.title || 'Topic Video'}</h3>
            <div style={{ marginTop: 4, fontSize: 12, fontWeight: 700 }}>
              {isDraft ? (
                <span style={{ background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: 999 }}>
                  🟡 DRAFT — Add at least 1 MCQ to publish
                </span>
              ) : !canManageView ? (
                <span style={{ background: '#eef2ff', color: '#4338ca', padding: '2px 8px', borderRadius: 999 }}>
                  🎯 Random {mcqs.length} of {totalBankCount} Questions · 1 Question at a Time
                </span>
              ) : (
                <span style={{ background: '#ecfdf5', color: '#047857', padding: '2px 8px', borderRadius: 999 }}>
                  🟢 Published · {totalBankCount} MCQ{totalBankCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {serverCanManage && totalBankCount > 0 && (
              <button
                type="button"
                onClick={handleTogglePreview}
                style={{
                  padding: '6px 11px',
                  borderRadius: 8,
                  border: '1px solid #c7d2fe',
                  background: '#eef2ff',
                  color: '#4338ca',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {previewQuiz ? '← Back to MCQ Manager' : '🎯 Preview 5-Q Quiz'}
              </button>
            )}
            <button className="modal-dialog-close" onClick={onClose}>
              &times;
            </button>
          </div>
        </div>

        <StatusAlert alert={alert} />

        {canManageView && (
          <div
            style={{
              marginBottom: 18,
              padding: 14,
              background: '#f8fafc',
              border: '1px solid var(--border)',
              borderRadius: 12,
            }}
          >
            <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, color: '#0f172a' }}>
              ➕ Add New MCQ for This Topic
            </h4>
            <form onSubmit={handleAddMcq}>
              <div className="form-row">
                <label htmlFor="mcqQuestionInput">Question</label>
                <textarea
                  id="mcqQuestionInput"
                  rows={2}
                  required
                  placeholder="Enter the multiple-choice question..."
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  style={{ fontSize: 13 }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-row" style={{ marginBottom: 8 }}>
                  <label htmlFor="mcqOptAInput">Option A *</label>
                  <input id="mcqOptAInput" required placeholder="Option A" value={optA} onChange={(e) => setOptA(e.target.value)} />
                </div>
                <div className="form-row" style={{ marginBottom: 8 }}>
                  <label htmlFor="mcqOptBInput">Option B *</label>
                  <input id="mcqOptBInput" required placeholder="Option B" value={optB} onChange={(e) => setOptB(e.target.value)} />
                </div>
                <div className="form-row" style={{ marginBottom: 8 }}>
                  <label htmlFor="mcqOptCInput">Option C</label>
                  <input id="mcqOptCInput" placeholder="Option C (optional)" value={optC} onChange={(e) => setOptC(e.target.value)} />
                </div>
                <div className="form-row" style={{ marginBottom: 8 }}>
                  <label htmlFor="mcqOptDInput">Option D</label>
                  <input id="mcqOptDInput" placeholder="Option D (optional)" value={optD} onChange={(e) => setOptD(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 10, marginTop: 4 }}>
                <div className="form-row" style={{ marginBottom: 8 }}>
                  <label htmlFor="mcqCorrectSelect">Correct Answer</label>
                  <select id="mcqCorrectSelect" required value={correctOpt} onChange={(e) => setCorrectOpt(e.target.value)}>
                    <option value="A">Option A</option>
                    <option value="B">Option B</option>
                    <option value="C">Option C</option>
                    <option value="D">Option D</option>
                  </select>
                </div>
                <div className="form-row" style={{ marginBottom: 8 }}>
                  <label htmlFor="mcqExplanationInput">Explanation (optional)</label>
                  <input
                    id="mcqExplanationInput"
                    placeholder="Short explanation for this question"
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
                <button type="submit" className="modal-btn modal-btn-submit" disabled={savingMcq}>
                  {savingMcq ? 'Saving...' : '➕ Add MCQ'}
                </button>
              </div>
            </form>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {loading ? (
            <div style={{ color: 'var(--muted)', padding: 16, textAlign: 'center' }}>Loading quiz questions...</div>
          ) : mcqs.length === 0 ? (
            <div
              style={{
                color: 'var(--muted)',
                textAlign: 'center',
                padding: 18,
                border: '1px dashed var(--border)',
                borderRadius: 10,
              }}
            >
              No MCQs added for this topic yet.
            </div>
          ) : canManageView ? (
            <>
              {canBulkDelete && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    padding: '10px 12px',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: 10,
                  }}
                >
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: '#7f1d1d',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={allBulkSelected}
                      onChange={(e) => toggleSelectAllBulk(e.target.checked)}
                      style={{ width: 'auto', margin: 0 }}
                    />
                    <span>Select All ({mcqs.length})</span>
                  </label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={deletingBulk || selectedBulkIds.size === 0}
                      onClick={handleDeleteSelectedMcqs}
                      style={{
                        padding: '6px 11px',
                        borderRadius: 8,
                        border: '1px solid #fca5a5',
                        background: '#fff',
                        color: '#b91c1c',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: selectedBulkIds.size > 0 ? 'pointer' : 'not-allowed',
                        opacity: selectedBulkIds.size > 0 ? 1 : 0.65,
                      }}
                    >
                      🗑️ Delete Selected ({selectedBulkIds.size})
                    </button>
                    <button
                      type="button"
                      disabled={deletingBulk}
                      onClick={handleDeleteAllVideoMcqs}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 8,
                        border: 'none',
                        background: '#dc2626',
                        color: '#fff',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: deletingBulk ? 'not-allowed' : 'pointer',
                      }}
                    >
                      🗑️ Delete All MCQs ({mcqs.length})
                    </button>
                  </div>
                </div>
              )}

              {mcqs.map((m, idx) => {
                const opts = [
                  { key: 'A', text: m.option_a },
                  { key: 'B', text: m.option_b },
                  ...(m.option_c ? [{ key: 'C', text: m.option_c }] : []),
                  ...(m.option_d ? [{ key: 'D', text: m.option_d }] : []),
                ];
                return (
                  <div
                    key={m.id}
                    style={{
                      padding: '12px 14px',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      background: '#fff',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 10,
                        marginBottom: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
                        {canBulkDelete && (
                          <input
                            type="checkbox"
                            checked={selectedBulkIds.has(Number(m.id))}
                            onChange={() => toggleBulkMcq(m.id)}
                            style={{ width: 'auto', margin: '2px 8px 0 0', accentColor: '#dc2626' }}
                          />
                        )}
                        <span>
                          Q{idx + 1}. {m.question}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="action-btn btn-delete"
                        title="Delete MCQ"
                        onClick={() => handleDeleteMcq(m.id)}
                      >
                        🗑️
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      {opts.map((o) => {
                        const isAns = String(m.correct_option || '').toUpperCase() === o.key;
                        return (
                          <div
                            key={o.key}
                            style={{
                              padding: '5px 9px',
                              borderRadius: 6,
                              fontSize: 12.5,
                              border: `1px solid ${isAns ? '#10b981' : '#e2e8f0'}`,
                              background: isAns ? '#ecfdf5' : '#f8fafc',
                              color: isAns ? '#065f46' : '#334155',
                              fontWeight: isAns ? 700 : 500,
                            }}
                          >
                            <strong>{o.key}.</strong> {o.text} {isAns ? '✓' : ''}
                          </div>
                        );
                      })}
                    </div>
                    {m.explanation && <div style={{ marginTop: 8, fontSize: 12, color: '#475569' }}>💡 {m.explanation}</div>}
                  </div>
                );
              })}
            </>
          ) : practiceCompleted ? (
            <>
              {checkingResult ? (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--muted)', fontSize: 13.5 }}>
                  Checking your answers...
                </div>
              ) : quizResult ? (
                (() => {
                  const total = Number(quizResult.total || mcqs.length);
                  const correctCount = Number(quizResult.correct_count || 0);
                  const wrongCount = Number(quizResult.wrong_count || 0);
                  const rSkippedCount = Number(quizResult.skipped_count || 0);
                  const scorePct = Number(quizResult.score_pct || 0);
                  const results = Array.isArray(quizResult.results) ? quizResult.results : [];
                  const scoreColor = scorePct >= 80 ? '#059669' : scorePct >= 50 ? '#d97706' : '#dc2626';
                  const scoreBg = scorePct >= 80 ? '#ecfdf5' : scorePct >= 50 ? '#fffbeb' : '#fef2f2';
                  const scoreBorder = scorePct >= 80 ? '#a7f3d0' : scorePct >= 50 ? '#fde68a' : '#fecaca';

                  return (
                    <>
                      <div
                        style={{
                          padding: 16,
                          borderRadius: 12,
                          background: scoreBg,
                          border: `1px solid ${scoreBorder}`,
                          textAlign: 'center',
                          marginBottom: 12,
                        }}
                      >
                        <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
                          🏁 Quiz Result
                        </div>
                        <div style={{ fontSize: 28, fontWeight: 900, color: scoreColor, marginBottom: 8 }}>
                          {correctCount} / {total}{' '}
                          <span style={{ fontSize: 15, fontWeight: 700 }}>({scorePct}%)</span>
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'center',
                            gap: 16,
                            flexWrap: 'wrap',
                            fontSize: 13,
                            color: '#334155',
                            marginBottom: 12,
                          }}
                        >
                          <span>
                            ✅ Correct: <strong style={{ color: '#059669' }}>{correctCount}</strong>
                          </span>
                          <span>
                            ❌ Incorrect: <strong style={{ color: '#dc2626' }}>{wrongCount}</strong>
                          </span>
                          <span>
                            ⏭️ Skipped: <strong style={{ color: '#d97706' }}>{rSkippedCount}</strong>
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => loadMcqs(modalState.videoId, previewQuiz)}
                            style={{
                              padding: '8px 14px',
                              border: 'none',
                              borderRadius: 8,
                              background: '#4f46e5',
                              color: '#fff',
                              fontSize: 12.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            🔄 New Random 5-Q Quiz
                          </button>
                          <button
                            type="button"
                            onClick={onClose}
                            style={{
                              padding: '8px 14px',
                              border: '1px solid #cbd5e1',
                              borderRadius: 8,
                              background: '#fff',
                              color: '#334155',
                              fontSize: 12.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Close
                          </button>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {results.map((r, i) => {
                          const cardBorder = r.is_correct ? '#a7f3d0' : r.is_skipped ? '#fde68a' : '#fecaca';
                          const cardBg = r.is_correct ? '#f0fdf4' : r.is_skipped ? '#fffbeb' : '#fef2f2';
                          return (
                            <div
                              key={r.id}
                              style={{
                                padding: '11px 13px',
                                border: `1px solid ${cardBorder}`,
                                borderRadius: 10,
                                background: cardBg,
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'flex-start',
                                  gap: 10,
                                }}
                              >
                                <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                                  Q{i + 1}. {r.question}
                                </div>
                                {r.is_correct ? (
                                  <span
                                    style={{
                                      background: '#d1fae5',
                                      color: '#065f46',
                                      padding: '2px 8px',
                                      borderRadius: 999,
                                      fontSize: 11.5,
                                      fontWeight: 700,
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    ✅ Correct
                                  </span>
                                ) : r.is_skipped ? (
                                  <span
                                    style={{
                                      background: '#fef3c7',
                                      color: '#92400e',
                                      padding: '2px 8px',
                                      borderRadius: 999,
                                      fontSize: 11.5,
                                      fontWeight: 700,
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    ⏭️ Skipped
                                  </span>
                                ) : (
                                  <span
                                    style={{
                                      background: '#fee2e2',
                                      color: '#b91c1c',
                                      padding: '2px 8px',
                                      borderRadius: 999,
                                      fontSize: 11.5,
                                      fontWeight: 700,
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    ❌ Incorrect
                                  </span>
                                )}
                              </div>

                              {r.is_correct ? (
                                <div style={{ marginTop: 6, fontSize: 12.5, color: '#065f46' }}>
                                  Your answer: <strong>{r.selected_option}.</strong> {r.selected_text}
                                </div>
                              ) : r.is_skipped ? (
                                <div style={{ marginTop: 6, fontSize: 12.5, color: '#065f46' }}>
                                  Correct answer: <strong>{r.correct_option}.</strong> {r.correct_text}
                                </div>
                              ) : (
                                <>
                                  <div style={{ marginTop: 6, fontSize: 12.5, color: '#b91c1c' }}>
                                    Your answer: <strong>{r.selected_option}.</strong> {r.selected_text}
                                  </div>
                                  <div style={{ marginTop: 3, fontSize: 12.5, color: '#065f46' }}>
                                    Correct answer: <strong>{r.correct_option}.</strong> {r.correct_text}
                                  </div>
                                </>
                              )}

                              {!r.is_correct && r.explanation && (
                                <div
                                  style={{
                                    marginTop: 5,
                                    fontSize: 12,
                                    color: '#475569',
                                    background: 'rgba(255,255,255,0.7)',
                                    padding: '6px 8px',
                                    borderRadius: 6,
                                    border: '1px solid rgba(148,163,184,0.25)',
                                  }}
                                >
                                  💡 {r.explanation}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  );
                })()
              ) : (
                <div style={{ textAlign: 'center', padding: 18 }}>
                  <button
                    type="button"
                    onClick={() => loadMcqs(modalState.videoId, previewQuiz)}
                    style={{
                      padding: '8px 14px',
                      border: 'none',
                      borderRadius: 8,
                      background: '#4f46e5',
                      color: '#fff',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Try Again
                  </button>
                </div>
              )}
            </>
          ) : (
            activeMcq && (
              <div style={{ padding: '14px 16px', border: '1px solid #e2e8f0', borderRadius: 12, background: '#fff' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#4f46e5' }}>
                    Question {currentIndex + 1} of {mcqs.length}
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {mcqs.map((q, i) => {
                      const isCurrent = i === currentIndex;
                      const isAns = Boolean(selectedAnswers[q.id]);
                      const isSkip = skippedIds.has(Number(q.id));
                      let bg = '#f1f5f9';
                      let fg = '#64748b';
                      let bd = '#cbd5e1';
                      if (isCurrent) {
                        bg = '#4f46e5';
                        fg = '#fff';
                        bd = '#4f46e5';
                      } else if (isAns) {
                        bg = '#d1fae5';
                        fg = '#065f46';
                        bd = '#10b981';
                      } else if (isSkip) {
                        bg = '#fef3c7';
                        fg = '#92400e';
                        bd = '#f59e0b';
                      }
                      return (
                        <span
                          key={q.id}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 999,
                            display: 'inline-grid',
                            placeItems: 'center',
                            fontSize: 11.5,
                            fontWeight: 800,
                            background: bg,
                            color: fg,
                            border: `1px solid ${bd}`,
                          }}
                        >
                          {i + 1}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div
                  style={{
                    width: '100%',
                    height: 6,
                    background: '#e2e8f0',
                    borderRadius: 999,
                    overflow: 'hidden',
                    marginBottom: 14,
                  }}
                >
                  <div style={{ width: `${progressPct}%`, height: '100%', background: '#4f46e5', transition: 'width 0.2s' }} />
                </div>

                <div style={{ fontSize: 15.5, fontWeight: 700, color: '#0f172a', lineHeight: 1.45, marginBottom: 14 }}>
                  {activeMcq.question}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 16 }}>
                  {[
                    { key: 'A', text: activeMcq.option_a },
                    { key: 'B', text: activeMcq.option_b },
                    ...(activeMcq.option_c ? [{ key: 'C', text: activeMcq.option_c }] : []),
                    ...(activeMcq.option_d ? [{ key: 'D', text: activeMcq.option_d }] : []),
                  ].map((o) => {
                    const isChosen = activeSelectedOpt === o.key;
                    return (
                      <label
                        key={o.key}
                        onClick={() => handleSelectOption(activeMcq.id, o.key)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '11px 14px',
                          border: `1.5px solid ${isChosen ? '#4f46e5' : '#e2e8f0'}`,
                          borderRadius: 10,
                          cursor: 'pointer',
                          fontSize: 13.5,
                          background: isChosen ? '#eef2ff' : '#f8fafc',
                          color: isChosen ? '#312e81' : '#0f172a',
                          fontWeight: isChosen ? 600 : 400,
                        }}
                      >
                        <input
                          type="radio"
                          name="quiz_active_ans"
                          value={o.key}
                          checked={isChosen}
                          onChange={() => handleSelectOption(activeMcq.id, o.key)}
                          style={{ width: 'auto', margin: 0, accentColor: '#4f46e5' }}
                        />
                        <span>
                          <strong>{o.key}.</strong> {o.text}
                        </span>
                      </label>
                    );
                  })}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    paddingTop: 12,
                    borderTop: '1px solid #f1f5f9',
                  }}
                >
                  <button
                    type="button"
                    onClick={handleSkipQuestion}
                    style={{
                      padding: '9px 15px',
                      borderRadius: 9,
                      border: '1px solid #fcd34d',
                      background: '#fffbeb',
                      color: '#92400e',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    ⏭️ Skip Question
                  </button>
                  <button
                    type="button"
                    disabled={!activeSelectedOpt}
                    onClick={handleNextQuestion}
                    style={{
                      padding: '9px 18px',
                      borderRadius: 9,
                      border: 'none',
                      background: activeSelectedOpt ? '#4f46e5' : '#cbd5e1',
                      color: '#fff',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: activeSelectedOpt ? 'pointer' : 'not-allowed',
                    }}
                  >
                    {isLastQuestion ? '✅ Finish Quiz' : 'Next Question →'}
                  </button>
                </div>
                <div style={{ marginTop: 8, fontSize: 11.5, color: 'var(--muted)', textAlign: 'right' }}>
                  {activeSelectedOpt
                    ? 'Answer selected — ready to continue.'
                    : 'Select an answer to unlock Next, or click Skip Question.'}
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
