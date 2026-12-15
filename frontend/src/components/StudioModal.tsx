import { useRef, useState } from 'react';
import {
  Download,
  Edit3,
  FolderPlus,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../api';
import type { Category, Question, QuizPack } from '../types';

const ICON_SUGGESTIONS = ['🎄', '🎾', '⚔️', '🧙', '💍', '🎲', '🎬', '🎵', '🍕', '⚽', '📚', '🧠', '🍷', '❄️'];
const LETTERS = ['A', 'B', 'C', 'D'];

interface StudioModalProps {
  pack: QuizPack;
  initialCategoryId?: string;
  storageMode?: 'backend' | 'browser';
  onPackUpdated: (pack: QuizPack) => void;
  onClose: () => void;
}

type StudioTab = 'questions' | 'categories' | 'pack';

interface QuestionDraft {
  id: string | null;
  category_id: string;
  prompt: string;
  choices: [string, string, string, string];
  correct_index: number;
  difficulty: number;
  explanation: string;
}

export function StudioModal({
  pack,
  initialCategoryId,
  storageMode = 'browser',
  onPackUpdated,
  onClose,
}: StudioModalProps) {
  const [tab, setTab] = useState<StudioTab>('questions');
  const [selectedCatId, setSelectedCatId] = useState<string>(
    initialCategoryId && pack.categories.some((c) => c.id === initialCategoryId)
      ? initialCategoryId
      : pack.categories[0]?.id ?? ''
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Question draft state
  const [editingDraft, setEditingDraft] = useState<QuestionDraft | null>(null);

  // Category editor state
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('🎄');
  const [catTagline, setCatTagline] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  // Pack settings state
  const [packTitle, setPackTitle] = useState(pack.title);
  const [packSubtitle, setPackSubtitle] = useState(pack.subtitle);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const flashStatus = (msg: string) => {
    setErrorMsg(null);
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(null), 3200);
  };

  const refreshPack = async (message?: string) => {
    const fresh = await api.getPack();
    onPackUpdated(fresh);
    if (message) flashStatus(message);
  };

  const openNewQuestion = () => {
    setEditingDraft({
      id: null,
      category_id: selectedCatId || pack.categories[0]?.id || '',
      prompt: '',
      choices: ['', '', '', ''],
      correct_index: 0,
      difficulty: 2,
      explanation: '',
    });
  };

  const openEditQuestion = (q: Question) => {
    setEditingDraft({
      id: q.id,
      category_id: q.category_id,
      prompt: q.prompt,
      choices: [...q.choices] as [string, string, string, string],
      correct_index: q.correct_index,
      difficulty: q.difficulty,
      explanation: q.explanation ?? '',
    });
  };

  const saveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDraft) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const payload = {
        category_id: editingDraft.category_id,
        prompt: editingDraft.prompt,
        choices: editingDraft.choices,
        correct_index: editingDraft.correct_index,
        difficulty: editingDraft.difficulty,
        explanation: editingDraft.explanation.trim() ? editingDraft.explanation.trim() : null,
      };
      if (editingDraft.id) {
        await api.updateQuestion(editingDraft.id, payload);
        await refreshPack('Question updated and saved.');
      } else {
        await api.createQuestion(payload);
        await refreshPack('New question added and saved.');
      }
      setEditingDraft(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save question');
    } finally {
      setSaving(false);
    }
  };

  const removeQuestion = async (id: string) => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const updated = await api.deleteQuestion(id);
      onPackUpdated(updated);
      flashStatus('Question deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete question');
    } finally {
      setSaving(false);
    }
  };

  const startEditCategory = (cat: Category) => {
    setEditingCatId(cat.id);
    setCatName(cat.name);
    setCatIcon(cat.icon);
    setCatTagline(cat.tagline);
  };

  const clearCategoryForm = () => {
    setEditingCatId(null);
    setCatName('');
    setCatIcon('🎄');
    setCatTagline('');
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      if (editingCatId) {
        await api.updateCategory(editingCatId, {
          name: catName,
          icon: catIcon,
          tagline: catTagline,
        });
        await refreshPack('Category updated.');
      } else {
        const created = await api.createCategory({
          name: catName,
          icon: catIcon,
          tagline: catTagline,
        });
        await refreshPack(`Added category "${created.name}".`);
        setSelectedCatId(created.id);
      }
      clearCategoryForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const removeCategory = async (id: string) => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const updated = await api.deleteCategory(id);
      onPackUpdated(updated);
      if (selectedCatId === id) {
        setSelectedCatId(updated.categories[0]?.id ?? '');
      }
      flashStatus('Category removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove category');
    } finally {
      setSaving(false);
    }
  };

  const savePackMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const updated = await api.replacePack({
        ...pack,
        title: packTitle.trim() || 'Friendsmas Trivia',
        subtitle: packSubtitle.trim(),
      });
      onPackUpdated(updated);
      flashStatus('Game title & subtitle saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update pack details');
    } finally {
      setSaving(false);
    }
  };

  const exportPackJson = () => {
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'friendsmas-quiz-pack.json';
    a.click();
    URL.revokeObjectURL(url);
    flashStatus('Downloaded friendsmas-quiz-pack.json');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as QuizPack;
      const updated = await api.replacePack(parsed);
      onPackUpdated(updated);
      setPackTitle(updated.title);
      setPackSubtitle(updated.subtitle);
      setSelectedCatId(updated.categories[0]?.id ?? '');
      flashStatus(`Imported "${updated.title}" (${updated.questions.length} questions).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid JSON pack file');
    } finally {
      setSaving(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleResetPack = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const fresh = await api.resetPack();
      onPackUpdated(fresh);
      setPackTitle(fresh.title);
      setPackSubtitle(fresh.subtitle);
      setSelectedCatId(fresh.categories[0]?.id ?? '');
      flashStatus('Restored default Friendsmas question pack.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reset pack');
    } finally {
      setSaving(false);
    }
  };

  const filteredQuestions = pack.questions
    .filter((q) => q.category_id === selectedCatId)
    .sort((a, b) => a.difficulty - b.difficulty);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Question & Category Studio">
      <div className="paper-sheet studio-modal">
        <div className="studio-header">
          <div>
            <h2>Friendsmas Config Studio</h2>
            <p className="panel-hint" style={{ margin: '0.15rem 0 0' }}>
              {storageMode === 'backend'
                ? 'All edits persist automatically to the Rust server’s JSON store.'
                : 'All edits persist automatically to this browser’s local storage.'}
            </p>
          </div>
          <button
            id="close-studio-btn"
            type="button"
            className="btn btn-light btn-icon"
            onClick={onClose}
            aria-label="Close Studio"
          >
            <X size={18} />
          </button>
        </div>

        <div className="studio-tabs" role="tablist">
          <button
            id="studio-tab-questions"
            type="button"
            role="tab"
            aria-selected={tab === 'questions'}
            className={`studio-tab ${tab === 'questions' ? 'active' : ''}`}
            onClick={() => setTab('questions')}
          >
            Questions ({pack.questions.length})
          </button>
          <button
            id="studio-tab-categories"
            type="button"
            role="tab"
            aria-selected={tab === 'categories'}
            className={`studio-tab ${tab === 'categories' ? 'active' : ''}`}
            onClick={() => setTab('categories')}
          >
            Categories ({pack.categories.length})
          </button>
          <button
            id="studio-tab-pack"
            type="button"
            role="tab"
            aria-selected={tab === 'pack'}
            className={`studio-tab ${tab === 'pack' ? 'active' : ''}`}
            onClick={() => setTab('pack')}
          >
            Pack &amp; Import/Export
          </button>
        </div>

        <div className="studio-body">
          {errorMsg && (
            <div className="alert-banner" role="alert">
              <span>{errorMsg}</span>
            </div>
          )}
          {statusMsg && (
            <div className="notice-banner">
              {statusMsg}
            </div>
          )}

          {/* TAB 1: QUESTIONS */}
          {tab === 'questions' && (
            <div>
              <div className="studio-toolbar">
                <div className="category-pills-bar">
                  {pack.categories.map((cat) => {
                    const count = pack.questions.filter((q) => q.category_id === cat.id).length;
                    return (
                      <button
                        key={cat.id}
                        id={`studio-filter-${cat.id}`}
                        type="button"
                        className={`cat-filter-pill ${selectedCatId === cat.id ? 'active' : ''}`}
                        onClick={() => {
                          setSelectedCatId(cat.id);
                          setEditingDraft(null);
                        }}
                      >
                        {cat.icon} {cat.name} ({count})
                      </button>
                    );
                  })}
                </div>
                <button
                  id="studio-add-question-btn"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={openNewQuestion}
                >
                  <Plus size={15} />
                  Add Question
                </button>
              </div>

              {selectedCatId === 'friends-lore' && (
                <div className="lore-tip-banner">
                  <strong>Make Friends Lore personal:</strong> Click <em>Edit</em> on any question below to drop in your friend group&apos;s actual names, trips, and inside jokes — or add brand-new ones!
                </div>
              )}

              {editingDraft && (
                <form className="question-editor-card" onSubmit={saveQuestion}>
                  <h3 style={{ margin: '0 0 0.9rem', fontSize: '1.1rem' }}>
                    {editingDraft.id ? 'Edit Question' : 'New Multiple-Choice Question'}
                  </h3>

                  <div className="rules-grid">
                    <div className="field-group">
                      <label className="field-label" htmlFor="q-draft-category">
                        Category
                      </label>
                      <select
                        id="q-draft-category"
                        className="select-input"
                        value={editingDraft.category_id}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, category_id: e.target.value })
                        }
                      >
                        {pack.categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.icon} {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field-group">
                      <label className="field-label" htmlFor="q-draft-difficulty">
                        Difficulty (1 = Chill, 5 = Hard)
                      </label>
                      <select
                        id="q-draft-difficulty"
                        className="select-input"
                        value={editingDraft.difficulty}
                        onChange={(e) =>
                          setEditingDraft({
                            ...editingDraft,
                            difficulty: parseInt(e.target.value, 10),
                          })
                        }
                      >
                        {[1, 2, 3, 4, 5].map((d) => (
                          <option key={d} value={d}>
                            Level {d} {d === 1 ? '(Warm-up)' : d === 5 ? '(Boss)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field-group full-span">
                      <label className="field-label" htmlFor="q-draft-prompt">
                        Question Prompt
                      </label>
                      <textarea
                        id="q-draft-prompt"
                        className="textarea-input"
                        rows={2}
                        required
                        value={editingDraft.prompt}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, prompt: e.target.value })
                        }
                        placeholder="Ask something fun..."
                      />
                    </div>

                    {editingDraft.choices.map((choice, idx) => (
                      <div key={idx} className="field-group">
                        <label className="field-label" htmlFor={`q-draft-choice-${idx}`}>
                          Choice {LETTERS[idx]}{' '}
                          {editingDraft.correct_index === idx ? '(Correct Answer)' : ''}
                        </label>
                        <div className="choice-edit-row">
                          <input
                            type="radio"
                            name="correct_choice"
                            checked={editingDraft.correct_index === idx}
                            onChange={() =>
                              setEditingDraft({ ...editingDraft, correct_index: idx })
                            }
                            aria-label={`Mark choice ${LETTERS[idx]} as correct`}
                          />
                          <input
                            id={`q-draft-choice-${idx}`}
                            type="text"
                            className="text-input"
                            required
                            value={choice}
                            onChange={(e) => {
                              const next = [...editingDraft.choices] as [
                                string,
                                string,
                                string,
                                string,
                              ];
                              next[idx] = e.target.value;
                              setEditingDraft({ ...editingDraft, choices: next });
                            }}
                            placeholder={`Option ${LETTERS[idx]}`}
                          />
                        </div>
                      </div>
                    ))}

                    <div className="field-group full-span">
                      <label className="field-label" htmlFor="q-draft-explanation">
                        Optional Lore Note / Explanation (shown after reveal)
                      </label>
                      <input
                        id="q-draft-explanation"
                        type="text"
                        className="text-input"
                        value={editingDraft.explanation}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, explanation: e.target.value })
                        }
                        placeholder="Fun fact or story behind the answer..."
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                    <button
                      type="button"
                      className="btn btn-light btn-sm"
                      onClick={() => setEditingDraft(null)}
                    >
                      Cancel
                    </button>
                    <button
                      id="studio-save-question-btn"
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={saving}
                    >
                      <Save size={14} />
                      {saving ? 'Saving…' : 'Save Question'}
                    </button>
                  </div>
                </form>
              )}

              <div className="studio-question-list">
                {filteredQuestions.length === 0 ? (
                  <p className="panel-hint">
                    No questions in this category yet. Click &ldquo;Add Question&rdquo; to create one!
                  </p>
                ) : (
                  filteredQuestions.map((q) => (
                    <div key={q.id} className="studio-question-row">
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <p className="studio-q-prompt">
                          <span style={{ color: 'var(--cobalt)', marginRight: '0.4rem', fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
                            [L{q.difficulty}]
                          </span>
                          {q.prompt}
                        </p>
                        <div className="studio-q-choices">
                          {q.choices.map((c, idx) => (
                            <span
                              key={idx}
                              className={`studio-q-choice ${idx === q.correct_index ? 'is-correct' : ''}`}
                            >
                              {LETTERS[idx]}: {c}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                        <button
                          id={`edit-q-${q.id}`}
                          type="button"
                          className="btn btn-light btn-sm"
                          onClick={() => openEditQuestion(q)}
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                        <button
                          id={`delete-q-${q.id}`}
                          type="button"
                          className="btn btn-danger-soft btn-sm"
                          onClick={() => removeQuestion(q.id)}
                          disabled={saving}
                          aria-label="Delete question"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 2: CATEGORIES */}
          {tab === 'categories' && (
            <div>
              <form className="question-editor-card" onSubmit={saveCategory}>
                <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.1rem' }}>
                  {editingCatId ? 'Edit Category' : 'Add Custom Category'}
                </h3>
                <div className="rules-grid">
                  <div className="field-group">
                    <label className="field-label" htmlFor="cat-name-input">
                      Category Name
                    </label>
                    <input
                      id="cat-name-input"
                      type="text"
                      className="text-input"
                      required
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="e.g. Holiday Movies"
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="cat-icon-input">
                      Emoji Icon
                    </label>
                    <input
                      id="cat-icon-input"
                      type="text"
                      className="text-input"
                      value={catIcon}
                      onChange={(e) => setCatIcon(e.target.value)}
                      maxLength={4}
                    />
                  </div>
                  <div className="field-group full-span">
                    <div className="segmented">
                      {ICON_SUGGESTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          className={`seg-btn ${catIcon === emoji ? 'active' : ''}`}
                          onClick={() => setCatIcon(emoji)}
                          style={{ flex: '0 0 auto', padding: '0.35rem 0.55rem' }}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="field-group full-span">
                    <label className="field-label" htmlFor="cat-tagline-input">
                      Short Tagline
                    </label>
                    <input
                      id="cat-tagline-input"
                      type="text"
                      className="text-input"
                      value={catTagline}
                      onChange={(e) => setCatTagline(e.target.value)}
                      placeholder="Short flavor text shown in the lobby"
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.9rem' }}>
                  {editingCatId && (
                    <button type="button" className="btn btn-light btn-sm" onClick={clearCategoryForm}>
                      Cancel
                    </button>
                  )}
                  <button
                    id="studio-save-category-btn"
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={saving}
                  >
                    <FolderPlus size={14} />
                    {editingCatId ? 'Update Category' : 'Add Category'}
                  </button>
                </div>
              </form>

              <div className="studio-question-list">
                {pack.categories.map((cat) => {
                  const qCount = pack.questions.filter((q) => q.category_id === cat.id).length;
                  return (
                    <div key={cat.id} className="studio-question-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{ fontSize: '1.5rem' }}>{cat.icon}</span>
                        <div>
                          <div style={{ fontWeight: 700 }}>{cat.name}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                            {cat.tagline || 'No tagline'} · {qCount} questions
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-light btn-sm"
                          onClick={() => startEditCategory(cat)}
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-soft btn-sm"
                          disabled={saving || pack.categories.length <= 1}
                          onClick={() => removeCategory(cat.id)}
                          aria-label={`Delete ${cat.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: PACK & IMPORT/EXPORT */}
          {tab === 'pack' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <form className="question-editor-card" onSubmit={savePackMeta}>
                <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.1rem' }}>Event Branding</h3>
                <div className="rules-grid">
                  <div className="field-group">
                    <label className="field-label" htmlFor="pack-title-input">
                      Quiz Title
                    </label>
                    <input
                      id="pack-title-input"
                      type="text"
                      className="text-input"
                      value={packTitle}
                      onChange={(e) => setPackTitle(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="pack-subtitle-input">
                      Subtitle
                    </label>
                    <input
                      id="pack-subtitle-input"
                      type="text"
                      className="text-input"
                      value={packSubtitle}
                      onChange={(e) => setPackSubtitle(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.9rem' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                    <Save size={14} />
                    Save Branding
                  </button>
                </div>
              </form>

              <div className="question-editor-card">
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem' }}>
                  Backup, Share &amp; Reset Pack
                </h3>
                <p className="panel-hint" style={{ marginBottom: '1rem' }}>
                  Export your entire Friendsmas question bank as JSON to share or edit in bulk, then import it back anytime.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                  <button
                    id="export-pack-btn"
                    type="button"
                    className="btn btn-light"
                    onClick={exportPackJson}
                  >
                    <Download size={15} />
                    Export JSON Pack
                  </button>
                  <button
                    id="import-pack-btn"
                    type="button"
                    className="btn btn-light"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={saving}
                  >
                    <Upload size={15} />
                    Import JSON Pack
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    style={{ display: 'none' }}
                    onChange={handleImportFile}
                  />
                  <button
                    id="reset-pack-btn"
                    type="button"
                    className="btn btn-danger-soft"
                    onClick={handleResetPack}
                    disabled={saving}
                  >
                    <RotateCcw size={15} />
                    Restore Built-in Defaults
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
