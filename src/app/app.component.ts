import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CATEGORIES, CategoryId, InterviewQuestion, Locale, QUESTIONS } from './question-bank';

type DifficultyFilter = 'all' | 'Senior' | 'Staff';
interface QuizOption { id: string; text: string; correct: boolean; }
interface QuestionProgress {
  answer: string;
  score: number | null;
  checkedCriteria: number[];
  updatedAt: string | null;
}
interface StoredProgress {
  version: 1;
  locale: Locale;
  selectedCategory: CategoryId | 'all';
  difficulty: DifficultyFilter;
  currentQuestionId: string | null;
  questionProgress: Record<string, QuestionProgress>;
}
const STORAGE_KEY = 'interview-lab.progress.v1';
const EMPTY_QUESTION_PROGRESS: QuestionProgress = { answer: '', score: null, checkedCriteria: [], updatedAt: null };
const QUIZ_DISTRACTORS: Record<string, Record<Locale, string>> = {
  'js-event-loop': { en: 'The browser drains microtasks only after it has painted the next frame.', ru: 'Браузер опустошает очередь microtasks только после отрисовки следующего кадра.' },
  'js-closures': { en: 'A closure stores a snapshot of each referenced variable at function creation time.', ru: 'Замыкание сохраняет снимок каждой используемой переменной в момент создания функции.' },
  'js-proxy': { en: 'Proxy traps can intercept direct access to JavaScript private class fields.', ru: 'Ловушки Proxy могут перехватывать прямой доступ к приватным полям JavaScript-класса.' },
  'js-object-integrity': { en: 'Object.freeze recursively freezes every nested object in the object graph.', ru: 'Object.freeze рекурсивно замораживает все вложенные объекты.' },
  'browser-rendering': { en: 'Changing transform always forces layout and paint for the affected element.', ru: 'Изменение transform всегда принудительно запускает layout и paint элемента.' },
  'browser-storage': { en: 'The HttpOnly flag can prevent JavaScript from reading localStorage.', ru: 'Флаг HttpOnly может запретить JavaScript читать localStorage.' },
  'ts-generics': { en: 'Generic type parameters remain available at runtime for validating API payloads.', ru: 'Generic-параметры типов остаются доступны в runtime для валидации API payloads.' },
  'ts-runtime': { en: 'A TypeScript type assertion validates an untrusted JSON payload at runtime.', ru: 'Type assertion в TypeScript валидирует недоверенный JSON payload во время выполнения.' },
  'angular-change-detection': { en: 'OnPush prevents a component from updating until the whole application reloads.', ru: 'OnPush запрещает обновление компонента до полной перезагрузки приложения.' },
  'rxjs-sharing': { en: 'shareReplay always clears its cache as soon as the last subscriber unsubscribes.', ru: 'shareReplay всегда очищает кэш сразу после отписки последнего подписчика.' },
  'architecture-microfrontends': { en: 'Making every dependency a shared singleton guarantees independent deployments.', ru: 'Превращение каждой зависимости в общий singleton гарантирует независимые деплои.' },
  'performance-web-vitals': { en: 'Lab measurements alone fully represent real-user performance across devices.', ru: 'Одни только лабораторные измерения полностью отражают производительность у реальных пользователей на разных устройствах.' },
  'testing-strategy': { en: 'End-to-end tests should verify every internal component method to maximize confidence.', ru: 'End-to-end тесты должны проверять каждый внутренний метод компонента для максимальной надёжности.' }
};


function loadProgress(): StoredProgress {
  const fallback: StoredProgress = {
    version: 1, locale: 'en', selectedCategory: 'all', difficulty: 'all',
    currentQuestionId: null, questionProgress: {}
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const value = parsed as Partial<StoredProgress>;
    return {
      ...fallback,
      locale: value.locale === 'ru' ? 'ru' : 'en',
      selectedCategory: value.selectedCategory && (value.selectedCategory === 'all' || CATEGORIES.some(category => category.id === value.selectedCategory))
        ? value.selectedCategory : 'all',
      difficulty: value.difficulty === 'Senior' || value.difficulty === 'Staff' ? value.difficulty : 'all',
      currentQuestionId: typeof value.currentQuestionId === 'string' ? value.currentQuestionId : null,
      questionProgress: value.questionProgress && typeof value.questionProgress === 'object'
        ? value.questionProgress : {}
    };
  } catch {
    return fallback;
  }
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="shell">

      <header class="topbar">
        <a class="brand" href="#" aria-label="Interview Lab home">
          <span class="brand-mark">i<span>.</span></span><span>interview<span class="brand-muted">lab</span></span>
        </a>
        <div class="top-actions">
          <span class="mode-label"><span class="live-dot"></span>{{ locale() === 'en' ? 'PRACTICE MODE' : 'РЕЖИМ ТРЕНИРОВКИ' }}</span>
          <div class="language-switch" role="group" aria-label="Language">
            <button [class.active]="locale() === 'en'" (click)="setLocale('en')">EN</button>
            <button [class.active]="locale() === 'ru'" (click)="setLocale('ru')">RU</button>
          </div>
        </div>
      </header>
      <main>
        <section class="hero">
          <div class="eyebrow"><span class="eyebrow-line"></span>{{ locale() === 'en' ? 'ENGINEERING GROWTH SYSTEM' : 'СИСТЕМА РОСТА ИНЖЕНЕРА' }}</div>
          <h1>{{ locale() === 'en' ? 'Think like a' : 'Думай как' }} <span>{{ locale() === 'en' ? 'senior.' : 'senior-инженер.' }}</span></h1>
          <p>{{ locale() === 'en' ? 'A deliberate practice space for the questions that separate knowing the API from understanding the system.' : 'Практика вопросов, которые отделяют знание API от настоящего понимания системы.' }}</p>
          <div class="hero-stats">
            <div><strong>{{ questions().length }}</strong><span>{{ locale() === 'en' ? 'QUESTIONS' : 'ВОПРОСОВ' }}</span></div><i></i>
            <div><strong>{{ categories().length }}</strong><span>{{ locale() === 'en' ? 'TRACKS' : 'НАПРАВЛЕНИЙ' }}</span></div><i></i>
            <div><strong>02</strong><span>{{ locale() === 'en' ? 'LANGUAGES' : 'ЯЗЫКА' }}</span></div>
          </div>
        </section>

        <section class="progress-overview" aria-label="Learning progress">
          <div class="progress-stat"><strong>{{ answeredCount() }} / {{ questions().length }}</strong><span>{{ locale() === 'en' ? 'ANSWERED' : 'ЕСТЬ ОТВЕТ' }}</span></div>
          <div class="progress-stat"><strong>{{ reviewedCount() }}</strong><span>{{ locale() === 'en' ? 'SELF-REVIEWED' : 'ОЦЕНЕНО' }}</span></div>
          <div class="progress-stat"><strong>{{ averageScore() === null ? '—' : averageScore() + '/5' }}</strong><span>{{ locale() === 'en' ? 'AVERAGE SCORE' : 'СРЕДНИЙ БАЛЛ' }}</span></div>
          <div class="overall-progress"><div class="overall-progress-track"><div class="overall-progress-fill" [style.width.%]="overallProgress()"></div></div><small>{{ overallProgress() }}% {{ locale() === 'en' ? 'of the question bank reviewed' : 'базы оценено' }}</small></div>
        </section>

        <div class="workspace">
          <aside class="sidebar">
            <div class="section-kicker">{{ locale() === 'en' ? 'YOUR CURRICULUM' : 'ТВОЯ ПРОГРАММА' }}</div>
            <button class="category-row" [class.selected]="selectedCategory() === 'all'" (click)="selectCategory('all')">
              <span class="category-icon all-icon">✳</span><span class="category-name">{{ locale() === 'en' ? 'All questions' : 'Все вопросы' }}</span><span class="category-count">{{ QUESTIONS.length }}</span>
            </button>
            <div class="category-group-label">{{ locale() === 'en' ? 'CORE ENGINEERING' : 'ОСНОВЫ ИНЖЕНЕРИИ' }}</div>
            @for (category of engineeringCategories; track category.id) {
              <button class="category-row" [class.selected]="selectedCategory() === category.id" (click)="selectCategory(category.id)">
                <span class="category-icon">{{ iconFor(category.id) }}</span><span class="category-name">{{ category.label[locale()] }}</span><span class="category-count">{{ countFor(category.id) }}</span>
              </button>
            }
            <div class="category-group-label ai-label">AI &amp; THE FUTURE <span>SOON</span></div>
            @for (category of aiCategories; track category.id) {
              <button class="category-row upcoming" [class.selected]="selectedCategory() === category.id" (click)="selectCategory(category.id)">
                <span class="category-icon">{{ iconFor(category.id) }}</span><span class="category-name">{{ category.label[locale()] }}</span><span class="soon-dot"></span>
              </button>
            }
            <div class="sidebar-note">
              <span class="note-icon">↗</span><strong>{{ locale() === 'en' ? 'Progress stays on this device' : 'Прогресс хранится на устройстве' }}</strong>
              <p>{{ locale() === 'en' ? 'Answers, review scores and checked criteria are saved automatically in this browser.' : 'Ответы, оценки и отмеченные критерии автоматически сохраняются в этом браузере.' }}</p>
            </div>
          </aside>

          <section class="content">
            <div class="content-heading">
              <div><div class="section-kicker">{{ locale() === 'en' ? 'PRACTICE SESSION' : 'ТРЕНИРОВОЧНАЯ СЕССИЯ' }}</div>
                <h2>{{ selectedCategoryLabel() }}</h2>
                <p>{{ locale() === 'en' ? 'Choose a question. Think it through. Explain your reasoning.' : 'Выбери вопрос. Продумай ответ. Объясни ход рассуждений.' }}</p>
              </div>
              <div class="mode-switch"><button [class.active]="mode() === 'quiz'" (click)="setMode('quiz')">{{ locale() === 'en' ? 'Test' : 'Тест' }}</button><button [class.active]="mode() === 'interview'" (click)="setMode('interview')">{{ locale() === 'en' ? 'Interview' : 'Собеседование' }}</button></div>
              <button class="shuffle-button" (click)="shuffleQuestion()" [disabled]="filteredQuestions().length < 2"><span>⤨</span>{{ locale() === 'en' ? 'Surprise me' : 'Случайный вопрос' }}</button>
            </div>
            <div class="filter-row">
              <div class="difficulty-filters" role="group" [attr.aria-label]="locale() === 'en' ? 'Difficulty' : 'Сложность'">
                <button [class.active]="difficulty() === 'all'" (click)="setDifficulty('all')">{{ locale() === 'en' ? 'All levels' : 'Все уровни' }}</button>
                <button [class.active]="difficulty() === 'Senior'" (click)="setDifficulty('Senior')">Senior</button>
                <button [class.active]="difficulty() === 'Staff'" (click)="setDifficulty('Staff')">Staff</button>
              </div>
              <span class="question-total">{{ filteredQuestions().length }} {{ locale() === 'en' ? 'QUESTIONS' : 'ВОПРОСОВ' }}</span>
            </div>

            @if (currentQuestion(); as question) {
              <article class="question-card">
                <div class="question-meta">
                  <div class="meta-left"><span class="question-index">{{ locale() === 'en' ? 'QUESTION' : 'ВОПРОС' }} {{ currentIndex() + 1 }} <span>/ {{ filteredQuestions().length }}</span></span>
                    <span class="difficulty-pill">{{ question.difficulty }}</span>
                    <span class="review-status" [class.reviewed]="currentQuestionProgress().score !== null">{{ statusLabel() }}</span>
                  </div>
                  <span class="time-estimate">◷ {{ question.estimatedMinutes }} {{ locale() === 'en' ? 'MIN' : 'МИН' }}</span>
                </div>
                <div class="progress-track"><div class="progress-fill" [style.width.%]="progress()"></div></div>
                <div class="question-body">
                  <div class="question-label">{{ mode() === 'quiz' ? (locale() === 'en' ? 'THE QUESTION' : 'ВОПРОС') : (locale() === 'en' ? 'THE CHALLENGE' : 'ЗАДАЧА') }}</div>
                  <h3>{{ mode() === 'quiz' ? quizPrompt() : question.prompt[locale()] }}</h3>
                  <div class="tags">@for (tag of question.tags; track tag) { <span>#{{ tag }}</span> }</div>
                </div>
                @if (mode() === 'quiz') {
                  <section class="quiz-area">
                    <div class="answer-heading"><label>{{ locale() === 'en' ? 'SELECT ALL CORRECT ANSWERS' : 'ОТМЕТЬ ВСЕ ПРАВИЛЬНЫЕ ОТВЕТЫ' }}</label><span>{{ locale() === 'en' ? 'One or more options may be correct' : 'Правильных вариантов может быть несколько' }}</span></div>
                    <div class="quiz-options">
                      @for (option of quizOptions(); track option.id) {
                        <button type="button" class="quiz-option" [class.selected]="quizSelection().includes(option.id)" [class.correct-answer]="quizSubmitted() && option.correct" [class.wrong-answer]="quizSubmitted() && quizSelection().includes(option.id) && !option.correct" [disabled]="quizSubmitted()" (click)="toggleQuizOption(option.id)">
                          <span class="quiz-checkbox">{{ quizSelection().includes(option.id) ? '✓' : '' }}</span><span>{{ option.text }}</span>
                          @if (quizSubmitted()) { <span class="quiz-mark">{{ option.correct ? '✓' : (quizSelection().includes(option.id) ? '×' : '') }}</span> }
                        </button>
                      }
                    </div>
                    @if (quizSubmitted()) {
                      <div class="quiz-result" [class.quiz-perfect]="quizIsPerfect()">
                        <strong>{{ quizIsPerfect() ? (locale() === 'en' ? 'All correct' : 'Всё верно') : (locale() === 'en' ? 'Not quite' : 'Не совсем') }}</strong>
                        <span>{{ quizCorrectCount() }} / {{ quizCorrectTotal() }} {{ locale() === 'en' ? 'correct options selected' : 'правильных вариантов выбрано' }}</span>
                        <p>{{ locale() === 'en' ? 'Review the highlighted options, then continue.' : 'Изучи подсвеченные варианты и переходи дальше.' }}</p>
                        <button class="reveal-button" (click)="resetQuiz()">{{ locale() === 'en' ? 'Try again' : 'Попробовать ещё раз' }}</button>
                      </div>
                    } @else {
                      <div class="quiz-footer"><span>{{ quizSelection().length }} {{ locale() === 'en' ? 'selected' : 'выбрано' }}</span><button class="next-button" [disabled]="quizSelection().length === 0" (click)="submitQuiz()">{{ locale() === 'en' ? 'Check answer' : 'Проверить ответ' }} →</button></div>
                    }
                  </section>
                } @else {
                <div class="answer-area">
                  <div class="answer-heading"><label for="answer">{{ locale() === 'en' ? 'YOUR ANSWER' : 'ТВОЙ ОТВЕТ' }}</label><span>{{ locale() === 'en' ? 'Think out loud · Structure your reasoning' : 'Рассуждай вслух · Структурируй ответ' }}</span></div>
                  <textarea id="answer" [ngModel]="answer().startsWith('quiz:') || answer().startsWith('draft:') ? '' : answer()" (ngModelChange)="updateAnswer($event)" [placeholder]="locale() === 'en' ? 'Start with the mental model, then explain the mechanics. Use examples where they add clarity…' : 'Начни с ментальной модели, затем объясни механику. Используй примеры кода, если они помогают…'"></textarea>
                  <div class="answer-footer"><span>{{ answer().trim().length }} {{ locale() === 'en' ? 'characters' : 'символов' }} · {{ locale() === 'en' ? 'auto-saved' : 'сохранено автоматически' }}</span>
                    <button class="reveal-button" (click)="toggleEvaluation()">{{ showEvaluation() ? (locale() === 'en' ? 'Hide self-review' : 'Скрыть самооценку') : (locale() === 'en' ? 'Review my answer ↗' : 'Оценить мой ответ ↗') }}</button>
                  </div>
                </div>
                }
                @if (mode() === 'interview' && showEvaluation()) {
                  <div class="evaluation-panel">
                    <div class="evaluation-title"><span>◎</span><div><strong>{{ locale() === 'en' ? 'Self-review rubric' : 'Критерии самооценки' }}</strong><small>{{ locale() === 'en' ? 'Check each point your answer covers, then give yourself a score.' : 'Отметь пункты, которые раскрыл в ответе, затем поставь себе оценку.' }}</small></div></div>
                    <div class="rubric-list">
                      @for (point of question.evaluation[locale()]; track point; let i = $index) {
                        <button class="rubric-item" [class.checked]="isCriterionChecked(i)" (click)="toggleCriterion(i)" [attr.aria-pressed]="isCriterionChecked(i)">
                          <span class="rubric-check">{{ isCriterionChecked(i) ? '✓' : '' }}</span><span>{{ point }}</span>
                        </button>
                      }
                    </div>
                    <div class="score-heading"><strong>{{ locale() === 'en' ? 'How strong was your answer?' : 'Насколько сильным был ответ?' }}</strong><span>{{ checkedCriteriaCount() }} / {{ question.evaluation[locale()].length }} {{ locale() === 'en' ? 'criteria covered' : 'критериев раскрыто' }}</span></div>
                    <div class="score-options" role="group" [attr.aria-label]="locale() === 'en' ? 'Self assessment score' : 'Оценка ответа'">
                      @for (score of scoreOptions; track score) {
                        <button [class.active]="currentQuestionProgress().score === score" (click)="setScore(score)">{{ score }}</button>
                      }
                    </div>
                    <div class="score-legend"><span>1 · {{ locale() === 'en' ? 'Needs work' : 'Слабо' }}</span><span>3 · {{ locale() === 'en' ? 'Solid' : 'Хорошо' }}</span><span>5 · {{ locale() === 'en' ? 'Senior-level' : 'Уровень Senior' }}</span></div>
                    <p class="evaluation-hint">{{ locale() === 'en' ? 'Score yourself on accuracy, depth, practical examples and trade-off awareness. This is a self-assessment, not an AI-generated verdict.' : 'Оцени точность, глубину, практические примеры и понимание компромиссов. Это самооценка, а не вердикт AI.' }}</p>
                    @if (currentQuestionProgress().score !== null) {
                      <div class="saved-score">{{ locale() === 'en' ? 'Saved score:' : 'Сохранённая оценка:' }} <strong>{{ currentQuestionProgress().score }}/5</strong></div>
                    }
                  </div>
                }
                @if (mode() === 'interview') {
                <div class="followups">
                  <button class="followup-toggle" (click)="toggleFollowUps()"><span>＋</span>{{ locale() === 'en' ? 'Dig deeper — follow-up questions' : 'Углубиться — дополнительные вопросы' }}<span class="followup-count">{{ question.followUps[locale()].length }}</span><span class="chevron" [class.rotated]="showFollowUps()">⌄</span></button>
                  @if (showFollowUps()) { <ol>@for (followUp of question.followUps[locale()]; track followUp) { <li>{{ followUp }}</li> }</ol> }
                </div>
                }
                <div class="card-actions">
                  <button class="previous-button" (click)="previousQuestion()" [disabled]="currentIndex() === 0">← {{ locale() === 'en' ? 'Previous' : 'Назад' }}</button>
                  <button class="next-button" (click)="nextQuestion()">{{ currentIndex() === filteredQuestions().length - 1 ? (locale() === 'en' ? 'Back to first question' : 'К первому вопросу') : (locale() === 'en' ? 'Next question' : 'Следующий вопрос') }} <span>→</span></button>
                </div>
              </article>
            } @else {
              <div class="empty-state"><span>✳</span><h3>{{ locale() === 'en' ? 'This track is being prepared' : 'Это направление готовится' }}</h3><p>{{ locale() === 'en' ? 'The category is already part of the curriculum. Questions will appear here as the bank grows.' : 'Категория уже есть в программе. Вопросы появятся здесь по мере расширения базы.' }}</p><button class="next-button" (click)="selectCategory('all')">{{ locale() === 'en' ? 'Browse available questions' : 'К доступным вопросам' }} →</button></div>
            }
            <div class="content-footnote"><span>✳</span>{{ locale() === 'en' ? 'A good answer explains not just what happens, but why — and what trade-offs follow.' : 'Сильный ответ объясняет не только что происходит, но и почему — и какие компромиссы из этого следуют.' }}</div>
          </section>
        </div>
      </main>
      <footer><span>INTERVIEW LAB <span class="footer-dot">●</span> BUILT FOR DEEP UNDERSTANDING</span><span>{{ locale() === 'en' ? 'A growing question bank · Angular 22' : 'Растущая база вопросов · Angular 22' }}</span></footer>
    </div>
  `
})
export class AppComponent {
  readonly QUESTIONS = QUESTIONS;
  readonly scoreOptions = [1, 2, 3, 4, 5] as const;
  readonly mode = signal<'quiz' | 'interview'>('quiz');
  readonly quizPrompt = computed(() => {
    const question = this.currentQuestion();
    if (!question) return '';
    const topic = question.tags.slice(0, 3).join(', ');
    return this.locale() === 'en' ? `Which statements about ${topic} are correct?` : `Какие утверждения верны для темы: ${topic}?`;
  });
  readonly quizOptions = computed<QuizOption[]>(() => {
    const question = this.currentQuestion();
    if (!question) return [];
    const questionIndex = QUESTIONS.findIndex(item => item.id === question.id);
    const correctCount = 1 + (questionIndex % 3);
    const correct = question.keyPoints[this.locale()].slice(0, correctCount).map((text, index) => ({ id: 'c' + index, text, correct: true }));
    const distractor = QUIZ_DISTRACTORS[question.id]?.[this.locale()];
    const options = [...correct, ...(distractor ? [{ id: 'd0', text: distractor, correct: false }] : [])];
    const offset = questionIndex % options.length;
    return [...options.slice(offset), ...options.slice(0, offset)];
  });
  readonly quizSelection = computed<string[]>(() => {
    const raw = this.answer();
    if (!raw.startsWith('quiz:') && !raw.startsWith('draft:')) return [];
    try { const parsed: unknown = JSON.parse(raw.slice(raw.indexOf(':') + 1)); return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []; }
    catch { return []; }
  });
  readonly quizSubmitted = computed(() => this.answer().startsWith('quiz:'));
  readonly quizCorrectTotal = computed(() => this.quizOptions().filter(option => option.correct).length);
  readonly quizCorrectCount = computed(() => this.quizOptions().filter(option => option.correct && this.quizSelection().includes(option.id)).length);
  readonly quizIsPerfect = computed(() => this.quizSubmitted() && this.quizCorrectCount() === this.quizOptions().filter(option => option.correct).length && this.quizOptions().every(option => option.correct === this.quizSelection().includes(option.id)));
  readonly engineeringCategories = CATEGORIES.filter(category => category.group === 'engineering');
  readonly aiCategories = CATEGORIES.filter(category => category.group === 'ai');
  private readonly restored = loadProgress();

  readonly locale = signal<Locale>(this.restored.locale);
  readonly selectedCategory = signal<CategoryId | 'all'>(this.restored.selectedCategory);
  readonly difficulty = signal<DifficultyFilter>(this.restored.difficulty);
  readonly currentQuestionId = signal<string | null>(this.restored.currentQuestionId);
  readonly questionProgress = signal<Record<string, QuestionProgress>>(this.restored.questionProgress);
  readonly showEvaluation = signal(false);
  readonly showFollowUps = signal(false);

  readonly categories = computed(() => CATEGORIES);
  readonly questions = computed(() => QUESTIONS);
  readonly filteredQuestions = computed(() => QUESTIONS.filter(question =>
    (this.selectedCategory() === 'all' || question.category === this.selectedCategory()) &&
    (this.difficulty() === 'all' || question.difficulty === this.difficulty())
  ));
  readonly currentQuestion = computed(() => {
    const filtered = this.filteredQuestions();
    return filtered.find(question => question.id === this.currentQuestionId()) ?? filtered[0] ?? null;
  });
  readonly currentIndex = computed(() => {
    const id = this.currentQuestion()?.id;
    return id ? Math.max(0, this.filteredQuestions().findIndex(question => question.id === id)) : 0;
  });
  readonly currentQuestionProgress = computed(() => {
    const id = this.currentQuestion()?.id;
    return id ? this.questionProgress()[id] ?? EMPTY_QUESTION_PROGRESS : EMPTY_QUESTION_PROGRESS;
  });
  readonly answer = computed(() => this.currentQuestionProgress().answer);
  readonly progress = computed(() => this.filteredQuestions().length ? ((this.currentIndex() + 1) / this.filteredQuestions().length) * 100 : 0);
  readonly answeredCount = computed(() => Object.values(this.questionProgress()).filter(item => item.answer.startsWith('quiz:') || (item.answer.trim().length > 0 && !item.answer.startsWith('draft:'))).length);
  readonly reviewedCount = computed(() => Object.values(this.questionProgress()).filter(item => item.score !== null).length);
  readonly averageScore = computed(() => {
    const scores = Object.values(this.questionProgress()).map(item => item.score).filter((score): score is number => score !== null);
    return scores.length ? Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10 : null;
  });
  readonly overallProgress = computed(() => QUESTIONS.length ? Math.round((this.reviewedCount() / QUESTIONS.length) * 100) : 0);
  readonly selectedCategoryLabel = computed(() => this.selectedCategory() === 'all'
    ? (this.locale() === 'en' ? 'All questions' : 'Все вопросы')
    : CATEGORIES.find(category => category.id === this.selectedCategory())?.label[this.locale()] ?? '');

  constructor() {
    if (!this.currentQuestionId() || !this.filteredQuestions().some(question => question.id === this.currentQuestionId())) {
      this.currentQuestionId.set(this.filteredQuestions()[0]?.id ?? null);
    }
    this.persist();
  }

  setLocale(locale: Locale): void { this.locale.set(locale); this.persist(); }
  setDifficulty(level: DifficultyFilter): void { this.difficulty.set(level); this.moveTo(0); this.persist(); }
  selectCategory(category: CategoryId | 'all'): void {
    this.selectedCategory.set(category); this.difficulty.set('all'); this.moveTo(0); this.persist();
  }
  toggleEvaluation(): void { this.showEvaluation.update(value => !value); }
  toggleFollowUps(): void { this.showFollowUps.update(value => !value); }
  countFor(category: CategoryId): number { return QUESTIONS.filter(question => question.category === category).length; }
  iconFor(category: CategoryId): string {
    const icons: Record<CategoryId, string> = { javascript: 'JS', browser: '◉', typescript: 'TS', angular: '△', architecture: '⌘', performance: '↗', testing: '✓', 'ai-tooling': '✳', 'ai-ide': '⌘' };
    return icons[category];
  }
  setMode(mode: 'quiz' | 'interview'): void { this.mode.set(mode); this.showEvaluation.set(false); this.showFollowUps.set(false); }
  toggleQuizOption(id: string): void {
    if (this.quizSubmitted()) return;
    const selected = this.quizSelection();
    const next = selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id];
    this.updateCurrentProgress({ answer: 'draft:' + JSON.stringify(next) });
  }
  submitQuiz(): void { if (this.quizSelection().length) this.updateCurrentProgress({ answer: 'quiz:' + JSON.stringify(this.quizSelection()) }); }
  resetQuiz(): void { this.updateCurrentProgress({ answer: 'draft:[]' }); }
  updateAnswer(answer: string): void { this.updateCurrentProgress({ answer }); }
  isCriterionChecked(index: number): boolean { return this.currentQuestionProgress().checkedCriteria.includes(index); }
  checkedCriteriaCount(): number { return this.currentQuestionProgress().checkedCriteria.length; }
  toggleCriterion(index: number): void {
    const checked = this.currentQuestionProgress().checkedCriteria;
    const next = checked.includes(index) ? checked.filter(item => item !== index) : [...checked, index];
    this.updateCurrentProgress({ checkedCriteria: next });
  }
  setScore(score: number): void { this.updateCurrentProgress({ score }); }
  statusLabel(): string {
    const item = this.currentQuestionProgress();
    if (item.answer.startsWith('quiz:')) return this.locale() === 'en' ? 'ANSWERED' : 'ОТВЕЧЕНО';
    if (item.score !== null) return this.locale() === 'en' ? 'REVIEWED' : 'ОЦЕНЕНО';
    if (item.answer.trim()) return this.locale() === 'en' ? 'IN PROGRESS' : 'В ПРОЦЕССЕ';
    return this.locale() === 'en' ? 'NOT STARTED' : 'НЕ НАЧАТО';
  }
  previousQuestion(): void { if (this.currentIndex() > 0) this.moveTo(this.currentIndex() - 1); }
  nextQuestion(): void {
    const total = this.filteredQuestions().length;
    if (total) this.moveTo((this.currentIndex() + 1) % total);
  }
  shuffleQuestion(): void {
    const total = this.filteredQuestions().length;
    if (total < 2) return;
    const candidate = Math.floor(Math.random() * (total - 1));
    this.moveTo(candidate >= this.currentIndex() ? candidate + 1 : candidate);
  }
  private moveTo(index: number): void {
    this.currentQuestionId.set(this.filteredQuestions()[index]?.id ?? null);
    this.showEvaluation.set(false);
    this.showFollowUps.set(false);
    this.persist();
  }
  private updateCurrentProgress(patch: Partial<QuestionProgress>): void {
    const id = this.currentQuestion()?.id;
    if (!id) return;
    this.questionProgress.update(progress => ({
      ...progress,
      [id]: { ...(progress[id] ?? EMPTY_QUESTION_PROGRESS), ...patch, updatedAt: new Date().toISOString() }
    }));
    this.persist();
  }
  private persist(): void {
    try {
      const state: StoredProgress = {
        version: 1, locale: this.locale(), selectedCategory: this.selectedCategory(),
        difficulty: this.difficulty(), currentQuestionId: this.currentQuestion()?.id ?? this.currentQuestionId(),
        questionProgress: this.questionProgress()
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be disabled or full; the in-memory session remains usable.
    }
  }
}
