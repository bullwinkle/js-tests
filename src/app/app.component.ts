import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CATEGORIES, CategoryId, InterviewQuestion, Locale, QUESTIONS } from './question-bank';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="shell">
      <header class="topbar">
        <a class="brand" href="#" aria-label="Interview Lab home">
          <span class="brand-mark">i<span>.</span></span>
          <span>interview<span class="brand-muted">lab</span></span>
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
            <div><strong>{{ questions().length }}</strong><span>{{ locale() === 'en' ? 'QUESTIONS' : 'ВОПРОСОВ' }}</span></div>
            <i></i>
            <div><strong>{{ categories().length }}</strong><span>{{ locale() === 'en' ? 'TRACKS' : 'НАПРАВЛЕНИЙ' }}</span></div>
            <i></i>
            <div><strong>02</strong><span>{{ locale() === 'en' ? 'LANGUAGES' : 'ЯЗЫКА' }}</span></div>
          </div>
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
                <span class="category-icon">{{ iconFor(category.id) }}</span>
                <span class="category-name">{{ category.label[locale()] }}</span>
                <span class="category-count">{{ countFor(category.id) }}</span>
              </button>
            }
            <div class="category-group-label ai-label">AI &amp; THE FUTURE <span>SOON</span></div>
            @for (category of aiCategories; track category.id) {
              <button class="category-row upcoming" [class.selected]="selectedCategory() === category.id" (click)="selectCategory(category.id)">
                <span class="category-icon">{{ iconFor(category.id) }}</span><span class="category-name">{{ category.label[locale()] }}</span><span class="soon-dot"></span>
              </button>
            }
            <div class="sidebar-note">
              <span class="note-icon">↗</span>
              <strong>{{ locale() === 'en' ? 'Built to expand' : 'Готово к расширению' }}</strong>
              <p>{{ locale() === 'en' ? 'New categories and question sets can be added without changing the practice experience.' : 'Новые категории и наборы вопросов добавляются без изменения механики тренировки.' }}</p>
            </div>
          </aside>

          <section class="content">
            <div class="content-heading">
              <div>
                <div class="section-kicker">{{ locale() === 'en' ? 'PRACTICE SESSION' : 'ТРЕНИРОВОЧНАЯ СЕССИЯ' }}</div>
                <h2>{{ selectedCategoryLabel() }}</h2>
                <p>{{ locale() === 'en' ? 'Choose a question. Think it through. Explain your reasoning.' : 'Выбери вопрос. Продумай ответ. Объясни ход рассуждений.' }}</p>
              </div>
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
                  <div class="meta-left"><span class="question-index">{{ locale() === 'en' ? 'QUESTION' : 'ВОПРОС' }} {{ currentIndex() + 1 }} <span>/ {{ filteredQuestions().length }}</span></span><span class="difficulty-pill">{{ question.difficulty }}</span></div>
                  <span class="time-estimate">◷ {{ question.estimatedMinutes }} {{ locale() === 'en' ? 'MIN' : 'МИН' }}</span>
                </div>
                <div class="progress-track"><div class="progress-fill" [style.width.%]="progress()"></div></div>
                <div class="question-body">
                  <div class="question-label">{{ locale() === 'en' ? 'THE CHALLENGE' : 'ЗАДАЧА' }}</div>
                  <h3>{{ question.prompt[locale()] }}</h3>
                  <div class="tags">@for (tag of question.tags; track tag) { <span>#{{ tag }}</span> }</div>
                </div>
                <div class="answer-area">
                  <div class="answer-heading"><label for="answer">{{ locale() === 'en' ? 'YOUR ANSWER' : 'ТВОЙ ОТВЕТ' }}</label><span>{{ locale() === 'en' ? 'Think out loud · Structure your reasoning' : 'Рассуждай вслух · Структурируй ответ' }}</span></div>
                  <textarea id="answer" [ngModel]="answer()" (ngModelChange)="answer.set($event)" [placeholder]="locale() === 'en' ? 'Start with the mental model, then explain the mechanics. Use examples where they add clarity…' : 'Начни с ментальной модели, затем объясни механику. Используй примеры кода, если они помогают…'"></textarea>
                  <div class="answer-footer"><span>{{ answer().trim().length }} {{ locale() === 'en' ? 'characters' : 'символов' }}</span><button class="reveal-button" (click)="toggleEvaluation()">{{ showEvaluation() ? (locale() === 'en' ? 'Hide evaluation' : 'Скрыть критерии') : (locale() === 'en' ? 'Reveal evaluation criteria ↗' : 'Показать критерии оценки ↗') }}</button></div>
                </div>
                @if (showEvaluation()) {
                  <div class="evaluation-panel">
                    <div class="evaluation-title"><span>◎</span><div><strong>{{ locale() === 'en' ? 'What a strong answer covers' : 'Что должно быть в сильном ответе' }}</strong><small>{{ locale() === 'en' ? 'Use this as a self-review checklist.' : 'Используй это для самостоятельной проверки.' }}</small></div></div>
                    <ul>@for (point of question.evaluation[locale()]; track point) { <li><span>□</span>{{ point }}</li> }</ul>
                    <div class="key-points-title">{{ locale() === 'en' ? 'REFERENCE NOTES' : 'КЛЮЧЕВЫЕ ТЕЗИСЫ' }}</div>
                    <ul class="reference-list">@for (point of question.keyPoints[locale()]; track point) { <li>{{ point }}</li> }</ul>
                  </div>
                }
                <div class="followups">
                  <button class="followup-toggle" (click)="toggleFollowUps()"><span>＋</span>{{ locale() === 'en' ? 'Dig deeper — follow-up questions' : 'Углубиться — дополнительные вопросы' }}<span class="followup-count">{{ question.followUps[locale()].length }}</span><span class="chevron" [class.rotated]="showFollowUps()">⌄</span></button>
                  @if (showFollowUps()) {
                    <ol>@for (followUp of question.followUps[locale()]; track followUp) { <li>{{ followUp }}</li> }</ol>
                  }
                </div>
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
      <footer><span>INTERVIEW LAB <span class="footer-dot">●</span> BUILT FOR DEEP UNDERSTANDING</span><span>{{ locale() === 'en' ? 'A growing question bank · v0.1' : 'Растущая база вопросов · v0.1' }}</span></footer>
    </div>
  `
})
export class AppComponent {
  readonly QUESTIONS = QUESTIONS;
  readonly engineeringCategories = CATEGORIES.filter(category => category.group === 'engineering');
  readonly aiCategories = CATEGORIES.filter(category => category.group === 'ai');
  readonly locale = signal<Locale>('en');
  readonly selectedCategory = signal<CategoryId | 'all'>('all');
  readonly difficulty = signal<'all' | 'Senior' | 'Staff'>('all');
  readonly currentIndex = signal(0);
  readonly answer = signal('');
  readonly showEvaluation = signal(false);
  readonly showFollowUps = signal(false);

  readonly categories = computed(() => CATEGORIES);
  readonly questions = computed(() => QUESTIONS);
  readonly filteredQuestions = computed(() => QUESTIONS.filter(question =>
    (this.selectedCategory() === 'all' || question.category === this.selectedCategory()) &&
    (this.difficulty() === 'all' || question.difficulty === this.difficulty())
  ));
  readonly currentQuestion = computed(() => this.filteredQuestions()[this.currentIndex()] ?? null);
  readonly progress = computed(() => this.filteredQuestions().length ? ((this.currentIndex() + 1) / this.filteredQuestions().length) * 100 : 0);
  readonly selectedCategoryLabel = computed(() => this.selectedCategory() === 'all'
    ? (this.locale() === 'en' ? 'All questions' : 'Все вопросы')
    : CATEGORIES.find(category => category.id === this.selectedCategory())?.label[this.locale()] ?? '');

  setLocale(locale: Locale): void { this.locale.set(locale); }
  setDifficulty(level: 'all' | 'Senior' | 'Staff'): void { this.difficulty.set(level); this.resetSession(); }
  selectCategory(category: CategoryId | 'all'): void { this.selectedCategory.set(category); this.difficulty.set('all'); this.resetSession(); }
  toggleEvaluation(): void { this.showEvaluation.update(value => !value); }
  toggleFollowUps(): void { this.showFollowUps.update(value => !value); }
  countFor(category: CategoryId): number { return QUESTIONS.filter(question => question.category === category).length; }
  iconFor(category: CategoryId): string {
    const icons: Record<CategoryId, string> = { javascript: 'JS', browser: '◉', typescript: 'TS', angular: '△', architecture: '⌘', performance: '↗', testing: '✓', 'ai-tooling': '✳', 'ai-ide': '⌘' };
    return icons[category];
  }
  previousQuestion(): void { if (this.currentIndex() > 0) this.moveTo(this.currentIndex() - 1); }
  nextQuestion(): void {
    const total = this.filteredQuestions().length;
    if (!total) return;
    this.moveTo((this.currentIndex() + 1) % total);
  }
  shuffleQuestion(): void {
    const total = this.filteredQuestions().length;
    if (total < 2) return;
    const candidate = Math.floor(Math.random() * (total - 1));
    this.moveTo(candidate >= this.currentIndex() ? candidate + 1 : candidate);
  }
  private moveTo(index: number): void {
    this.currentIndex.set(index); this.answer.set(''); this.showEvaluation.set(false); this.showFollowUps.set(false);
  }
  private resetSession(): void { this.moveTo(0); }
}