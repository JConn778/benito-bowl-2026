import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { PropBet, User, UserAnswer, getOptionsArray, groupByCategory } from '@/types/propBets';
import { toast } from 'sonner';
import {
  CheckCircle, Circle, Trash2, Users, Lock, Unlock, Loader2, X, Eye, ChevronDown, ChevronUp, Plus, ListPlus,
  Pencil, ArrowUp, ArrowDown, Upload, Download,
} from 'lucide-react';
import { AppScreen, ErrorScreen, LoadingScreen } from '@/components/AppScreen';
import { CSV_TEMPLATE, parseQuestionsCsv } from '@/lib/questionsCsv';

// In the Lantern Bay build there's no server and no password: the host is
// whoever runs the game on this device. The real app keeps the password gate.
const IS_DEMO = import.meta.env.VITE_DEMO === 'true';

interface AdminData {
  propBets: PropBet[];
  stats: { totalUsers: number; answeredUsers: number };
  users: User[];
  userAnswers: UserAnswer[];
  submissionsLocked: boolean;
}

function Collapsible({ icon, title, open, onToggle, children }: {
  icon: React.ReactNode; title: string; open: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <section className="glass-card rounded-xl p-4 mb-6">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full flex items-center justify-between text-foreground font-medium"
      >
        <span className="flex items-center gap-2">{icon}{title}</span>
        {open ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
      </button>
      {open && <div className="mt-4">{children}</div>}
    </section>
  );
}

export default function Admin() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [demoState, setDemoState] = useState<'checking' | 'ok' | 'blocked'>('checking');
  const [demoMessage, setDemoMessage] = useState('');

  const [propBets, setPropBets] = useState<PropBet[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [stats, setStats] = useState({ totalUsers: 0, answeredUsers: 0 });
  const [users, setUsers] = useState<User[]>([]);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [submissionsLocked, setSubmissionsLocked] = useState(false);

  const [showPlayers, setShowPlayers] = useState(false);
  const [showPlayerAnswers, setShowPlayerAnswers] = useState(false);
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [expandedPlayer, setExpandedPlayer] = useState<string | null>(null);
  const [isTogglingLock, setIsTogglingLock] = useState(false);
  const [savingBetId, setSavingBetId] = useState<string | null>(null);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [clearingBetId, setClearingBetId] = useState<string | null>(null);

  const [newQuestion, setNewQuestion] = useState({ text: '', category: '', options: '', isText: false });
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ text: '', category: '', options: '', isText: false });
  const [movingId, setMovingId] = useState<string | null>(null);
  const [importReplace, setImportReplace] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const call = (body: Record<string, unknown>, password = adminPassword) =>
    supabase.functions.invoke('admin-operations', { body, headers: { 'x-admin-password': password } });

  const applyData = (data: AdminData, resetAnswers = false) => {
    setPropBets(data.propBets || []);
    setStats(data.stats);
    setUsers(data.users || []);
    setUserAnswers(data.userAnswers || []);
    setSubmissionsLocked(data.submissionsLocked || false);
    if (resetAnswers) {
      const current: Record<string, string> = {};
      (data.propBets || []).forEach((bet) => {
        if (bet.correct_answer) current[bet.id] = bet.correct_answer;
      });
      setAnswers(current);
    }
  };

  const refresh = async (resetAnswers = false) => {
    const { data } = await call({ action: 'get_admin_data' });
    if (data) applyData(data, resetAnswers);
  };

  useEffect(() => {
    if (!IS_DEMO) return;
    call({ action: 'get_admin_data' }, '').then(({ data, error }) => {
      if (error || !data) {
        setDemoMessage(error?.message || '');
        setDemoState('blocked');
        return;
      }
      setIsAuthenticated(true);
      applyData(data, true);
      setDemoState('ok');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput) return;
    setIsLoading(true);
    try {
      // Validated server-side; the password is never stored in client code
      const { data, error } = await call({ action: 'get_admin_data' }, passwordInput);
      if (error || !data) {
        setPasswordInput('');
        toast.error('Wrong password');
        return;
      }
      setAdminPassword(passwordInput);
      setIsAuthenticated(true);
      applyData(data, true);
    } catch (error) {
      console.error('Auth error:', error);
      toast.error('Could not reach the server');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleLock = async () => {
    setIsTogglingLock(true);
    try {
      const { error } = await call({ action: 'toggle_submissions_lock', locked: !submissionsLocked });
      if (error) throw error;
      setSubmissionsLocked(!submissionsLocked);
      toast.success(submissionsLocked ? 'Picks reopened' : 'Picks locked. Players are revealed!');
    } catch (error) {
      console.error('Error toggling lock:', error);
      toast.error('Failed to change lock');
    } finally {
      setIsTogglingLock(false);
    }
  };

  const saveAnswer = async (betId: string, value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setAnswers(prev => ({ ...prev, [betId]: trimmed }));
    setSavingBetId(betId);
    try {
      const { error } = await call({ action: 'save_and_grade', answers: { [betId]: trimmed } });
      if (error) throw error;
      toast.success('Answer saved & everyone re-graded');
      await refresh();
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Failed to save answer');
    } finally {
      setSavingBetId(null);
    }
  };

  const handleClearAnswer = async (betId: string) => {
    if (!confirm('Clear the correct answer for this question?')) return;
    setClearingBetId(betId);
    try {
      const { error } = await call({ action: 'clear_answer', bet_id: betId });
      if (error) throw error;
      setAnswers(prev => {
        const next = { ...prev };
        delete next[betId];
        return next;
      });
      await refresh();
      toast.success('Answer cleared');
    } catch (error) {
      console.error('Error clearing answer:', error);
      toast.error('Failed to clear answer');
    } finally {
      setClearingBetId(null);
    }
  };

  const handleClearAllAnswers = async () => {
    if (!confirm('Clear every correct answer and reset all scores to 0?')) return;
    setIsClearingAll(true);
    try {
      const { error } = await call({ action: 'clear_all_answers' });
      if (error) throw error;
      setAnswers({});
      await refresh();
      toast.success('All answers cleared');
    } catch (error) {
      console.error('Error clearing all answers:', error);
      toast.error('Failed to clear answers');
    } finally {
      setIsClearingAll(false);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Remove ${userName} and their picks?`)) return;
    try {
      const { error } = await call({ action: 'delete_user', user_id: userId });
      if (error) throw error;
      setUsers(prev => prev.filter(u => u.id !== userId));
      setStats(prev => ({ ...prev, totalUsers: prev.totalUsers - 1 }));
      toast.success(`${userName} removed`);
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Failed to remove player');
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const options = newQuestion.isText ? [] : newQuestion.options.split(',').map(o => o.trim()).filter(Boolean);
    if (!newQuestion.text.trim() || !newQuestion.category.trim()) {
      toast.error('Add the question and a category');
      return;
    }
    if (!newQuestion.isText && options.length < 2) {
      toast.error('Add at least two comma-separated options');
      return;
    }
    setIsAddingQuestion(true);
    try {
      const { error } = await call({
        action: 'add_question',
        question_text: newQuestion.text.trim(),
        category: newQuestion.category.trim(),
        options,
        is_text_input: newQuestion.isText,
      });
      if (error) throw error;
      setNewQuestion(q => ({ ...q, text: '', options: '' }));
      await refresh();
      toast.success('Question added');
    } catch (error) {
      console.error('Error adding question:', error);
      toast.error('Failed to add question');
    } finally {
      setIsAddingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (bet: PropBet) => {
    if (!confirm(`Delete question ${bet.sort_order}? Players' answers to it are removed too.`)) return;
    try {
      const { error } = await call({ action: 'delete_question', bet_id: bet.id });
      if (error) throw error;
      await refresh();
      toast.success('Question deleted');
    } catch (error) {
      console.error('Error deleting question:', error);
      toast.error('Failed to delete question');
    }
  };

  const startEdit = (bet: PropBet) => {
    setEditingId(bet.id);
    setEditDraft({
      text: bet.question_text,
      category: bet.category,
      options: getOptionsArray(bet.options).join(', '),
      isText: bet.is_text_input,
    });
  };

  const handleEditSave = async (e: React.FormEvent, bet: PropBet) => {
    e.preventDefault();
    const options = editDraft.isText ? [] : editDraft.options.split(',').map(o => o.trim()).filter(Boolean);
    if (!editDraft.text.trim() || !editDraft.category.trim()) {
      toast.error('A question needs text and a category');
      return;
    }
    if (!editDraft.isText && options.length < 2) {
      toast.error('Add at least two comma-separated options');
      return;
    }
    const removed = getOptionsArray(bet.options).filter(o => !options.includes(o));
    if (!bet.is_text_input && removed.length && !confirm(`Remove option${removed.length > 1 ? 's' : ''} "${removed.join('", "')}"? Picks for removed options are cleared.`)) return;
    try {
      const { error } = await call({
        action: 'edit_question',
        bet_id: bet.id,
        question_text: editDraft.text.trim(),
        category: editDraft.category.trim(),
        options,
        is_text_input: editDraft.isText,
      });
      if (error) throw error;
      setEditingId(null);
      await refresh(true);
      toast.success('Question updated');
    } catch (error) {
      console.error('Error editing question:', error);
      toast.error('Failed to update question');
    }
  };

  const handleMove = async (bet: PropBet, direction: -1 | 1) => {
    setMovingId(bet.id);
    try {
      const { error } = await call({ action: 'move_question', bet_id: bet.id, direction });
      if (error) throw error;
      await refresh();
    } catch (error) {
      console.error('Error moving question:', error);
      toast.error('Failed to move question');
    } finally {
      setMovingId(null);
    }
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 200_000) {
      toast.error('That file is too big for a question list');
      return;
    }
    const { questions, errors } = parseQuestionsCsv(await file.text());
    if (!questions.length) {
      toast.error(errors[0] || 'No questions found in that file');
      return;
    }
    const msg = importReplace
      ? `Replace all ${propBets.length} questions with ${questions.length} from the file? Everyone's picks are cleared.`
      : `Add ${questions.length} questions from the file?`;
    if (!confirm(errors.length ? `${msg}\n\n${errors.length} line(s) were skipped: ${errors.slice(0, 3).join('; ')}` : msg)) return;
    setIsImporting(true);
    try {
      const { error } = await call({ action: 'import_questions', questions, replace: importReplace });
      if (error) throw error;
      await refresh(true);
      toast.success(`Imported ${questions.length} questions`);
    } catch (error) {
      console.error('Error importing questions:', error);
      toast.error('Failed to import questions');
    } finally {
      setIsImporting(false);
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'questions-template.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const sortedBets = [...propBets].sort((a, b) => a.sort_order - b.sort_order);
  const grouped = groupByCategory(propBets);
  const categories = grouped.map(g => g.category);
  const usersWithSubmissions = users.filter(u => userAnswers.some(a => a.user_id === u.id));
  const answeredQuestions = propBets.filter(b => b.correct_answer?.trim()).length;

  if (IS_DEMO && demoState === 'checking') return <LoadingScreen label="Opening the host panel…" />;
  if (IS_DEMO && demoState === 'blocked') {
    return (
      <ErrorScreen message={demoMessage || "Only the host's phone can enter answers."}>
        <a href="#/" className="block text-primary underline">Go to the start screen</a>
      </ErrorScreen>
    );
  }

  // Password gate
  if (!isAuthenticated) {
    return (
      <AppScreen>
        <main className="min-h-screen flex items-center justify-center p-4">
          <form onSubmit={handlePasswordSubmit} className="w-full max-w-xs glass-card rounded-xl p-6 space-y-4">
            <h1 className="text-xl font-bold text-foreground text-center">Host panel</h1>
            <div className="space-y-2">
              <Label htmlFor="admin-password" className="text-foreground">Admin password</Label>
              <Input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="bg-input border-accent/30 text-foreground"
                autoFocus
                disabled={isLoading}
              />
            </div>
            <Button type="submit" disabled={isLoading || !passwordInput} className="w-full btn-gold">
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enter'}
            </Button>
          </form>
        </main>
      </AppScreen>
    );
  }

  return (
    <AppScreen className="pb-8 p-4">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-foreground mb-1">Host panel</h1>
        <p className="text-muted-foreground">Lock picks at kickoff, then set answers as the game plays out.</p>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="glass-card rounded-xl p-4 text-center">
          <p className="text-3xl font-black text-primary">{stats.totalUsers}</p>
          <p className="text-sm text-muted-foreground">Players</p>
        </div>
        <div className="glass-card rounded-xl p-4 text-center">
          <p className="text-3xl font-black text-accent">{stats.answeredUsers}</p>
          <p className="text-sm text-muted-foreground">Submitted picks</p>
        </div>
      </div>

      {/* Submissions Lock Toggle */}
      <section className="glass-card rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {submissionsLocked ? <Lock className="w-5 h-5 text-destructive" /> : <Unlock className="w-5 h-5 text-primary" />}
            <div>
              <p className="text-foreground font-medium">{submissionsLocked ? 'Picks locked' : 'Picks open'}</p>
              <p className="text-sm text-muted-foreground">
                {submissionsLocked ? 'Everyone can see everyone’s picks' : 'Players can join and change picks'}
              </p>
            </div>
          </div>
          <Button onClick={handleToggleLock} disabled={isTogglingLock} variant={submissionsLocked ? 'default' : 'destructive'} size="sm">
            {isTogglingLock ? <Loader2 className="w-4 h-4 animate-spin" /> : submissionsLocked ? 'Reopen' : 'Lock'}
          </Button>
        </div>
      </section>

      <Collapsible
        icon={<Users className="w-5 h-5 text-primary" />}
        title={`Manage players (${users.length})`}
        open={showPlayers}
        onToggle={() => setShowPlayers(!showPlayers)}
      >
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {users.map(u => (
            <div key={u.id} className="flex items-center justify-between p-3 bg-background/50 rounded-lg">
              <div className="min-w-0">
                <p className="text-foreground font-medium truncate">{u.name}</p>
                <p className="text-sm text-muted-foreground truncate">{u.group_name} • {u.total_score} pts</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDeleteUser(u.id, u.name)}
                aria-label={`Remove ${u.name}`}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
          {users.length === 0 && <p className="text-muted-foreground text-center py-4">No players yet</p>}
        </div>
      </Collapsible>

      <Collapsible
        icon={<Eye className="w-5 h-5 text-accent" />}
        title={`Player answers (${usersWithSubmissions.length} submitted)`}
        open={showPlayerAnswers}
        onToggle={() => setShowPlayerAnswers(!showPlayerAnswers)}
      >
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {usersWithSubmissions.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No submissions yet</p>
          ) : (
            usersWithSubmissions.map(u => {
              const playerAnswers = userAnswers.filter(a => a.user_id === u.id);
              const isExpanded = expandedPlayer === u.id;
              return (
                <div key={u.id} className="bg-background/50 rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedPlayer(isExpanded ? null : u.id)}
                    aria-expanded={isExpanded}
                    className="w-full flex items-center justify-between p-3 hover:bg-background/70 transition-colors"
                  >
                    <div className="text-left min-w-0">
                      <p className="text-foreground font-medium truncate">{u.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {u.group_name} • {playerAnswers.length} answers • {u.total_score} pts
                      </p>
                    </div>
                    {isExpanded ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
                  </button>
                  {isExpanded && (
                    <div className="px-3 pb-3 space-y-2">
                      {playerAnswers
                        .map(answer => ({ answer, bet: propBets.find(b => b.id === answer.prop_bet_id) }))
                        .sort((a, b) => (a.bet?.sort_order || 0) - (b.bet?.sort_order || 0))
                        .map(({ answer, bet }) => (
                          <div
                            key={answer.id}
                            className={`p-2 rounded text-sm ${
                              answer.is_correct === true
                                ? 'bg-primary/20 border border-primary/30'
                                : answer.is_correct === false
                                  ? 'bg-destructive/20 border border-destructive/30'
                                  : 'bg-muted/30'
                            }`}
                          >
                            <p className="text-muted-foreground text-xs mb-1 line-clamp-1">
                              {bet?.sort_order}. {bet?.question_text}
                            </p>
                            <p className="text-foreground font-medium flex items-center gap-2">
                              {answer.answer}
                              {answer.is_correct === true && <CheckCircle className="w-4 h-4 text-primary" aria-label="Correct" />}
                              {answer.is_correct === false && <X className="w-4 h-4 text-destructive" aria-label="Wrong" />}
                            </p>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </Collapsible>

      <Collapsible
        icon={<ListPlus className="w-5 h-5 text-primary" />}
        title={`Questions (${propBets.length})`}
        open={showAddQuestion}
        onToggle={() => setShowAddQuestion(!showAddQuestion)}
      >
        <form onSubmit={handleAddQuestion} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="q-text" className="text-foreground">Question</Label>
            <Input
              id="q-text"
              value={newQuestion.text}
              onChange={(e) => setNewQuestion(q => ({ ...q, text: e.target.value }))}
              placeholder="Will the anthem run over 2 minutes?"
              className="bg-input border-accent/30 text-foreground"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="q-cat" className="text-foreground">Category</Label>
            <Input
              id="q-cat"
              list="q-cat-list"
              value={newQuestion.category}
              onChange={(e) => setNewQuestion(q => ({ ...q, category: e.target.value }))}
              placeholder="Pre-Game Props"
              className="bg-input border-accent/30 text-foreground"
            />
            <datalist id="q-cat-list">
              {categories.map(c => <option key={c} value={c} />)}
            </datalist>
          </div>
          <label className="flex items-center gap-2 text-foreground text-sm">
            <input
              type="checkbox"
              checked={newQuestion.isText}
              onChange={(e) => setNewQuestion(q => ({ ...q, isText: e.target.checked }))}
              className="w-4 h-4 accent-[#C1A378]"
            />
            Free-text answer (no options)
          </label>
          {!newQuestion.isText && (
            <div className="space-y-1">
              <Label htmlFor="q-opts" className="text-foreground">Options, comma-separated</Label>
              <Input
                id="q-opts"
                value={newQuestion.options}
                onChange={(e) => setNewQuestion(q => ({ ...q, options: e.target.value }))}
                placeholder="Over, Under"
                className="bg-input border-accent/30 text-foreground"
              />
            </div>
          )}
          <Button type="submit" disabled={isAddingQuestion} className="w-full btn-gold">
            {isAddingQuestion ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4 mr-1" /> Add question</>}
          </Button>
          <p className="text-xs text-muted-foreground">Edit, reorder or delete questions with the buttons on each card below.</p>
        </form>
        <div className="mt-5 pt-4 border-t border-white/10 space-y-3">
          <h3 className="text-foreground font-semibold flex items-center gap-2"><Upload className="w-4 h-4 text-primary" /> Import from CSV</h3>
          <p className="text-xs text-muted-foreground">
            Columns: Category, Question, Options. Separate options with "|", or write [Text] for a free-text answer.
          </p>
          <label className="flex items-center gap-2 text-foreground text-sm">
            <input
              type="checkbox"
              checked={importReplace}
              onChange={(e) => setImportReplace(e.target.checked)}
              className="w-4 h-4 accent-[#C1A378]"
            />
            Replace all current questions
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className={`btn-gold rounded-md h-10 flex items-center justify-center text-sm cursor-pointer ${isImporting ? 'opacity-50 pointer-events-none' : ''}`}>
              {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Upload className="w-4 h-4 mr-1" /> Choose CSV</>}
              <input
                type="file"
                accept=".csv,text/csv,text/plain"
                className="sr-only"
                onChange={(e) => {
                  handleImport(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            <Button type="button" variant="ghost" className="text-foreground h-10" onClick={downloadTemplate}>
              <Download className="w-4 h-4 mr-1" /> Template
            </Button>
          </div>
        </div>
      </Collapsible>

      {/* Progress & Clear All */}
      <section className="glass-card rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-foreground font-medium">Answers set</span>
            <span className="text-primary font-bold ml-2">{answeredQuestions}/{propBets.length}</span>
          </div>
          {answeredQuestions > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAllAnswers}
              disabled={isClearingAll}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              {isClearingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4 mr-1" />}
              Clear all
            </Button>
          )}
        </div>
      </section>

      {/* Questions by Category */}
      <div className="space-y-8">
        {propBets.length === 0 && (
          <p className="glass-card rounded-xl p-6 text-center text-muted-foreground">
            No questions yet. Add your first one above.
          </p>
        )}
        {grouped.map(({ category, bets }) => (
          <section key={category}>
            <h2 className="category-header">{category}</h2>
            <div className="space-y-4">
              {bets.map((bet) => {
                const saved = bet.correct_answer?.trim();
                return (
                  <div key={bet.id} className="glass-card rounded-xl p-4">
                    <div className="flex items-start gap-3 mb-3">
                      {saved ? (
                        <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" aria-label="Answer set" />
                      ) : (
                        <Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" aria-label="No answer yet" />
                      )}
                      <p className="text-foreground font-medium flex-1">
                        <span className="text-primary mr-2">{bet.sort_order}.</span>
                        {bet.question_text}
                      </p>
                      {saved && (
                        <button
                          type="button"
                          onClick={() => handleClearAnswer(bet.id)}
                          disabled={clearingBetId === bet.id}
                          className="text-destructive hover:text-destructive/80 p-1"
                          aria-label="Clear correct answer"
                        >
                          {clearingBetId === bet.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleMove(bet, -1)}
                        disabled={movingId !== null || sortedBets[0]?.id === bet.id}
                        className="text-muted-foreground hover:text-foreground p-1 disabled:opacity-30"
                        aria-label={`Move question ${bet.sort_order} up`}
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(bet, 1)}
                        disabled={movingId !== null || sortedBets[sortedBets.length - 1]?.id === bet.id}
                        className="text-muted-foreground hover:text-foreground p-1 disabled:opacity-30"
                        aria-label={`Move question ${bet.sort_order} down`}
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => (editingId === bet.id ? setEditingId(null) : startEdit(bet))}
                        className="text-muted-foreground hover:text-foreground p-1"
                        aria-label={`Edit question ${bet.sort_order}`}
                        aria-expanded={editingId === bet.id}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(bet)}
                        className="text-muted-foreground hover:text-destructive p-1"
                        aria-label={`Delete question ${bet.sort_order}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {editingId === bet.id && (
                      <form onSubmit={(e) => handleEditSave(e, bet)} className="space-y-2 mb-4 p-3 rounded-lg bg-background/50">
                        <Label htmlFor={`e-text-${bet.id}`} className="text-foreground text-xs">Question</Label>
                        <Input id={`e-text-${bet.id}`} value={editDraft.text} onChange={(e) => setEditDraft(d => ({ ...d, text: e.target.value }))} className="bg-input border-accent/30 text-foreground" />
                        <Label htmlFor={`e-cat-${bet.id}`} className="text-foreground text-xs">Category</Label>
                        <Input id={`e-cat-${bet.id}`} list="q-cat-list" value={editDraft.category} onChange={(e) => setEditDraft(d => ({ ...d, category: e.target.value }))} className="bg-input border-accent/30 text-foreground" />
                        <label className="flex items-center gap-2 text-foreground text-sm">
                          <input type="checkbox" checked={editDraft.isText} onChange={(e) => setEditDraft(d => ({ ...d, isText: e.target.checked }))} className="w-4 h-4 accent-[#C1A378]" />
                          Free-text answer
                        </label>
                        {!editDraft.isText && (
                          <>
                            <Label htmlFor={`e-opts-${bet.id}`} className="text-foreground text-xs">Options, comma-separated</Label>
                            <Input id={`e-opts-${bet.id}`} value={editDraft.options} onChange={(e) => setEditDraft(d => ({ ...d, options: e.target.value }))} className="bg-input border-accent/30 text-foreground" />
                          </>
                        )}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <Button type="submit" size="sm" className="btn-gold">Save</Button>
                          <Button type="button" size="sm" variant="ghost" className="text-foreground" onClick={() => setEditingId(null)}>Cancel</Button>
                        </div>
                      </form>
                    )}

                    {bet.is_text_input ? (
                      <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveAnswer(bet.id, answers[bet.id] || '');
                        }}
                      >
                        <Input
                          aria-label={`Correct answer for question ${bet.sort_order}`}
                          placeholder="Correct answer…"
                          value={answers[bet.id] || ''}
                          onChange={(e) => setAnswers(prev => ({ ...prev, [bet.id]: e.target.value }))}
                          className="bg-input border-accent/30 text-foreground"
                        />
                        <Button
                          type="submit"
                          size="sm"
                          className="btn-gold h-10"
                          disabled={savingBetId !== null || !answers[bet.id]?.trim() || answers[bet.id]?.trim() === saved}
                        >
                          {savingBetId === bet.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
                        </Button>
                      </form>
                    ) : (
                      <div className="flex flex-wrap gap-2 relative">
                        {savingBetId === bet.id && (
                          <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-lg z-10">
                            <Loader2 className="w-5 h-5 animate-spin text-primary" />
                          </div>
                        )}
                        {getOptionsArray(bet.options).map((option) => (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={answers[bet.id] === option}
                            onClick={() => saveAnswer(bet.id, option)}
                            disabled={savingBetId !== null}
                            className={`pill-option ${answers[bet.id] === option ? 'pill-option-selected' : ''} ${
                              savingBetId !== null ? 'opacity-50' : ''
                            }`}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </AppScreen>
  );
}
