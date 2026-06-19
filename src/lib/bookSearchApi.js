export async function searchOpenLibraryBooks(query) {
  const trimmedQuery = query.trim();

  if (!trimmedQuery) {
    return [];
  }

  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(trimmedQuery)}&limit=10`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Open Library 도서 검색에 실패했습니다.');
  }

  const data = await response.json();
  const docs = Array.isArray(data?.docs) ? data.docs : [];

  return docs.map((doc) => ({
    openLibraryId: doc.key ?? `${doc.title ?? 'unknown'}-${doc.author_name?.[0] ?? 'unknown'}`,
    title: doc.title ?? '제목 정보 없음',
    author: Array.isArray(doc.author_name) && doc.author_name.length > 0 ? doc.author_name.join(', ') : '저자 정보 없음',
    firstPublishYear: doc.first_publish_year ?? null,
    isbn: Array.isArray(doc.isbn) ? doc.isbn : [],
    coverId: doc.cover_i ?? null,
  }));
}
