import { useEffect, useMemo, useState } from 'react';
import { searchOpenLibraryBooks } from './lib/bookSearchApi';

const STORAGE_KEY = 'reading-community-books-v1';

const sampleBooks = [
  {
    id: 'book-1',
    title: '어린 왕자',
    author: '앙투안 드 생텍쥐페리',
    status: 'reading',
    progress: 35,
  },
  {
    id: 'book-2',
    title: '코스모스',
    author: '칼 세이건',
    status: 'completed',
    progress: 100,
  },
  {
    id: 'book-3',
    title: '달러구트 꿈 백화점',
    author: '이미예',
    status: 'reading',
    progress: 62,
  },
  {
    id: 'book-4',
    title: '아주 작은 습관의 힘',
    author: '제임스 클리어',
    status: 'completed',
    progress: 100,
  },
  {
    id: 'book-5',
    title: '위대한 개츠비',
    author: 'F. 스콧 피츠제럴드',
    status: 'reading',
    progress: 18,
  },
];

const emptyForm = {
  title: '',
  author: '',
  status: 'reading',
  progress: 0,
};

function loadBooks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return sampleBooks;

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : sampleBooks;
  } catch {
    return sampleBooks;
  }
}

function App() {
  const [books, setBooks] = useState(loadBooks);
  const [libraryQuery, setLibraryQuery] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [searchInput, setSearchInput] = useState('');
  const [searchState, setSearchState] = useState({
    status: 'idle',
    error: '',
    results: [],
    query: '',
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  }, [books]);

  const normalizedLibraryQuery = libraryQuery.trim().toLowerCase();

  const filteredBooks = useMemo(() => {
    if (!normalizedLibraryQuery) return books;

    return books.filter((book) => {
      const title = book.title.toLowerCase();
      const author = book.author.toLowerCase();
      return title.includes(normalizedLibraryQuery) || author.includes(normalizedLibraryQuery);
    });
  }, [books, normalizedLibraryQuery]);

  const readingBooks = filteredBooks.filter((book) => book.status === 'reading');
  const completedBooks = filteredBooks.filter((book) => book.status === 'completed');

  const stats = {
    total: books.length,
    reading: books.filter((book) => book.status === 'reading').length,
    completed: books.filter((book) => book.status === 'completed').length,
    average:
      books.length === 0
        ? 0
        : Math.round(books.reduce((sum, book) => sum + Number(book.progress || 0), 0) / books.length),
  };

  const updateForm = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const addBook = (event) => {
    event.preventDefault();

    const title = form.title.trim();
    const author = form.author.trim();

    if (!title || !author) return;

    const progress =
      form.status === 'completed' ? 100 : Math.min(99, Math.max(0, Number(form.progress) || 0));

    const nextBook = {
      id: crypto.randomUUID(),
      title,
      author,
      status: form.status,
      progress,
    };

    setBooks((current) => [nextBook, ...current]);
    setForm(emptyForm);
  };

  const removeBook = (id) => {
    setBooks((current) => current.filter((book) => book.id !== id));
  };

  const handleSearch = async (event) => {
    event.preventDefault();

    const query = searchInput.trim();
    if (!query) {
      setSearchState({
        status: 'idle',
        error: '',
        results: [],
        query: '',
      });
      return;
    }

    setSearchState({
      status: 'loading',
      error: '',
      results: [],
      query,
    });

    try {
      const results = await searchOpenLibraryBooks(query);
      setSearchState({
        status: 'success',
        error: '',
        results,
        query,
      });
    } catch (error) {
      setSearchState({
        status: 'error',
        error: error instanceof Error ? error.message : '도서 검색 중 오류가 발생했습니다.',
        results: [],
        query,
      });
    }
  };

  const addSearchResultToLibrary = (book) => {
    setBooks((current) => [
      {
        id: crypto.randomUUID(),
        title: book.title,
        author: book.author,
        status: 'reading',
        progress: 0,
        source: 'openlibrary',
        openLibraryId: book.openLibraryId,
        isbn: book.isbn,
        firstPublishYear: book.firstPublishYear,
        coverId: book.coverId,
      },
      ...current,
    ]);
  };

  const shouldShowNoResults =
    searchState.status === 'success' && searchState.query && searchState.results.length === 0;

  return (
    <div className="app-shell">
      <main className="app">
        <section className="hero">
          <p className="eyebrow">읽고, 공유하고, 함께 남기는 기록</p>
          <h1>독서 커뮤니티</h1>
          <p className="hero-text">
            읽는 중인 책과 완독한 책을 한곳에서 정리하고, 제목과 저자로 빠르게 찾아볼 수 있는 독서 커뮤니티
            MVP입니다.
          </p>

          <div className="stats-grid" aria-label="독서 현황">
            <article className="stat-card">
              <span>전체</span>
              <strong>{stats.total}</strong>
            </article>
            <article className="stat-card">
              <span>읽는 중</span>
              <strong>{stats.reading}</strong>
            </article>
            <article className="stat-card">
              <span>완독</span>
              <strong>{stats.completed}</strong>
            </article>
            <article className="stat-card">
              <span>평균 진행률</span>
              <strong>{stats.average}%</strong>
            </article>
          </div>
        </section>

        <section className="panel form-panel">
          <div className="panel-heading">
            <h2>책 직접 추가</h2>
            <p>새 책을 추가하면 바로 목록과 localStorage에 저장됩니다.</p>
          </div>

          <form className="book-form" onSubmit={addBook}>
            <label>
              책 제목
              <input
                type="text"
                value={form.title}
                onChange={(event) => updateForm('title', event.target.value)}
                placeholder="예: 읽고 싶은 책"
              />
            </label>

            <label>
              저자
              <input
                type="text"
                value={form.author}
                onChange={(event) => updateForm('author', event.target.value)}
                placeholder="예: 김초엽"
              />
            </label>

            <label>
              상태
              <select value={form.status} onChange={(event) => updateForm('status', event.target.value)}>
                <option value="reading">읽는 중</option>
                <option value="completed">완독</option>
              </select>
            </label>

            <label>
              진행률
              <input
                type="range"
                min="0"
                max="100"
                value={form.status === 'completed' ? 100 : form.progress}
                onChange={(event) => updateForm('progress', Number(event.target.value))}
                disabled={form.status === 'completed'}
              />
              <span className="range-label">{form.status === 'completed' ? '100%' : `${form.progress}%`}</span>
            </label>

            <button type="submit">추가하기</button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-heading panel-heading-row">
            <div>
              <h2>책 목록</h2>
              <p>제목 또는 저자로 검색할 수 있습니다.</p>
            </div>

            <label className="search-box">
              <span>내 서재 검색</span>
              <input
                type="search"
                value={libraryQuery}
                onChange={(event) => setLibraryQuery(event.target.value)}
                placeholder="제목 또는 저자"
              />
            </label>
          </div>

          <div className="lists">
            <BookColumn
              title="읽는 중 책 목록"
              books={readingBooks}
              onDelete={removeBook}
              emptyText="읽는 중인 책이 없습니다."
            />
            <BookColumn
              title="완독 책 목록"
              books={completedBooks}
              onDelete={removeBook}
              emptyText="완독한 책이 없습니다."
            />
          </div>
        </section>

        <section className="panel search-panel">
          <div className="panel-heading">
            <h2>도서 검색</h2>
            <p>Open Library에서 책을 찾아서 내 서재에 추가할 수 있습니다.</p>
          </div>

          <form className="search-form" onSubmit={handleSearch}>
            <label className="search-box">
              <span>검색어</span>
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="예: clean code"
              />
            </label>

            <button type="submit" disabled={searchState.status === 'loading'}>
              {searchState.status === 'loading' ? '검색 중...' : '검색'}
            </button>
          </form>

          <div className="search-feedback" aria-live="polite">
            {searchState.status === 'loading' ? <p className="info-text">검색 중입니다...</p> : null}
            {searchState.status === 'error' ? <p className="error-text">{searchState.error}</p> : null}
            {shouldShowNoResults ? <p className="info-text">검색 결과가 없습니다.</p> : null}
          </div>

          {searchState.results.length > 0 ? (
            <div className="search-results">
              {searchState.results.map((book) => (
                <article className="search-card" key={book.openLibraryId}>
                  <div className="search-card-media">
                    {book.coverId ? (
                      <img
                        src={`https://covers.openlibrary.org/b/id/${book.coverId}-M.jpg`}
                        alt={`${book.title} 표지`}
                      />
                    ) : (
                      <div className="cover-placeholder" aria-hidden="true">
                        No Cover
                      </div>
                    )}
                  </div>

                  <div className="search-card-copy">
                    <div>
                      <p className="book-title">{book.title}</p>
                      <p className="book-author">{book.author}</p>
                    </div>

                    <dl className="book-meta">
                      <div>
                        <dt>첫 출간</dt>
                        <dd>{book.firstPublishYear ?? '정보 없음'}</dd>
                      </div>
                      <div>
                        <dt>ISBN</dt>
                        <dd>{book.isbn.length > 0 ? book.isbn.slice(0, 3).join(', ') : '정보 없음'}</dd>
                      </div>
                    </dl>

                    <button type="button" className="add-button" onClick={() => addSearchResultToLibrary(book)}>
                      내 서재에 추가
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}

function BookColumn({ title, books, onDelete, emptyText }) {
  return (
    <section className="book-column">
      <h3>{title}</h3>
      {books.length === 0 ? (
        <p className="empty-state">{emptyText}</p>
      ) : (
        <div className="book-list">
          {books.map((book) => (
            <article className="book-card" key={book.id}>
              <div className="book-copy">
                <div>
                  <p className="book-title">{book.title}</p>
                  <p className="book-author">{book.author}</p>
                </div>
                <button type="button" className="delete-button" onClick={() => onDelete(book.id)}>
                  삭제
                </button>
              </div>

              <div className="progress-row">
                <div className="progress-track" aria-hidden="true">
                  <div className="progress-fill" style={{ width: `${book.progress}%` }} />
                </div>
                <span>{book.progress}%</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default App;
